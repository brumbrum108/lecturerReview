import type { Request, Response } from 'express';
import { universityService } from '../services/university.service.js';
import { listUniversitiesSchema } from '../validators/university.validator.js';

export const universityController = {
  async list(req: Request, res: Response) {
    const input = listUniversitiesSchema.parse(req.query);
    const result = await universityService.list(input);
    res.status(200).json(result);
  },

  async getById(req: Request, res: Response) {
    const result = await universityService.getById(req.params.id);
    res.status(200).json(result);
  }
};
