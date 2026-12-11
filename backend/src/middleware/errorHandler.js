// Central error-handling middleware for Express
function errorHandler(err, req, res, next) {
  // Handle malformed JSON request bodies from express.json()
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400 && 'body' in err)) {
    return res.status(400).json({ message: 'Malformed JSON request body' });
  }

  // Handle other body-parser client errors (e.g., 413 payload too large, 415 unsupported encoding)
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large' });
  }
  if (err.type === 'encoding.unsupported') {
    return res.status(415).json({ message: 'Unsupported content encoding' });
  }

  // Handle Mongoose schema validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({ message: messages.join('. ') });
  }

  // Handle Mongoose duplicate key error (e.g., duplicate email on register)
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  // Handle JWT verification and expiration errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ message: 'Invalid token' });
  }
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ message: 'Token expired' });
  }

  // Handle Mongoose cast errors (e.g., invalid ObjectId or invalid Date)
  if (err.name === 'CastError') {
    const message = err.path === '_id' ? 'Invalid expense ID format' : `Invalid ${err.path}`;
    return res.status(400).json({ message });
  }

  // Handle known operational or parser errors with an explicit 4xx HTTP status code
  const statusCode = err.statusCode || err.status;
  if (statusCode && statusCode >= 400 && statusCode < 500) {
    return res.status(statusCode).json({ message: err.message });
  }

  // Log unexpected server errors internally and return a generic message
  console.error(err);
  return res.status(500).json({ message: 'Something went wrong on the server' });
}

module.exports = errorHandler;
