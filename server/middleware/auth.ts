import type { CookieOptions, NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import type { AuthUser } from '../../shared/schemas.ts';
import { ensureDatabaseConnected } from '../config/database.ts';
import { getServerConfig } from '../config/env.ts';
import { toAuthUser, UserModel } from '../models/User.ts';
import { ApiError } from './errorHandler.ts';

export const SESSION_COOKIE_NAME = 'briefready_session';

export interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
}

interface SessionJwtPayload {
  sub: string;
  email: string;
  iat?: number;
  exp?: number;
}

function isHttpsContext(req: Request): boolean {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto = typeof forwardedProto === 'string' ? forwardedProto.split(',')[0].trim() : '';
  return req.secure || proto === 'https' || getServerConfig().isProduction;
}

function buildCookieOptions(req: Request, maxAgeMs?: number): CookieOptions & { partitioned?: boolean } {
  const isHttps = isHttpsContext(req);
  const options: CookieOptions & { partitioned?: boolean } = {
    httpOnly: true,
    path: '/',
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
  };
  if (isHttps) {
    options.partitioned = true;
  }
  if (typeof maxAgeMs === 'number') {
    options.maxAge = maxAgeMs;
  }
  return options;
}

export function signSessionToken(user: { id: string; email: string }, rememberMe = false): string {
  const config = getServerConfig();
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
    },
    config.jwtSecret,
    {
      expiresIn: rememberMe ? '30d' : '1d',
    }
  );
}

export function setSessionCookie(req: Request, res: Response, token: string, rememberMe = false): void {
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const options = buildCookieOptions(req, rememberMe ? thirtyDaysMs : undefined);
  res.cookie(SESSION_COOKIE_NAME, token, options as CookieOptions);
}

export function clearSessionCookie(req: Request, res: Response): void {
  const options = buildCookieOptions(req);
  res.clearCookie(SESSION_COOKIE_NAME, options as CookieOptions);
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (!token || typeof token !== 'string') {
      throw new ApiError(401, 'AUTH_REQUIRED', 'Authentication is required. Please sign in.');
    }

    const config = getServerConfig();
    let decoded: SessionJwtPayload;
    try {
      decoded = jwt.verify(token, config.jwtSecret) as SessionJwtPayload;
    } catch (err) {
      clearSessionCookie(req, res);
      const isExpired = err instanceof jwt.TokenExpiredError;
      throw new ApiError(
        401,
        isExpired ? 'SESSION_EXPIRED' : 'SESSION_INVALID',
        isExpired
          ? 'Your session has expired. Please sign in again.'
          : 'Your session is invalid. Please sign in again.'
      );
    }

    if (!decoded?.sub || !mongoose.Types.ObjectId.isValid(decoded.sub)) {
      clearSessionCookie(req, res);
      throw new ApiError(401, 'SESSION_INVALID', 'Invalid session token. Please sign in again.');
    }

    await ensureDatabaseConnected();
    const userDoc = await UserModel.findById(decoded.sub);
    if (!userDoc) {
      clearSessionCookie(req, res);
      throw new ApiError(401, 'SESSION_INVALID', 'Account no longer exists. Please sign in again.');
    }

    req.authUser = toAuthUser(userDoc);
    next();
  } catch (err) {
    next(err);
  }
}
