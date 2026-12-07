import type { Request, Response } from 'express';
import { reviewService } from '../services/review.service.js';
import { updateReviewModerationStatusSchema, updateReviewReportStatusSchema } from '../validators/review.validator.js';

export const adminReportController = {
  async list(_req: Request, res: Response) {
    const result = await reviewService.listReports();
    res.status(200).json(result);
  },

  async updateStatus(req: Request, res: Response) {
    const input = updateReviewReportStatusSchema.parse(req.body);
    const result = await reviewService.updateReportStatus(req.params.userId, req.params.reviewId, input);
    res.status(200).json(result);
  },

  async listModerationQueue(_req: Request, res: Response) {
    const result = await reviewService.listModerationQueue();
    res.status(200).json(result);
  },

  async updateModerationStatus(req: Request, res: Response) {
    const input = updateReviewModerationStatusSchema.parse(req.body);
    const result = await reviewService.updateModerationStatus(req.params.reviewId, input);
    res.status(200).json(result);
  }
};
