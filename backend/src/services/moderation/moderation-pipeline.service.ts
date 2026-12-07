import { env } from '../../config/env.js';
import { geminiModerationProvider } from './gemini-moderation.provider.js';
import type { ModerationCheckInput, ModerationOutcome } from './types.js';

export const moderationPipeline = {
  async checkReview(input: ModerationCheckInput): Promise<ModerationOutcome> {
    try {
      const moderation = await geminiModerationProvider.checkText(input.text);
      const score = moderation.score;

      // High risk hoac model reject thi chan ngay, khong dua vao hang doi admin.
      if (moderation.decision === 'REJECT' || score >= env.MODERATION_HIGH_THRESHOLD) {
        return {
          status: 'REJECTED',
          decision: 'REJECT',
          reason: moderation.reason || 'Rejected by Gemini moderation',
          model: moderation.model,
          result: moderation,
          score,
          moderatedAt: new Date()
        };
      }

      // Borderline thi cho admin duyet thu cong thay vi publish tu dong.
      if (moderation.decision === 'REVIEW' || score >= env.MODERATION_MEDIUM_THRESHOLD) {
        return {
          status: 'PENDING',
          decision: 'PENDING',
          reason: moderation.reason || 'Needs manual review',
          model: moderation.model,
          result: moderation,
          score,
          moderatedAt: new Date()
        };
      }

      // Low risk duoc publish ngay de trai nghiem review nhanh hon.
      return {
        status: 'PUBLISHED',
        decision: 'ALLOW',
        reason: moderation.reason || 'Passed Gemini moderation',
        model: moderation.model,
        result: moderation,
        score,
        moderatedAt: new Date()
      };
    } catch (error) {
      // Khi moderation loi, chon PENDING de khong mat review va khong publish noi dung chua duyet.
      return {
        status: 'PENDING',
        decision: 'PENDING',
        reason: error instanceof Error ? error.message : 'Moderation unavailable',
        score: 0,
        moderatedAt: new Date()
      };
    }
  }
};
