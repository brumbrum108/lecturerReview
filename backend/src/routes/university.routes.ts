import { Router } from 'express';
import { universityController } from '../controllers/university.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const universityRouter = Router();

universityRouter.get('/', asyncHandler(universityController.list));
universityRouter.get('/:id', asyncHandler(universityController.getById));
