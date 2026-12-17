import { Router } from 'express';
import { z } from 'zod';
import User, { ROLES } from '../models/User.js';
import { config } from '../config/env.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole, signAccessToken } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/errors.js';

const loginSchema = z.object({
  email: z.string().email('Valid work email is required'),
  password: z.string().min(1, 'Password is required'),
});

const demoLoginSchema = z.object({
  role: z.enum(ROLES),
});

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(ROLES).default('viewer'),
  department: z.string().trim().min(2).max(80).default('Operations'),
  unit: z.string().trim().min(2).max(80).default('Chakan Precision Unit 1, Pune'),
});

const statusUpdateSchema = z.object({
  isActive: z.boolean(),
});

const roleUpdateSchema = z.object({
  role: z.enum(ROLES),
});

export function createAuthRouter(cfg = config) {
  const router = Router();

  router.post(
    '/login',
    validate({ body: loginSchema }),
    asyncHandler(async (req, res) => {
      const { email, password } = req.body;
      const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
      if (!user || !user.isActive || !(await user.verifyPassword(password))) {
        throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
      }

      const token = signAccessToken(user);
      res.json({ token, user: user.toJSON(), mode: 'authenticated' });
    }),
  );

  router.get(
    '/demo-personas',
    asyncHandler(async (_req, res) => {
      if (!cfg.enableDemoLogin || cfg.isProd) {
        throw new ApiError(403, 'DEMO_DISABLED', 'Safe demo login is disabled in this environment');
      }
      const users = await User.find({ isActive: true }).sort({ role: 1 });
      res.json({
        enabled: true,
        notice: 'Synthetic sandbox demo accounts only — never for production use.',
        personas: users.map((u) => ({
          name: u.name,
          email: u.email,
          role: u.role,
          department: u.department,
          unit: u.unit,
        })),
      });
    }),
  );

  router.post(
    '/demo-login',
    validate({ body: demoLoginSchema }),
    asyncHandler(async (req, res) => {
      if (!cfg.enableDemoLogin || cfg.isProd) {
        throw new ApiError(403, 'DEMO_DISABLED', 'Safe demo login is disabled in this environment');
      }
      const user = await User.findOne({ role: req.body.role, isActive: true });
      if (!user) {
        throw new ApiError(404, 'DEMO_USER_NOT_FOUND', `No seeded demo persona for role '${req.body.role}'`);
      }
      const token = signAccessToken(user);
      res.json({
        token,
        user: user.toJSON(),
        mode: 'safe-demo-sandbox',
      });
    }),
  );

  router.get(
    '/me',
    requireAuth,
    asyncHandler(async (req, res) => {
      res.json({ user: req.user.toJSON() });
    }),
  );

  router.post(
    '/register',
    requireAuth,
    requireRole('admin'),
    validate({ body: registerSchema }),
    asyncHandler(async (req, res) => {
      const existing = await User.findOne({ email: req.body.email.toLowerCase() });
      if (existing) {
        throw new ApiError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
      }
      const user = new User({
        name: req.body.name,
        email: req.body.email.toLowerCase(),
        role: req.body.role,
        department: req.body.department,
        unit: req.body.unit,
        isActive: true,
      });
      await user.setPassword(req.body.password);
      await user.save();
      res.status(201).json({ user: user.toJSON() });
    }),
  );

  router.get(
    '/users',
    requireAuth,
    requireRole('admin'),
    asyncHandler(async (_req, res) => {
      const users = await User.find({}).sort({ createdAt: -1 });
      res.json({ users: users.map((u) => u.toJSON()) });
    }),
  );

  router.patch(
    '/users/:id/status',
    requireAuth,
    requireRole('admin'),
    validate({ body: statusUpdateSchema }),
    asyncHandler(async (req, res) => {
      const user = await User.findById(req.params.id);
      if (!user) {
        throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
      }
      if (String(req.user._id) === String(user._id) && !req.body.isActive) {
        throw new ApiError(400, 'CANNOT_DEACTIVATE_SELF', 'Signed-in admin cannot deactivate their own account');
      }
      user.isActive = req.body.isActive;
      await user.save();
      res.json({ user: user.toJSON() });
    }),
  );

  router.patch(
    '/users/:id/role',
    requireAuth,
    requireRole('admin'),
    validate({ body: roleUpdateSchema }),
    asyncHandler(async (req, res) => {
      const user = await User.findById(req.params.id);
      if (!user) {
        throw new ApiError(404, 'USER_NOT_FOUND', 'User not found');
      }
      if (String(req.user._id) === String(user._id) && req.body.role !== 'admin') {
        throw new ApiError(400, 'CANNOT_DEMOTE_SELF', 'Signed-in admin cannot change their own role');
      }
      user.role = req.body.role;
      await user.save();
      res.json({ user: user.toJSON() });
    }),
  );

  return router;
}

export default createAuthRouter();
