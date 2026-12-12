const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const authRoutes = require('./routes/authRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Trust the first proxy (Render) so express-rate-limit sees real client IPs
app.set('trust proxy', 1);

// Build CORS allowlist from comma-separated CLIENT_URL values
function getAllowedOrigins() {
  const raw = process.env.CLIENT_URL || '';
  const list = raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (list.length === 0 && process.env.NODE_ENV !== 'production') {
    return ['http://localhost:5173'];
  }
  return list;
}

const corsOptions = {
  origin(origin, callback) {
    // Allow requests with no Origin header (e.g., Postman, curl, Render health checks)
    if (!origin) {
      return callback(null, true);
    }
    const normalized = origin.replace(/\/+$/, '');
    const allowedOrigins = getAllowedOrigins();
    if (allowedOrigins.includes(normalized)) {
      return callback(null, true);
    }
    // In local development, also allow Vite fallback ports (e.g. localhost:5174)
    if (
      process.env.NODE_ENV !== 'production' &&
      /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(normalized)
    ) {
      return callback(null, true);
    }
    const err = new Error('Not allowed by CORS');
    err.statusCode = 403;
    return callback(err);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

// Security headers, CORS allowlist, and JSON body parsing
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json());

// Public health check endpoint for Render
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api', expenseRoutes);

// Central error-handling middleware (must be registered last)
app.use(errorHandler);

module.exports = app;
