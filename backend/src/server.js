const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const connectDB = require('./config/db');

const PORT = Number(process.env.PORT) || 5000;
const HOST = '0.0.0.0';

const KNOWN_PLACEHOLDER_SECRETS = new Set([
  'your_long_random_secret_at_least_32_characters',
  'your_long_random_secret_here',
  'changeme',
  'secret',
]);

// Fail fast if required environment variables are missing or weak in production
function validateEnv() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required');
  }
  if (process.env.NODE_ENV === 'production') {
    const secret = process.env.JWT_SECRET.trim();
    if (secret.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters in production');
    }
    if (KNOWN_PLACEHOLDER_SECRETS.has(secret) || secret.startsWith('your_')) {
      throw new Error('JWT_SECRET must not use a documented placeholder value in production');
    }
  }
}

// Connect to MongoDB first, then bind to 0.0.0.0:PORT
async function startServer() {
  try {
    validateEnv();
    await connectDB(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    app.listen(PORT, HOST, () => {
      console.log(`Server is running on http://${HOST}:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
