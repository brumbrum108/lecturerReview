import { Router } from 'express';
import { adminReportController } from '../controllers/admin-report.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const adminReportRouter = Router();

adminReportRouter.get('/', asyncHandler(adminReportController.list));
adminReportRouter.get('/moderation', asyncHandler(adminReportController.listModerationQueue));
adminReportRouter.patch('/moderation/:reviewId', asyncHandler(adminReportController.updateModerationStatus));
adminReportRouter.patch('/:userId/:reviewId', asyncHandler(adminReportController.updateStatus));
