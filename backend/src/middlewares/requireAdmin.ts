import { Role } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { forbidden, unauthorized } from '../utils/errors.js';

export const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) {
    next(unauthorized());
    return;
  }

  if (req.user.role !== Role.ADMIN) {
    next(forbidden('Admin role required'));
    return;
  }

  next();
};
