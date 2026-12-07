export type ModerationDecision = 'ALLOW' | 'PENDING' | 'REJECT';
export type ModerationStatus = 'PUBLISHED' | 'PENDING' | 'REJECTED';

export type ModerationOutcome = {
  status: ModerationStatus;
  decision: ModerationDecision;
  reason: string;
  model?: string;
  result?: unknown;
  score: number;
  moderatedAt?: Date;
};

export type ModerationCheckInput = {
  text: string;
};

