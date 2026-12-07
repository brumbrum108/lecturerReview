import { randomUUID, createHash } from 'node:crypto';
import type { Request, Response } from 'express';
import { env } from '../config/env.js';

const COOKIE_NAME = 'anon_session';
const COOKIE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30;

const parseCookies = (header?: string) => {
  const cookies = new Map<string, string>();

  for (const part of header?.split(';') ?? []) {
    const [rawName, ...rawValue] = part.trim().split('=');
    if (!rawName || rawValue.length === 0) continue;
    cookies.set(rawName, decodeURIComponent(rawValue.join('=')));
  }

  return cookies;
};

export const hashAnonymousSession = (value: string) =>
  createHash('sha256')
    .update(`${env.JWT_SECRET}:anon:${value.trim()}`)
    .digest('hex');

export const getAnonymousSessionHash = (req: Request) => {
  const sessionId = parseCookies(req.headers.cookie).get(COOKIE_NAME);
  return sessionId ? hashAnonymousSession(sessionId) : null;
};

export const ensureAnonymousSessionHash = (req: Request, res: Response) => {
  const cookies = parseCookies(req.headers.cookie);
  const sessionId = cookies.get(COOKIE_NAME) || randomUUID();

  if (!cookies.has(COOKIE_NAME)) {
    res.cookie(COOKIE_NAME, sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      maxAge: COOKIE_MAX_AGE_MS,
      path: '/'
    });
  }

  return hashAnonymousSession(sessionId);
};
