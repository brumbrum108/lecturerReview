import { Router } from 'express';
import { reviewController } from '../controllers/review.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const savedReviewRouter = Router();

savedReviewRouter.get('/', asyncHandler(reviewController.listSaved));
