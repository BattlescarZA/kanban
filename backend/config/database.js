const mongoose = require('mongoose');
require('dotenv').config();

// Store active database connections
const connections = {};
const reconnectAttempts = {};
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_INTERVAL = 5000; // 5 seconds

/**
 * Attempt to reconnect to a tenant database
 * @param {string} tenantId - The company identifier
 */
const attemptReconnect = async (tenantId) => {
  if (!reconnectAttempts[tenantId]) {
    reconnectAttempts[tenantId] = 0;
  }

  if (reconnectAttempts[tenantId] >= MAX_RECONNECT_ATTEMPTS) {
    console.error(`❌ Max reconnection attempts reached for tenant: ${tenantId}`);
    delete reconnectAttempts[tenantId];
    return;
  }

  reconnectAttempts[tenantId]++;
  console.log(`🔄 Attempting to reconnect to tenant ${tenantId} (Attempt ${reconnectAttempts[tenantId]}/${MAX_RECONNECT_ATTEMPTS})`);

  try {
    await getTenantConnection(tenantId);
    console.log(`✅ Successfully reconnected to tenant: ${tenantId}`);
    reconnectAttempts[tenantId] = 0;
  } catch (error) {
    console.error(`❌ Reconnection attempt ${reconnectAttempts[tenantId]} failed for tenant ${tenantId}:`, error.message);
    
    if (reconnectAttempts[tenantId] < MAX_RECONNECT_ATTEMPTS) {
      setTimeout(() => attemptReconnect(tenantId), RECONNECT_INTERVAL);
    }
  }
};

/**
 * Get or create a MongoDB connection for a specific tenant (company)
 * @param {string} tenantId - The company identifier (e.g., 'testc3')
 * @returns {Promise<mongoose.Connection>} - Mongoose connection instance
 */
const getTenantConnection = async (tenantId) => {
  // Return existing connection if available and ready
  if (connections[tenantId]) {
    const conn = connections[tenantId];
    // Check if connection is in a usable state
    if (conn.readyState === 1) { // 1 = connected
      return conn;
    } else if (conn.readyState === 2) { // 2 = connecting
      // Wait for connection to be established
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error(`Connection timeout for tenant: ${tenantId}`));
        }, 10000);

        conn.once('connected', () => {
          clearTimeout(timeout);
          resolve(conn);
        });

        conn.once('error', (err) => {
          clearTimeout(timeout);
          reject(err);
        });
      });
    } else {
      // Connection is disconnected or disconnecting, remove it
      delete connections[tenantId];
    }
  }

  try {
    // Build the MongoDB connection URL for the specific tenant database
    const baseUrl = process.env.MONGODB_BASE_URL;
    const authSource = process.env.MONGODB_AUTH_SOURCE || 'admin';
    
    // Connect directly to the tenant's database (e.g., 'testc3', not 'admin_testc3')
    const connectionUrl = `${baseUrl}/${tenantId}?authSource=${authSource}`;

    console.log(`🔌 Creating new connection for tenant: ${tenantId}`);
    
    // Create new connection with enhanced error handling
    const connection = mongoose.createConnection(connectionUrl, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: 10,
      minPoolSize: 2,
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: 10000,
      heartbeatFrequencyMS: 10000,
      retryWrites: true,
      retryReads: true,
    });

    // Handle connection events with auto-recovery
    connection.on('connected', () => {
      console.log(`✓ MongoDB connected for tenant: ${tenantId}`);
      reconnectAttempts[tenantId] = 0; // Reset reconnect attempts on successful connection
    });

    connection.on('error', (err) => {
      console.error(`✗ MongoDB connection error for tenant ${tenantId}:`, err.message);
      // Don't delete connection immediately, let reconnection logic handle it
    });

    connection.on('disconnected', () => {
      console.log(`⚠️  MongoDB disconnected for tenant: ${tenantId}`);
      delete connections[tenantId];
      
      // Attempt automatic reconnection
      console.log(`🔄 Initiating auto-reconnection for tenant: ${tenantId}`);
      setTimeout(() => attemptReconnect(tenantId), RECONNECT_INTERVAL);
    });

    connection.on('reconnected', () => {
      console.log(`✅ MongoDB reconnected for tenant: ${tenantId}`);
      reconnectAttempts[tenantId] = 0;
    });

    connection.on('close', () => {
      console.log(`🔒 MongoDB connection closed for tenant: ${tenantId}`);
      delete connections[tenantId];
    });

    // Store the connection
    connections[tenantId] = connection;

    // Wait for connection to be established
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Connection timeout for tenant: ${tenantId}`));
      }, 15000);

      connection.once('connected', () => {
        clearTimeout(timeout);
        resolve(connection);
      });

      connection.once('error', (err) => {
        clearTimeout(timeout);
        delete connections[tenantId];
        reject(err);
      });
    });
  } catch (error) {
    console.error(`❌ Failed to create connection for tenant ${tenantId}:`, error.message);
    delete connections[tenantId];
    throw error;
  }
};

/**
 * Close a specific tenant connection
 * @param {string} tenantId - The company identifier
 */
const closeTenantConnection = async (tenantId) => {
  if (connections[tenantId]) {
    await connections[tenantId].close();
    delete connections[tenantId];
    console.log(`Connection closed for tenant: ${tenantId}`);
  }
};

/**
 * Close all tenant connections
 */
const closeAllConnections = async () => {
  const tenants = Object.keys(connections);
  await Promise.all(tenants.map(tenant => closeTenantConnection(tenant)));
  console.log('All tenant connections closed');
};

/**
 * Get all active tenant connections
 */
const getActiveConnections = () => {
  return Object.keys(connections);
};

module.exports = {
  getTenantConnection,
  closeTenantConnection,
  closeAllConnections,
  getActiveConnections
};
