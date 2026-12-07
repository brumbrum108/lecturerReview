import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { optionalAuthenticate } from '../middlewares/optionalAuthenticate.js';
import { reviewController } from '../controllers/review.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const reviewRouter = Router();

reviewRouter.get('/', asyncHandler(reviewController.listRecent));
reviewRouter.get('/mine', authenticate, asyncHandler(reviewController.listMine));
reviewRouter.post('/', optionalAuthenticate, asyncHandler(reviewController.create));
reviewRouter.post('/:id/vote', authenticate, asyncHandler(reviewController.vote));
reviewRouter.post('/:id/save', authenticate, asyncHandler(reviewController.save));
reviewRouter.delete('/:id/save', authenticate, asyncHandler(reviewController.unsave));
reviewRouter.post('/:id/report', authenticate, asyncHandler(reviewController.report));
reviewRouter.patch('/:id/mine', authenticate, asyncHandler(reviewController.updateOwned));
reviewRouter.patch('/:id/anonymous', asyncHandler(reviewController.updateAnonymous));
reviewRouter.delete('/:id', authenticate, asyncHandler(reviewController.delete));
