import type { Request, Response } from 'express';
import { Role } from '@prisma/client';
import { reviewService } from '../services/review.service.js';
import { forbidden, unauthorized } from '../utils/errors.js';
import { ensureAnonymousSessionHash, getAnonymousSessionHash } from '../utils/anonymousSession.js';
import { createReviewSchema, listCourseSuggestionsSchema, listRecentReviewsSchema, listReviewsSchema, reportReviewSchema, updateAnonymousReviewSchema, voteReviewSchema } from '../validators/review.validator.js';

const requireUserId = (req: Request) => {
  if (!req.user?.id) {
    throw unauthorized();
  }

  return req.user.id;
};

const requireAdmin = (req: Request) => {
  if (req.user?.role !== Role.ADMIN) {
    throw forbidden('Admin role required');
  }
};

export const reviewController = {
  async listRecent(req: Request, res: Response) {
    const input = listRecentReviewsSchema.parse(req.query);
    const result = await reviewService.listRecent(input);
    res.status(200).json(result);
  },

  async create(req: Request, res: Response) {
    const input = createReviewSchema.parse(req.body);
    const anonymousSessionHash = ensureAnonymousSessionHash(req, res);
    const result = await reviewService.create(input, anonymousSessionHash, req.user?.id);
    res.status(201).json(result);
  },

  async listByLecturer(req: Request, res: Response) {
    const input = listReviewsSchema.parse(req.query);
    const result = await reviewService.listByLecturer(req.params.id, input, req.user?.id, getAnonymousSessionHash(req));
    res.status(200).json(result);
  },

  async vote(req: Request, res: Response) {
    const input = voteReviewSchema.parse(req.body);
    const result = await reviewService.vote(requireUserId(req), req.params.id, input);
    res.status(200).json(result);
  },

  async save(req: Request, res: Response) {
    const result = await reviewService.save(requireUserId(req), req.params.id);
    res.status(200).json(result);
  },

  async unsave(req: Request, res: Response) {
    const result = await reviewService.unsave(requireUserId(req), req.params.id);
    res.status(200).json(result);
  },

  async report(req: Request, res: Response) {
    if (req.user?.role === Role.ADMIN) {
      throw forbidden('Admin accounts cannot report reviews');
    }

    const input = reportReviewSchema.parse(req.body);
    const result = await reviewService.report(requireUserId(req), req.params.id, input);
    res.status(200).json(result);
  },

  async delete(req: Request, res: Response) {
    const result = req.user?.role === Role.ADMIN
      ? await reviewService.delete(req.params.id)
      : await reviewService.deleteOwned(requireUserId(req), req.params.id);
    res.status(200).json(result);
  },

  async updateAnonymous(req: Request, res: Response) {
    const input = updateAnonymousReviewSchema.parse(req.body);
    const result = await reviewService.updateAnonymous(req.params.id, input, getAnonymousSessionHash(req));
    res.status(200).json(result);
  },

  async updateOwned(req: Request, res: Response) {
    const input = updateAnonymousReviewSchema.parse(req.body);
    const result = await reviewService.updateOwned(requireUserId(req), req.params.id, input);
    res.status(200).json(result);
  },

  async listMine(req: Request, res: Response) {
    const result = await reviewService.listMine(requireUserId(req));
    res.status(200).json(result);
  },

  async listSaved(req: Request, res: Response) {
    const result = await reviewService.listSaved(requireUserId(req));
    res.status(200).json(result);
  },

  async listCourseSuggestions(req: Request, res: Response) {
    const input = listCourseSuggestionsSchema.parse(req.query);
    const result = await reviewService.listCourseSuggestions(req.params.id, input);
    res.status(200).json(result);
  }
};
