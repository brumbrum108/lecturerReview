import { Router } from 'express';
import { adminLecturerController } from '../controllers/admin-lecturer.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const adminLecturerRouter = Router();

adminLecturerRouter.get('/', asyncHandler(adminLecturerController.list));
adminLecturerRouter.post('/', asyncHandler(adminLecturerController.create));
adminLecturerRouter.patch('/:id', asyncHandler(adminLecturerController.update));
adminLecturerRouter.delete('/:id', asyncHandler(adminLecturerController.softDelete));
