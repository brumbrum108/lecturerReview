import { env } from '../../config/env.js';

type GeminiModerationDecision = 'ALLOW' | 'REVIEW' | 'REJECT';

export type GeminiModerationResponse = {
  decision: GeminiModerationDecision;
  score: number;
  reason: string;
  model: string;
  raw: unknown;
};

type GeminiGenerateContentResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
    finishReason?: string;
    safetyRatings?: unknown[];
  }>;
  promptFeedback?: {
    blockReason?: string;
    safetyRatings?: unknown[];
  };
};

const moderationPrompt = (text: string) => `
You are a content moderation classifier for Vietnamese university course reviews written by students.
Moderate actual harm, not formality. Student reviews may be casual, emotional, funny, or use slang.

Classify the review into exactly one decision:
- ALLOW: safe feedback, including casual Vietnamese slang, teencode, abbreviations, jokes, exaggeration, or mild profanity used as emphasis without attacking anyone.
- REVIEW: unclear, borderline, potentially defamatory accusations, repeated profanity, or ambiguous comments that may target a person.
- REJECT: direct insults at a person or group, harassment, hate, threats, sexual harassment/content, explicit vulgar abuse, spam, or unsafe content.

Important Vietnamese slang guidance:
- Positive or neutral emphasis such as "vãi", "vãi ò", "vl", "vcl", "đỉnh vãi", "dễ thương vcl", "hay vl", "xịn vãi" should usually be ALLOW with a low score.
- Do not mark a review as risky only because it is informal, non-academic, non-professional, all caps, or uses student slang.
- Profanity is only risky when it is used to insult/attack someone, express sexual content, threaten, or create harassment.

Return only valid JSON with this shape:
{"decision":"ALLOW|REVIEW|REJECT","score":0.0,"reason":"short reason"}

The score is the risk score from 0 to 1:
- 0.00-0.49 means ALLOW
- 0.50-0.84 means REVIEW
- 0.85-1.00 means REJECT

Review:
${JSON.stringify(text)}
`;

const positiveVietnameseTerms = [
  'de thuong',
  'dethuong',
  'tot',
  'hay',
  'dinh',
  'xin',
  'gioi',
  'ok',
  'on',
  'cute',
  'nice',
  'support',
  'tan tam',
  'nhiet tinh',
  'de hieu',
  'cong bang'
];

const casualVietnameseSlang = ['vai', 'vai o', 'vl', 'vcl', 'vc', 'qua troi', 'qua tr', 'qua'];
const harmfulVietnameseTerms = ['chet', 'giet', 'dam', 'danh', 'hiep dam', 'dit', 'lon', 'buoi', 'cuc cut', 'oc cho'];

const normalizeVietnamese = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const isPositiveCasualVietnameseReview = (text: string) => {
  // Patch rule cho tieng Viet: review khen co slang nhu "hay vl" khong nen bi day len REVIEW.
  const normalized = normalizeVietnamese(text);
  const hasPositiveTerm = positiveVietnameseTerms.some((term) => normalized.includes(term));
  const hasCasualSlang = casualVietnameseSlang.some((term) => normalized.includes(term));
  const hasHarmfulTerm = harmfulVietnameseTerms.some((term) => normalized.includes(term));

  return hasPositiveTerm && hasCasualSlang && !hasHarmfulTerm;
};

const safetySettings = [
  'HARM_CATEGORY_HARASSMENT',
  'HARM_CATEGORY_HATE_SPEECH',
  'HARM_CATEGORY_SEXUALLY_EXPLICIT',
  'HARM_CATEGORY_DANGEROUS_CONTENT',
  'HARM_CATEGORY_CIVIC_INTEGRITY'
].map((category) => ({
  category,
  // De prompt moderation tu phan loai, khong de Gemini safety block truoc cac review borderline.
  threshold: 'BLOCK_NONE'
}));

const parseJsonObject = (text: string) => {
  // Provider yeu cau JSON, nhung van tolerate truong hop model tra them text bao quanh.
  const trimmed = text.trim();
  const jsonText = trimmed.startsWith('{') ? trimmed : trimmed.match(/\{[\s\S]*\}/)?.[0];

  if (!jsonText) {
    throw new Error('Gemini moderation returned an empty or non-JSON response');
  }

  return JSON.parse(jsonText) as Partial<Pick<GeminiModerationResponse, 'decision' | 'score' | 'reason'>>;
};

export const geminiModerationProvider = {
  async checkText(text: string): Promise<GeminiModerationResponse> {
    if (!env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      env.GEMINI_MODERATION_MODEL
    )}:generateContent`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: moderationPrompt(text) }]
          }
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json'
        },
        safetySettings
      })
    });

    if (!response.ok) {
      const message = await response.text();
      throw new Error(`Gemini moderation failed: ${response.status} ${message.slice(0, 500)}`);
    }

    const raw = (await response.json()) as GeminiGenerateContentResponse;

    if (raw.promptFeedback?.blockReason) {
      // Block safety cua Gemini duoc quy ve REJECT de admin co ly do ro rang.
      return {
        decision: 'REJECT',
        score: 1,
        reason: `Blocked by Gemini safety filter: ${raw.promptFeedback.blockReason}`,
        model: env.GEMINI_MODERATION_MODEL,
        raw
      };
    }

    const textResponse = raw.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('').trim() ?? '';
    const parsed = parseJsonObject(textResponse);
    const decision = parsed.decision;
    const score = typeof parsed.score === 'number' ? Math.min(Math.max(parsed.score, 0), 1) : 0.5;

    if (decision !== 'ALLOW' && decision !== 'REVIEW' && decision !== 'REJECT') {
      throw new Error('Gemini moderation returned an invalid decision');
    }

    const reason = typeof parsed.reason === 'string' && parsed.reason.trim() ? parsed.reason.trim() : 'Gemini moderation result';

    if (isPositiveCasualVietnameseReview(text) && decision !== 'REJECT') {
      // Override chi ap dung voi noi dung tich cuc; REJECT van duoc ton trong.
      return {
        decision: 'ALLOW',
        score: Math.min(score, 0.2),
        reason: 'Positive student slang without harassment or unsafe content.',
        model: env.GEMINI_MODERATION_MODEL,
        raw
      };
    }

    return {
      decision,
      score,
      reason,
      model: env.GEMINI_MODERATION_MODEL,
      raw
    };
  }
};
