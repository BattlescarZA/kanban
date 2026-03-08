const { getTenantConnection } = require('../config/database');

/**
 * Multi-tenant middleware
 * Extracts company name from request header and attaches tenant-specific database connection
 */
const tenantMiddleware = async (req, res, next) => {
  const maxRetries = 3;
  let retryCount = 0;

  const attemptConnection = async () => {
    try {
      // Extract company name from header (case-insensitive)
      const companyName = req.headers['x-company-name'] || req.headers['company-name'];

      if (!companyName) {
        return res.status(400).json({
          success: false,
          error: 'Company name header is required. Please provide "x-company-name" header.'
        });
      }

      // Validate company name format (alphanumeric and underscores only)
      const sanitizedCompanyName = companyName.trim().toLowerCase();
      if (!/^[a-z0-9_]+$/.test(sanitizedCompanyName)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid company name format. Use only alphanumeric characters and underscores.'
        });
      }

      // Get or create tenant-specific database connection with retry logic
      let tenantConnection;
      try {
        tenantConnection = await getTenantConnection(sanitizedCompanyName);
      } catch (connError) {
        if (retryCount < maxRetries) {
          retryCount++;
          console.log(`⚠️  Connection failed, retrying... (${retryCount}/${maxRetries})`);
          await new Promise(resolve => setTimeout(resolve, 1000 * retryCount)); // Exponential backoff
          return attemptConnection();
        }
        throw connError;
      }

      // Verify connection is ready
      if (!tenantConnection || tenantConnection.readyState !== 1) {
        throw new Error('Database connection not ready');
      }

      // Attach tenant info to request object
      req.tenant = {
        id: sanitizedCompanyName,
        connection: tenantConnection
      };

      // Log tenant access for audit purposes
      console.log(`[${new Date().toISOString()}] Tenant: ${sanitizedCompanyName} | ${req.method} ${req.path}`);

      next();
    } catch (error) {
      console.error('❌ Tenant middleware error:', error.message);
      
      // Provide detailed error response
      const errorResponse = {
        success: false,
        error: 'Failed to establish tenant connection',
        message: error.message,
        retryable: retryCount < maxRetries
      };

      // Add stack trace in development
      if (process.env.NODE_ENV === 'development') {
        errorResponse.stack = error.stack;
      }

      return res.status(503).json(errorResponse); // 503 Service Unavailable
    }
  };

  await attemptConnection();
};

/**
 * Get tenant-specific model
 * @param {Object} req - Express request object with tenant connection
 * @param {string} modelName - Name of the model
 * @param {Object} schema - Mongoose schema
 * @returns {Model} - Tenant-specific Mongoose model
 */
const getTenantModel = (req, modelName, schema) => {
  const connection = req.tenant.connection;
  
  // Prefix collection name with 'kanban_'
  const collectionName = `kanban_${modelName.toLowerCase()}s`;
  
  // Return existing model or create new one with prefixed collection name
  if (connection.models[modelName]) {
    return connection.models[modelName];
  }
  
  return connection.model(modelName, schema, collectionName);
};

module.exports = {
  tenantMiddleware,
  getTenantModel
};
