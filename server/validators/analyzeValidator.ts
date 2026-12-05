import { analyzeRequestSchema, type AnalyzeRequestInput } from '../../shared/schemas.ts';
import { ApiError } from '../middleware/errorHandler.ts';

export function validateAnalyzeInput(payload: unknown): AnalyzeRequestInput {
  const parsed = analyzeRequestSchema.safeParse(payload);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new ApiError(400, 'VALIDATION_ERROR', firstIssue?.message || 'Invalid project request payload.');
  }

  const text = parsed.data.clientRequest;
  const words = text.split(/\s+/).filter(Boolean);
  const uniqueChars = new Set(text.toLowerCase().replace(/\s+/g, '')).size;

  if (words.length < 3 || uniqueChars < 5) {
    throw new ApiError(
      400,
      'INSUFFICIENT_CONTENT',
      'Please enter a meaningful project description (at least a few descriptive words) so BriefReady can extract requirements.'
    );
  }

  return parsed.data;
}
