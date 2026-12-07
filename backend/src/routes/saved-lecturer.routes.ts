import { Router } from 'express';
import { savedLecturerController } from '../controllers/saved-lecturer.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const savedLecturerRouter = Router();

savedLecturerRouter.get('/', asyncHandler(savedLecturerController.list));
savedLecturerRouter.get('/:id', asyncHandler(savedLecturerController.status));
savedLecturerRouter.post('/:id', asyncHandler(savedLecturerController.save));
savedLecturerRouter.delete('/:id', asyncHandler(savedLecturerController.unsave));
