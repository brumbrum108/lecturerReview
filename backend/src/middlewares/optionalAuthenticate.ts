import type { NextFunction, Request, Response } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { authService } from '../services/auth.service.js';

type AccessTokenPayload = JwtPayload & {
  role?: string;
};

export const optionalAuthenticate = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = authHeader.slice('Bearer '.length);
    const payload = jwt.verify(token, env.JWT_SECRET) as AccessTokenPayload;

    if (!payload.sub) {
      next();
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub }
    });

    if (user) {
      req.user = authService.toPublicUser(user);
    }

    next();
  } catch {
    next();
  }
};
