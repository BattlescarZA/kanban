/**
 * Database operation wrapper with automatic retry and error recovery
 */

const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

/**
 * Execute a database operation with automatic retry on failure
 * @param {Function} operation - Async function to execute
 * @param {Object} options - Configuration options
 * @returns {Promise} - Result of the operation
 */
const withRetry = async (operation, options = {}) => {
  const {
    maxRetries = MAX_RETRIES,
    retryDelay = RETRY_DELAY,
    operationName = 'Database operation',
    onRetry = null
  } = options;

  let lastError;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await operation();
      
      // Log success if this was a retry
      if (attempt > 1) {
        console.log(`✅ ${operationName} succeeded on attempt ${attempt}`);
      }
      
      return result;
    } catch (error) {
      lastError = error;
      
      // Check if error is retryable
      const isRetryable = isRetryableError(error);
      
      if (!isRetryable || attempt === maxRetries) {
        console.error(`❌ ${operationName} failed after ${attempt} attempt(s):`, error.message);
        throw error;
      }
      
      // Log retry attempt
      console.warn(`⚠️  ${operationName} failed (attempt ${attempt}/${maxRetries}):`, error.message);
      console.log(`🔄 Retrying in ${retryDelay * attempt}ms...`);
      
      // Call retry callback if provided
      if (onRetry) {
        await onRetry(attempt, error);
      }
      
      // Wait before retrying with exponential backoff
      await new Promise(resolve => setTimeout(resolve, retryDelay * attempt));
    }
  }
  
  throw lastError;
};

/**
 * Determine if an error is retryable
 * @param {Error} error - The error to check
 * @returns {boolean} - True if the error is retryable
 */
const isRetryableError = (error) => {
  // Network errors
  if (error.name === 'MongoNetworkError') return true;
  if (error.name === 'MongoServerError') return true;
  if (error.message && error.message.includes('ECONNREFUSED')) return true;
  if (error.message && error.message.includes('ETIMEDOUT')) return true;
  if (error.message && error.message.includes('connection')) return true;
  
  // Timeout errors
  if (error.name === 'MongoServerSelectionError') return true;
  if (error.message && error.message.includes('timeout')) return true;
  
  // Temporary errors
  if (error.code === 'ENOTFOUND') return true;
  if (error.code === 'EAI_AGAIN') return true;
  
  return false;
};

/**
 * Wrap a database model method with retry logic
 * @param {Object} model - Mongoose model
 * @param {string} method - Method name (e.g., 'find', 'create', 'updateOne')
 * @param {Array} args - Method arguments
 * @param {Object} options - Retry options
 * @returns {Promise} - Result of the operation
 */
const executeModelMethod = async (model, method, args = [], options = {}) => {
  return withRetry(
    async () => {
      return await model[method](...args);
    },
    {
      ...options,
      operationName: `${model.modelName}.${method}`
    }
  );
};

/**
 * Safe wrapper for database operations with error handling
 * @param {Function} operation - Async function to execute
 * @param {*} fallbackValue - Value to return on error
 * @returns {Promise} - Result or fallback value
 */
const safeExecute = async (operation, fallbackValue = null) => {
  try {
    return await operation();
  } catch (error) {
    console.error('❌ Safe execute caught error:', error.message);
    return fallbackValue;
  }
};

/**
 * Execute multiple operations in parallel with error handling
 * @param {Array<Function>} operations - Array of async functions
 * @param {Object} options - Configuration options
 * @returns {Promise<Array>} - Array of results
 */
const parallelExecute = async (operations, options = {}) => {
  const { failFast = false, returnErrors = false } = options;

  if (failFast) {
    // Fail on first error
    return await Promise.all(operations.map(op => op()));
  } else {
    // Continue on errors
    const results = await Promise.allSettled(operations.map(op => op()));
    
    if (returnErrors) {
      return results;
    }
    
    // Return only successful results
    return results
      .filter(result => result.status === 'fulfilled')
      .map(result => result.value);
  }
};

/**
 * Check if database connection is healthy
 * @param {Object} connection - Mongoose connection
 * @returns {boolean} - True if connection is healthy
 */
const isConnectionHealthy = (connection) => {
  if (!connection) return false;
  
  // readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  return connection.readyState === 1;
};

/**
 * Wait for connection to be ready
 * @param {Object} connection - Mongoose connection
 * @param {number} timeout - Timeout in milliseconds
 * @returns {Promise<boolean>} - True if connection is ready
 */
const waitForConnection = async (connection, timeout = 10000) => {
  if (isConnectionHealthy(connection)) {
    return true;
  }

  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error('Connection timeout'));
    }, timeout);

    connection.once('connected', () => {
      clearTimeout(timeoutId);
      resolve(true);
    });

    connection.once('error', (err) => {
      clearTimeout(timeoutId);
      reject(err);
    });
  });
};

module.exports = {
  withRetry,
  isRetryableError,
  executeModelMethod,
  safeExecute,
  parallelExecute,
  isConnectionHealthy,
  waitForConnection
};
