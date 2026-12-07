import { Router } from 'express';
import { addRequestController } from '../controllers/add-request.controller.js';
import { optionalAuthenticate } from '../middlewares/optionalAuthenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const addRequestRouter = Router();

// Public route: ai cũng có thể gửi request thêm catalog.
addRequestRouter.post('/', optionalAuthenticate, asyncHandler(addRequestController.create));
