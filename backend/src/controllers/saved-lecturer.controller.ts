import type { Request, Response } from 'express';
import { unauthorized } from '../utils/errors.js';
import { savedLecturerService } from '../services/saved-lecturer.service.js';

const requireUserId = (req: Request) => {
  if (!req.user?.id) {
    throw unauthorized();
  }

  return req.user.id;
};

export const savedLecturerController = {
  async list(req: Request, res: Response) {
    const result = await savedLecturerService.list(requireUserId(req));
    res.status(200).json(result);
  },

  async status(req: Request, res: Response) {
    const result = await savedLecturerService.status(requireUserId(req), req.params.id);
    res.status(200).json(result);
  },

  async save(req: Request, res: Response) {
    const result = await savedLecturerService.save(requireUserId(req), req.params.id);
    res.status(200).json(result);
  },

  async unsave(req: Request, res: Response) {
    const result = await savedLecturerService.unsave(requireUserId(req), req.params.id);
    res.status(200).json(result);
  }
};
