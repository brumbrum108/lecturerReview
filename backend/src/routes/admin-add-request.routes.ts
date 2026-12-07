import { Router } from 'express';
import { addRequestController } from '../controllers/add-request.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const adminAddRequestRouter = Router();

// Admin route: xem queue và duyệt/từ chối request.
adminAddRequestRouter.get('/', asyncHandler(addRequestController.list));
adminAddRequestRouter.patch('/:id', asyncHandler(addRequestController.updateStatus));
