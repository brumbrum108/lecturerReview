import { Router } from 'express';
import { adminUniversityController } from '../controllers/admin-university.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const adminUniversityRouter = Router();

adminUniversityRouter.post('/', asyncHandler(adminUniversityController.create));
adminUniversityRouter.patch('/:id', asyncHandler(adminUniversityController.update));
adminUniversityRouter.delete('/:id', asyncHandler(adminUniversityController.softDelete));
