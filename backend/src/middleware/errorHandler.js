// Central error-handling middleware for Express
function errorHandler(err, req, res, next) {
  // Handle malformed JSON request bodies from express.json()
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400 && 'body' in err)) {
    return res.status(400).json({ message: 'Malformed JSON request body' });
  }

  // Handle Mongoose schema validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({ message: messages.join('. ') });
  }

  // Handle Mongoose cast errors (e.g., invalid ObjectId or invalid Date)
  if (err.name === 'CastError') {
    const message = err.path === '_id' ? 'Invalid expense ID format' : `Invalid ${err.path}`;
    return res.status(400).json({ message });
  }

  // Handle known operational errors with an explicit HTTP status code
  if (err.statusCode) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  // Log unexpected server errors internally and return a generic message
  console.error(err);
  return res.status(500).json({ message: 'Something went wrong on the server' });
}

module.exports = errorHandler;
