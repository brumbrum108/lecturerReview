import type { Request, Response } from 'express';
import { authService } from '../services/auth.service.js';
import { loginSchema, registerSchema } from '../validators/auth.validator.js';

export const authController = {
  async register(req: Request, res: Response) {
    const input = registerSchema.parse(req.body);
    const result = await authService.register(input);
    res.status(201).json(result);
  },

  async login(req: Request, res: Response) {
    const input = loginSchema.parse(req.body);
    const result = await authService.login(input);
    res.status(200).json(result);
  },

  async me(req: Request, res: Response) {
    res.status(200).json({ user: req.user });
  }
};
