import type { NextFunction, Request, Response } from 'express';
import { getServerConfig } from '../config/env.ts';
import { SESSION_COOKIE_NAME } from './auth.ts';
import { ApiError } from './errorHandler.ts';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function extractHost(urlString: string): string | null {
  try {
    return new URL(urlString).host.toLowerCase();
  } catch {
    return null;
  }
}

function getAllowedHosts(req: Request): Set<string> {
  const hosts = new Set<string>();
  const forwardedHost = req.headers['x-forwarded-host'];
  if (typeof forwardedHost === 'string' && forwardedHost.trim()) {
    hosts.add(forwardedHost.split(',')[0].trim().toLowerCase());
  }
  const hostHeader = req.get('host');
  if (hostHeader) {
    hosts.add(hostHeader.trim().toLowerCase());
  }
  const config = getServerConfig();
  const clientHost = extractHost(config.clientUrl);
  if (clientHost) {
    hosts.add(clientHost);
  }
  const appHost = extractHost(process.env.APP_URL || '');
  if (appHost) {
    hosts.add(appHost);
  }
  return hosts;
}

export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
    return next();
  }

  const allowedHosts = getAllowedHosts(req);
  const origin = req.get('origin');
  const referer = req.get('referer');
  let verifiedSameOrigin = false;

  if (origin) {
    const originHost = extractHost(origin);
    if (!originHost || !allowedHosts.has(originHost)) {
      return next(
        new ApiError(403, 'CSRF_ORIGIN_MISMATCH', 'Request origin is not permitted for this action.')
      );
    }
    verifiedSameOrigin = true;
  } else if (referer) {
    const refererHost = extractHost(referer);
    if (!refererHost || !allowedHosts.has(refererHost)) {
      return next(
        new ApiError(403, 'CSRF_REFERER_MISMATCH', 'Request referer is not permitted for this action.')
      );
    }
    verifiedSameOrigin = true;
  }

  const hasSessionCookie = Boolean(req.cookies?.[SESSION_COOKIE_NAME]);
  const requestedWith = req.get('x-requested-with');
  const hasCustomHeader =
    requestedWith === 'BriefReady' || requestedWith === 'XMLHttpRequest';

  if (hasSessionCookie && !verifiedSameOrigin && !hasCustomHeader) {
    return next(
      new ApiError(
        403,
        'CSRF_TOKEN_REQUIRED',
        'Missing CSRF verification header for cookie-authenticated mutation.'
      )
    );
  }

  return next();
}
