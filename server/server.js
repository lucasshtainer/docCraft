// DocCraft AI Server
// Express server with OpenAI integration for Chrome extension

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
const { body, validationResult } = require('express-validator');
require('dotenv').config();

const OpenAI = require('openai');
const { generateText, findSynonyms, humanizeText } = require('./services/aiService');
const { validateRequest, handleError } = require('./middleware/validation');

const app = express();
const PORT = process.env.PORT || 3000;

// Load API key from key.txt file
let apiKey;
try {
  const keyPath = path.join(__dirname, 'key.txt');
  apiKey = fs.readFileSync(keyPath, 'utf8').trim();
  console.log('✅ API key loaded from key.txt');
} catch (error) {
  console.error('❌ Failed to load API key from key.txt:', error.message);
  console.log('Falling back to environment variable...');
  apiKey = process.env.OPENAI_API_KEY;
}

if (!apiKey) {
  console.error('❌ No API key found in key.txt or environment variables');
  process.exit(1);
}

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: apiKey
});

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable for development
  crossOriginEmbedderPolicy: false
}));

// CORS configuration - Allow all origins for development
app.use(cors({
  origin: true, // Allow all origins
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key']
}));

// Compression and logging
app.use(compression());
app.use(morgan('combined'));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: Math.ceil((parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000) / 1000)
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/', limiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API Routes

// Generate paragraph endpoint
app.post('/api/generate', 
  [
    body('prompt')
      .isString()
      .isLength({ min: 1, max: 1000 })
      .withMessage('Prompt must be a string between 1 and 1000 characters'),
    body('maxRounds')
      .optional()
      .isInt({ min: 1, max: 5 })
      .withMessage('Max rounds must be between 1 and 5')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { prompt, maxRounds = 2 } = req.body;
      
      console.log(`Generating text for prompt: "${prompt.substring(0, 50)}..."`);
      
      const result = await generateText(openai, prompt, {
        maxRounds,
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo-1106'
      });

      res.json({
        success: true,
        text: result.text,
        rounds: result.rounds,
        metadata: {
          model: result.model,
          tokens: result.tokens,
          processingTime: result.processingTime
        }
      });
    } catch (error) {
      console.error('Generate endpoint error:', error);
      handleError(res, error);
    }
  }
);

// Synonyms endpoint
app.post('/api/synonyms',
  [
    body('text')
      .isString()
      .isLength({ min: 1, max: 500 })
      .withMessage('Text must be a string between 1 and 500 characters'),
    body('maxResults')
      .optional()
      .isInt({ min: 1, max: 20 })
      .withMessage('Max results must be between 1 and 20')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { text, maxResults = 10 } = req.body;
      
      console.log(`Finding synonyms for: "${text}"`);
      
      const result = await findSynonyms(openai, text, {
        maxResults,
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo-1106'
      });

      res.json({
        success: true,
        synonyms: result.synonyms,
        originalText: text,
        metadata: {
          model: result.model,
          tokens: result.tokens,
          processingTime: result.processingTime
        }
      });
    } catch (error) {
      console.error('Synonyms endpoint error:', error);
      handleError(res, error);
    }
  }
);

// Humanize endpoint
app.post('/api/humanize',
  [
    body('text')
      .isString()
      .isLength({ min: 1, max: 2000 })
      .withMessage('Text must be a string between 1 and 2000 characters'),
    body('warmth')
      .optional()
      .isInt({ min: 0, max: 10 })
      .withMessage('Warmth must be between 0 and 10'),
    body('clarity')
      .optional()
      .isInt({ min: 0, max: 10 })
      .withMessage('Clarity must be between 0 and 10'),
    body('maxRounds')
      .optional()
      .isInt({ min: 1, max: 5 })
      .withMessage('Max rounds must be between 1 and 5')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { text, warmth = 5, clarity = 5, maxRounds = 2 } = req.body;
      
      console.log(`Humanizing text: "${text.substring(0, 50)}..."`);
      
      const result = await humanizeText(openai, text, {
        warmth,
        clarity,
        maxRounds,
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo-1106'
      });

      res.json({
        success: true,
        text: result.text,
        originalText: text,
        settings: { warmth, clarity },
        rounds: result.rounds,
        metadata: {
          model: result.model,
          tokens: result.tokens,
          processingTime: result.processingTime
        }
      });
    } catch (error) {
      console.error('Humanize endpoint error:', error);
      handleError(res, error);
    }
  }
);

// Streaming endpoints (Server-Sent Events)
app.get('/api/generate/stream', async (req, res) => {
  try {
    const { prompt, maxRounds = 2 } = req.query;
    
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control'
    });

    const result = await generateText(openai, prompt, {
      maxRounds,
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      stream: true,
      onChunk: (chunk) => {
        res.write(`data: ${JSON.stringify({ type: 'chunk', content: chunk })}\n\n`);
      }
    });

    res.write(`data: ${JSON.stringify({ type: 'complete', result })}\n\n`);
    res.end();
  } catch (error) {
    res.write(`data: ${JSON.stringify({ type: 'error', error: error.message })}\n\n`);
    res.end();
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 DocCraft AI Server running on port ${PORT}`);
  console.log(`📝 OpenAI Model: ${process.env.OPENAI_MODEL || 'gpt-4-turbo-preview'}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

module.exports = app;
