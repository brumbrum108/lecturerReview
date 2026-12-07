import type { Request, Response } from 'express';
import { lecturerService } from '../services/lecturer.service.js';
import {
  createLecturerSchema,
  listLecturersSchema,
  updateLecturerSchema
} from '../validators/lecturer.validator.js';

export const adminLecturerController = {
  async list(req: Request, res: Response) {
    // Controller chi parse input va tra response; business logic nam trong service.
    const input = listLecturersSchema.parse(req.query);
    const result = await lecturerService.list(input);
    res.status(200).json(result);
  },

  async create(req: Request, res: Response) {
    // Zod parse se throw neu payload sai, errorHandler se format loi cho client.
    const input = createLecturerSchema.parse(req.body);
    const result = await lecturerService.create(input);
    res.status(201).json(result);
  },

  async update(req: Request, res: Response) {
    const input = updateLecturerSchema.parse(req.body);
    const result = await lecturerService.update(req.params.id, input);
    res.status(200).json(result);
  },

  async softDelete(req: Request, res: Response) {
    const result = await lecturerService.softDelete(req.params.id);
    res.status(200).json(result);
  }
};
