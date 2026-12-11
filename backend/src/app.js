const express = require('express');
const cors = require('cors');
const expenseRoutes = require('./routes/expenseRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Parse incoming JSON request bodies and allow cross-origin requests
app.use(cors());
app.use(express.json());

// Mount API routes
app.use('/api', expenseRoutes);

// Central error-handling middleware (must be registered last)
app.use(errorHandler);

module.exports = app;
