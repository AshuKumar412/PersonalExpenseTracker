const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const authRoutes = require('./routes/authRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Security headers, CORS, and JSON body parsing
app.use(helmet());
app.use(cors());
app.use(express.json());

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api', expenseRoutes);

// Central error-handling middleware (must be registered last)
app.use(errorHandler);

module.exports = app;
