// Validation Middleware
// Handles request validation and error responses

const { validationResult } = require('express-validator');

/**
 * Validates request using express-validator results
 */
function validateRequest(req, res, next) {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
        value: err.value
      }))
    });
  }
  
  next();
}

/**
 * Handles errors and sends appropriate responses
 */
function handleError(res, error) {
  console.error('API Error:', error);

  // OpenAI API errors
  if (error.name === 'OpenAIError') {
    if (error.status === 401) {
      return res.status(401).json({
        success: false,
        error: 'Invalid API key',
        message: 'Please check your OpenAI API key configuration'
      });
    }
    
    if (error.status === 429) {
      return res.status(429).json({
        success: false,
        error: 'Rate limit exceeded',
        message: 'OpenAI API rate limit exceeded. Please try again later.',
        retryAfter: 60
      });
    }
    
    if (error.status === 500) {
      return res.status(502).json({
        success: false,
        error: 'AI service unavailable',
        message: 'The AI service is temporarily unavailable. Please try again later.'
      });
    }
  }

  // Custom validation errors
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Invalid request',
      message: error.message
    });
  }

  // Token limit errors
  if (error.message.includes('token')) {
    return res.status(400).json({
      success: false,
      error: 'Content too long',
      message: 'The input text is too long. Please shorten it and try again.'
    });
  }

  // Network/timeout errors
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return res.status(504).json({
      success: false,
      error: 'Request timeout',
      message: 'The request took too long to process. Please try again.'
    });
  }

  // Generic server error
  return res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
}

/**
 * Sanitizes input text to prevent injection attacks
 */
function sanitizeText(text) {
  if (typeof text !== 'string') {
    return '';
  }
  
  return text
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .substring(0, 10000); // Limit length
}

/**
 * Validates OpenAI API key format
 */
function validateApiKey(apiKey) {
  if (!apiKey) {
    return false;
  }
  
  // Basic OpenAI API key format validation
  const keyPattern = /^sk-[a-zA-Z0-9]{20,}$/;
  return keyPattern.test(apiKey);
}

/**
 * Rate limiting error handler
 */
function handleRateLimit(req, res) {
  res.status(429).json({
    success: false,
    error: 'Rate limit exceeded',
    message: 'Too many requests. Please slow down and try again later.',
    retryAfter: Math.ceil((req.rateLimit?.resetTime - Date.now()) / 1000) || 60
  });
}

/**
 * CORS error handler
 */
function handleCorsError(req, res) {
  res.status(403).json({
    success: false,
    error: 'CORS error',
    message: 'Request blocked by CORS policy. Please check your origin.'
  });
}

/**
 * Request size validation
 */
function validateRequestSize(req, res, next) {
  const maxSize = parseInt(process.env.MAX_REQUEST_SIZE) || 10000;
  const contentLength = parseInt(req.get('content-length') || '0');
  
  if (contentLength > maxSize) {
    return res.status(413).json({
      success: false,
      error: 'Request too large',
      message: `Request size exceeds limit of ${maxSize} bytes`
    });
  }
  
  next();
}

/**
 * API key validation middleware
 */
function validateApiKeyMiddleware(req, res, next) {
  if (process.env.REQUIRE_API_KEY === 'true') {
    const apiKey = req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '');
    
    if (!apiKey || !validateApiKey(apiKey)) {
      return res.status(401).json({
        success: false,
        error: 'API key required',
        message: 'Valid API key is required for this endpoint'
      });
    }
  }
  
  next();
}

/**
 * Logging middleware for requests
 */
function logRequest(req, res, next) {
  if (process.env.LOG_REQUESTS === 'true') {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
      contentLength: req.get('content-length')
    });
  }
  next();
}

module.exports = {
  validateRequest,
  handleError,
  sanitizeText,
  validateApiKey,
  handleRateLimit,
  handleCorsError,
  validateRequestSize,
  validateApiKeyMiddleware,
  logRequest
};
