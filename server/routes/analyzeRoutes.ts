import { Router } from 'express';
import { requireAuth } from '../middleware/auth.ts';
import { createRateLimiter } from '../middleware/rateLimit.ts';
import { analyzeClientRequest } from '../services/geminiAnalysisService.ts';
import { validateAnalyzeInput } from '../validators/analyzeValidator.ts';

export const analyzeRouter = Router();

const analyzeRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 15,
  keyPrefix: 'analyze',
  message: 'Too many analysis requests. Please wait a moment and try again.',
});

analyzeRouter.post('/analyze', requireAuth, analyzeRateLimiter, async (req, res, next) => {
  try {
    const validatedInput = validateAnalyzeInput(req.body);
    const analysis = await analyzeClientRequest(validatedInput);
    res.json({
      success: true,
      analysis,
    });
  } catch (err) {
    next(err);
  }
});
