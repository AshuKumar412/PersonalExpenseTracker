const dns = require('dns');
const mongoose = require('mongoose');

const PLACEHOLDER_PATTERNS = [
  'YOUR_CLUSTER',
  'YOUR_USERNAME',
  'YOUR_PASSWORD',
  '<USERNAME>',
  '<PASSWORD>',
  '<ACTUAL_CLUSTER_HOST>',
  'your_mongodb_connection_string_here',
];

// Validate the MongoDB URI without exposing credentials in error messages
function validateMongoUri(uri) {
  if (!uri || typeof uri !== 'string' || !uri.trim()) {
    throw new Error('MongoDB connection string is missing. Set MONGO_URI in backend/.env.');
  }

  const trimmed = uri.trim();

  if (!trimmed.startsWith('mongodb://') && !trimmed.startsWith('mongodb+srv://')) {
    throw new Error('Invalid MongoDB URI format. It must start with "mongodb://" or "mongodb+srv://".');
  }

  const matchedPlaceholder = PLACEHOLDER_PATTERNS.find((token) => trimmed.includes(token));
  if (matchedPlaceholder) {
    throw new Error(
      `MongoDB URI still contains placeholder "${matchedPlaceholder}". Replace it in backend/.env with your actual MongoDB Atlas details.`
    );
  }
}

// Strip any embedded credentials if an error message includes a MongoDB URI
function sanitizeErrorMessage(message) {
  return String(message || 'Unknown database connection error').replace(
    /mongodb(\+srv)?:\/\/[^\s]+/gi,
    'mongodb$1://<REDACTED>'
  );
}

// Work around Node c-ares defaulting to loopback DNS on Windows when resolving mongodb+srv://
function ensureDnsServersForSrv(uri) {
  if (!uri.startsWith('mongodb+srv://')) return;
  const servers = dns.getServers();
  const hasOnlyLoopback =
    servers.length === 0 || servers.every((s) => s === '127.0.0.1' || s === '::1');
  if (hasOnlyLoopback) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
}

// Connect to MongoDB using the provided connection string
async function connectDB(uri) {
  validateMongoUri(uri);
  const trimmed = uri.trim();
  ensureDnsServersForSrv(trimmed);

  try {
    await mongoose.connect(trimmed);
    return mongoose.connection;
  } catch (error) {
    throw new Error(`MongoDB connection failed: ${sanitizeErrorMessage(error.message)}`);
  }
}

module.exports = connectDB;
module.exports.validateMongoUri = validateMongoUri;
