import crypto from 'node:crypto';
import express from 'express';
import { User } from '../models/User.js';
import { Analysis } from '../models/Analysis.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { optionalAuth, requireAuth, signAuthToken } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = express.Router();

/**
 * POST /api/auth/quick
 * Name-only quick signup that persists a session and claims guest analyses.
 */
router.post(
  '/quick',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { name } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      throw new AppError('Name must be at least 2 characters.', 400, 'VALIDATION_ERROR');
    }
    if (name.trim().length > 80) {
      throw new AppError('Name cannot exceed 80 characters.', 400, 'VALIDATION_ERROR');
    }

    const user = await User.create({
      name: name.trim(),
      email: `quick-${crypto.randomUUID()}@gitlyze.local`,
      password: crypto.randomBytes(24).toString('hex'),
    });

    if (req.guestId) {
      await Promise.all([
        Analysis.updateMany(
          { userId: null, guestId: req.guestId },
          { $set: { userId: user._id, guestId: null } }
        ),
        ChatMessage.updateMany(
          { userId: null, guestId: req.guestId },
          { $set: { userId: user._id, guestId: null } }
        ),
      ]);
    }

    const token = signAuthToken(user._id);
    res.status(201).json({
      token,
      user: user.toSafeJSON(),
    });
  })
);

/**
 * POST /api/auth/register
 */
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      throw new AppError('Name must be at least 2 characters.', 400, 'VALIDATION_ERROR');
    }
    if (!email || typeof email !== 'string') {
      throw new AppError('Valid email is required.', 400, 'VALIDATION_ERROR');
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      throw new AppError('Password must be at least 6 characters.', 400, 'VALIDATION_ERROR');
    }
    if (password.length > 128) {
      throw new AppError('Password cannot exceed 128 characters.', 400, 'VALIDATION_ERROR');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError('An account with that email already exists.', 409, 'EMAIL_EXISTS');
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    const token = signAuthToken(user._id);
    res.status(201).json({
      token,
      user: user.toSafeJSON(),
    });
  })
);

/**
 * POST /api/auth/login
 */
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};

    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      throw new AppError('Email and password are required.', 400, 'VALIDATION_ERROR');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const matches = await user.comparePassword(password);
    if (!matches) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const token = signAuthToken(user._id);
    res.json({
      token,
      user: user.toSafeJSON(),
    });
  })
);

/**
 * GET /api/auth/me
 */
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user.toSafeJSON() });
  })
);

/**
 * PATCH /api/auth/me
 */
router.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { name, currentPassword, newPassword } = req.body || {};
    const user = await User.findById(req.user._id).select('+password');

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        throw new AppError('Name must be at least 2 characters.', 400, 'VALIDATION_ERROR');
      }
      user.name = name.trim();
    }

    if (newPassword !== undefined) {
      if (!currentPassword || typeof currentPassword !== 'string') {
        throw new AppError('Current password is required to set a new password.', 400, 'VALIDATION_ERROR');
      }
      if (typeof newPassword !== 'string' || newPassword.length < 6) {
        throw new AppError('New password must be at least 6 characters.', 400, 'VALIDATION_ERROR');
      }
      const matches = await user.comparePassword(currentPassword);
      if (!matches) {
        throw new AppError('Current password is incorrect.', 401, 'INVALID_CREDENTIALS');
      }
      user.password = newPassword;
    }

    await user.save();
    res.json({ user: user.toSafeJSON() });
  })
);

export default router;
