import type { Request, Response } from 'express';
import { lecturerService } from '../services/lecturer.service.js';
import { compareLecturersSchema, listLecturersSchema } from '../validators/lecturer.validator.js';

export const lecturerController = {
  async list(req: Request, res: Response) {
    // Public endpoint dung cung schema list voi admin nhung service tu loc ban ghi active.
    const input = listLecturersSchema.parse(req.query);
    const result = await lecturerService.list(input);
    res.status(200).json(result);
  },

  async getById(req: Request, res: Response) {
    const result = await lecturerService.getById(req.params.id);
    res.status(200).json(result);
  },

  async compare(req: Request, res: Response) {
    // Compare can nhieu preference cua sinh vien nen validate body truoc khi goi AI/fallback.
    const input = compareLecturersSchema.parse(req.body);
    const result = await lecturerService.compare(input);
    res.status(200).json(result);
  }
};
