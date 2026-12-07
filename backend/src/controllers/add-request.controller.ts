import type { Request, Response } from 'express';
import { addRequestService } from '../services/add-request.service.js';
import {
  createAddRequestSchema,
  listAddRequestsSchema,
  updateAddRequestStatusSchema
} from '../validators/add-request.validator.js';

export const addRequestController = {
  async create(req: Request, res: Response) {
    // User gửi request vào queue, chưa public ngay.
    const input = createAddRequestSchema.parse(req.body);
    const result = await addRequestService.create(input, req.user?.id);
    res.status(201).json(result);
  },

  async list(req: Request, res: Response) {
    // Admin xem danh sách request.
    const input = listAddRequestsSchema.parse(req.query);
    const result = await addRequestService.list(input);
    res.status(200).json(result);
  },

  async updateStatus(req: Request, res: Response) {
    // Admin approve/reject từng request.
    const input = updateAddRequestStatusSchema.parse(req.body);
    const result = await addRequestService.updateStatus(req.params.id, input);
    res.status(200).json(result);
  }
};
