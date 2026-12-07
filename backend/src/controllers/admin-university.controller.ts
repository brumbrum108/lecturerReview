import type { Request, Response } from 'express';
import { universityService } from '../services/university.service.js';
import {
  createUniversitySchema,
  updateUniversitySchema
} from '../validators/university.validator.js';

export const adminUniversityController = {
  async create(req: Request, res: Response) {
    const input = createUniversitySchema.parse(req.body);
    const result = await universityService.create(input);
    res.status(201).json(result);
  },

  async update(req: Request, res: Response) {
    const input = updateUniversitySchema.parse(req.body);
    const result = await universityService.update(req.params.id, input);
    res.status(200).json(result);
  },

  async softDelete(req: Request, res: Response) {
    const result = await universityService.softDelete(req.params.id);
    res.status(200).json(result);
  }
};
