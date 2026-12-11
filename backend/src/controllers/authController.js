const jwt = require('jsonwebtoken');
const User = require('../models/User');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Strip sensitive fields before sending a user object to the client
function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    monthlyBudget: user.monthlyBudget,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function signToken(userId) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign({ userId }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// POST /api/auth/register - create a new user account and return a JWT
async function register(req, res, next) {
  try {
    const { name, email, password } = req.body || {};

    if (typeof name !== 'string' || name.trim().length === 0) {
      throw createHttpError(400, 'Name is required');
    }
    if (typeof email !== 'string' || email.trim().length === 0) {
      throw createHttpError(400, 'Email is required');
    }
    if (typeof password !== 'string' || password.length < 8) {
      throw createHttpError(400, 'Password must be at least 8 characters long');
    }
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw createHttpError(400, 'Password must not exceed 72 bytes');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw createHttpError(409, 'Email already registered');
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    const token = signToken(user._id);
    return res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (error) {
    return next(error);
  }
}

// POST /api/auth/login - verify email and password and return a JWT
async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      throw createHttpError(400, 'Email and password are required');
    }
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw createHttpError(400, 'Password must not exceed 72 bytes');
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      throw createHttpError(401, 'Invalid email or password');
    }

    const token = signToken(user._id);
    return res.status(200).json({ token, user: sanitizeUser(user) });
  } catch (error) {
    return next(error);
  }
}

// GET /api/auth/me - return the currently authenticated user
async function getMe(req, res, next) {
  try {
    return res.status(200).json({ user: sanitizeUser(req.user) });
  } catch (error) {
    return next(error);
  }
}

// PUT /api/auth/budget - update the authenticated user's monthlyBudget
async function updateBudget(req, res, next) {
  try {
    const { monthlyBudget } = req.body || {};

    if (
      typeof monthlyBudget !== 'number' ||
      !Number.isFinite(monthlyBudget) ||
      monthlyBudget < 0 ||
      Number(monthlyBudget.toFixed(2)) !== monthlyBudget
    ) {
      throw createHttpError(
        400,
        'Monthly budget must be a finite number >= 0 with at most 2 decimal places'
      );
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { monthlyBudget },
      { returnDocument: 'after', runValidators: true }
    );

    return res.status(200).json({ user: sanitizeUser(updatedUser) });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateBudget,
};
