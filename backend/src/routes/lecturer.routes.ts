import { Router } from 'express';
import { lecturerController } from '../controllers/lecturer.controller.js';
import { reviewController } from '../controllers/review.controller.js';
import { optionalAuthenticate } from '../middlewares/optionalAuthenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const lecturerRouter = Router();

lecturerRouter.get('/', asyncHandler(lecturerController.list));
lecturerRouter.post('/compare', asyncHandler(lecturerController.compare));
lecturerRouter.get('/:id/courses', asyncHandler(reviewController.listCourseSuggestions));
lecturerRouter.get('/:id/reviews', optionalAuthenticate, asyncHandler(reviewController.listByLecturer));
lecturerRouter.get('/:id', asyncHandler(lecturerController.getById));
