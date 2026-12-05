import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { Router, type Request } from 'express';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../../shared/schemas.ts';
import { ensureDatabaseConnected } from '../config/database.ts';
import { getServerConfig } from '../config/env.ts';
import {
  clearSessionCookie,
  requireAuth,
  setSessionCookie,
  signSessionToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { ApiError } from '../middleware/errorHandler.ts';
import { createRateLimiter } from '../middleware/rateLimit.ts';
import { ProjectModel } from '../models/Project.ts';
import { toAuthUser, UserModel } from '../models/User.ts';
import { toUserSettingsDto, UserSettingsModel } from '../models/UserSettings.ts';
import { isEmailConfigured, sendPasswordResetEmail } from '../services/emailService.ts';

export const authRouter = Router();

const BCRYPT_SALT_ROUNDS = 12;
// Constant-time dummy hash when user email does not exist during login
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKxGhu6N9uT8yU6A7L4lQv8p1N6dQv6dJ0q8K';

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  maxRequests: 40,
  keyPrefix: 'auth',
  message: 'Too many authentication attempts. Please wait a few minutes and try again.',
});

const resetRateLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  maxRequests: 15,
  keyPrefix: 'password-reset',
  message: 'Too many password reset requests. Please wait before trying again.',
});

function formatZodMessage(issues: { message: string }[]): string {
  return issues[0]?.message || 'Invalid input provided.';
}

function resolveClientOrigin(req: Request): string {
  const config = getServerConfig();
  if (process.env.CLIENT_URL && process.env.CLIENT_URL.trim()) {
    return process.env.CLIENT_URL.trim().replace(/\/+$/, '');
  }
  const forwardedHost = req.headers['x-forwarded-host'];
  const host =
    typeof forwardedHost === 'string' && forwardedHost.trim()
      ? forwardedHost.split(',')[0].trim()
      : req.get('host');
  if (host) {
    const forwardedProto = req.headers['x-forwarded-proto'];
    const proto =
      typeof forwardedProto === 'string' && forwardedProto.trim()
        ? forwardedProto.split(',')[0].trim()
        : req.protocol || 'http';
    return `${proto}://${host}`;
  }
  return config.clientUrl;
}

async function ensureSettingsForUser(userId: string) {
  let settings = await UserSettingsModel.findOne({ userId });
  if (!settings) {
    settings = await UserSettingsModel.create({
      userId,
      theme: 'system',
      defaultProjectType: 'Website',
      preferredLanguage: 'English',
      emailNotifications: true,
      defaultDashboardView: 'overview',
    });
  }
  return toUserSettingsDto(settings);
}

authRouter.post('/auth/register', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, 'VALIDATION_ERROR', formatZodMessage(parsed.error.issues));
    }

    const { fullName, email, password } = parsed.data;
    await ensureDatabaseConnected();

    const existing = await UserModel.findOne({ email });
    if (existing) {
      throw new ApiError(
        409,
        'EMAIL_EXISTS',
        'An account with this email already exists. Please sign in instead.'
      );
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    let createdUser;
    try {
      createdUser = await UserModel.create({
        fullName,
        email,
        passwordHash,
      });
    } catch (err) {
      const mongoCode =
        typeof err === 'object' && err !== null && 'code' in err
          ? Number((err as { code: unknown }).code)
          : 0;
      if (mongoCode === 11000) {
        throw new ApiError(
          409,
          'EMAIL_EXISTS',
          'An account with this email already exists. Please sign in instead.'
        );
      }
      throw err;
    }

    const settings = await ensureSettingsForUser(createdUser._id.toString());
    const authUser = toAuthUser(createdUser);
    const token = signSessionToken({ id: authUser.id, email: authUser.email }, false);
    setSessionCookie(req, res, token, false);

    res.status(201).json({
      success: true,
      user: authUser,
      settings,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, 'VALIDATION_ERROR', formatZodMessage(parsed.error.issues));
    }

    const { email, password, rememberMe } = parsed.data;
    await ensureDatabaseConnected();

    const userDoc = await UserModel.findOne({ email }).select('+passwordHash');
    const hashToCheck = userDoc?.passwordHash || DUMMY_BCRYPT_HASH;
    const isMatch = await bcrypt.compare(password, hashToCheck);

    if (!userDoc || !isMatch) {
      throw new ApiError(
        401,
        'INVALID_CREDENTIALS',
        'Incorrect email or password. Please verify your credentials and try again.'
      );
    }

    const settings = await ensureSettingsForUser(userDoc._id.toString());
    const authUser = toAuthUser(userDoc);
    const token = signSessionToken({ id: authUser.id, email: authUser.email }, rememberMe);
    setSessionCookie(req, res, token, rememberMe);

    res.json({
      success: true,
      user: authUser,
      settings,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ success: true });
});

authRouter.get('/auth/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.authUser) {
      throw new ApiError(401, 'AUTH_REQUIRED', 'Authentication required.');
    }
    const settings = await ensureSettingsForUser(req.authUser.id);
    res.json({
      user: req.authUser,
      settings,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.patch(
  '/auth/profile',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!req.authUser) {
        throw new ApiError(401, 'AUTH_REQUIRED', 'Authentication required.');
      }

      const parsed = updateProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(400, 'VALIDATION_ERROR', formatZodMessage(parsed.error.issues));
      }

      await ensureDatabaseConnected();
      const updated = await UserModel.findByIdAndUpdate(
        req.authUser.id,
        {
          $set: {
            fullName: parsed.data.fullName,
            photoURL: parsed.data.photoURL || '',
          },
        },
        { returnDocument: 'after', runValidators: true }
      );

      if (!updated) {
        throw new ApiError(404, 'USER_NOT_FOUND', 'User account was not found.');
      }

      res.json({
        success: true,
        user: toAuthUser(updated),
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.delete(
  '/auth/account',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!req.authUser) {
        throw new ApiError(401, 'AUTH_REQUIRED', 'Authentication required.');
      }

      await ensureDatabaseConnected();
      await Promise.all([
        ProjectModel.deleteMany({ userId: req.authUser.id }),
        UserSettingsModel.deleteOne({ userId: req.authUser.id }),
        UserModel.findByIdAndDelete(req.authUser.id),
      ]);

      clearSessionCookie(req, res);
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post('/auth/forgot-password', resetRateLimiter, async (req, res, next) => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, 'VALIDATION_ERROR', formatZodMessage(parsed.error.issues));
    }

    if (!isEmailConfigured()) {
      throw new ApiError(
        503,
        'EMAIL_NOT_CONFIGURED',
        'Password reset email service is not configured. Please set EMAIL_HOST, EMAIL_PORT, EMAIL_USER, and EMAIL_PASSWORD in your environment variables.'
      );
    }

    const { email } = parsed.data;
    await ensureDatabaseConnected();

    const userDoc = await UserModel.findOne({ email }).select(
      '+resetPasswordTokenHash +resetPasswordExpiresAt'
    );

    if (userDoc) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

      userDoc.resetPasswordTokenHash = tokenHash;
      userDoc.resetPasswordExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await userDoc.save();

      const baseOrigin = resolveClientOrigin(req);
      const resetUrl = `${baseOrigin}/reset-password?token=${encodeURIComponent(rawToken)}`;

      await sendPasswordResetEmail({
        to: userDoc.email,
        fullName: userDoc.fullName,
        resetUrl,
      });
    }

    res.json({
      success: true,
      message:
        'If an account exists for that email address, a password reset link has been sent.',
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/reset-password', resetRateLimiter, async (req, res, next) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, 'VALIDATION_ERROR', formatZodMessage(parsed.error.issues));
    }

    const { token, password } = parsed.data;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    await ensureDatabaseConnected();
    const userDoc = await UserModel.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
    }).select('+resetPasswordTokenHash +resetPasswordExpiresAt +passwordHash');

    if (!userDoc) {
      throw new ApiError(
        400,
        'INVALID_RESET_TOKEN',
        'This password reset token is invalid or has expired. Please request a new reset link.'
      );
    }

    userDoc.passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    userDoc.resetPasswordTokenHash = undefined;
    userDoc.resetPasswordExpiresAt = undefined;
    await userDoc.save();

    // Invalidate any existing session cookie so user signs in cleanly with new password
    clearSessionCookie(req, res);

    res.json({
      success: true,
      message: 'Your password has been reset successfully. You can now sign in.',
    });
  } catch (err) {
    next(err);
  }
});
