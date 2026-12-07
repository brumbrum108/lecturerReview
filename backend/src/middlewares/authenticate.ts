import type { NextFunction, Request, Response } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { authService } from '../services/auth.service.js';
import { unauthorized } from '../utils/errors.js';

type AccessTokenPayload = JwtPayload & {
  role?: string;
};

export const authenticate = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw unauthorized();
    }

    const token = authHeader.slice('Bearer '.length);
    const payload = jwt.verify(token, env.JWT_SECRET) as AccessTokenPayload;

    if (!payload.sub) {
      throw unauthorized();
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub }
    });

    if (!user) {
      throw unauthorized();
    }

    req.user = authService.toPublicUser(user);
    next();
  } catch (error) {
    next(error instanceof Error && error.name === 'JsonWebTokenError' ? unauthorized() : error);
  }
};
