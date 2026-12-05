import { GoogleGenAI, Type } from '@google/genai';
import {
  analysisResultSchema,
  MISSING_CATEGORIES,
  PRIORITY_LEVELS,
  PROJECT_TYPES,
  QUESTION_CATEGORIES,
  type AnalysisResult,
  type AnalyzeRequestInput,
} from '../../shared/schemas.ts';
import { getServerConfig } from '../config/env.ts';
import { ApiError } from '../middleware/errorHandler.ts';

const SYSTEM_INSTRUCTION = `You are a Principal Business Analyst and Software Requirements Engineer for BriefReady.
Your job is to dissect a raw client project request (plus optional additional context) and produce a rigorously factual, evidence-linked requirement analysis and structured project brief.

STRICT ACCURACY & ANTI-HALLUCINATION RULES:
1. Analyze ONLY the provided client request and additional context. NEVER invent features, deadlines, budgets, user counts, hosting providers, tech stacks, or integrations that were not explicitly stated.
2. NEVER silently convert an assumption into a Confirmed Requirement.
3. For EVERY Confirmed Requirement:
   - It must be explicitly requested in the client's text or additional context.
   - "evidence" MUST be an exact, verbatim substring or quotation copied from the client's message (never fabricated or paraphrased in quotes).
4. For EVERY Unclear Requirement:
   - Identify vague, subjective, or ambiguous phrases (e.g., "modern website", "quickly", "scalable", "user-friendly", "basic features", "reasonable price").
   - "originalPhrase" MUST be an exact phrase from the client's message.
   - Explain clearly why it is ambiguous, write a non-repetitive clarification question, assign priority (High, Medium, or Low), explain why it has that priority, and describe the potential project impact on scope, budget, timeline, or acceptance.
5. For Missing Information:
   - Identify critical gaps across relevant categories ONLY (do not force categories that make no sense for the project).
   - Explain what is missing, why it matters, its importance, a suggested client question, priority (High, Medium, Low), priority reason, and potential project impact.
6. For Deliverables:
   - Separate "confirmed" deliverables (directly backed by confirmed requirements) from "suggested" deliverables (standard or inferred items that explicitly require client confirmation).
7. For Client Clarification Questions:
   - Generate concise, practical, non-repetitive questions grouped into: Features, Design, Timeline, Budget, Content, Technical Requirements, Other.
8. For the Draft Project Brief:
   - Use "To be confirmed with the client" wherever timeline, budget, constraints, or acceptance criteria were not provided by the client.
9. If the input is gibberish, nonsensical, or has zero actionable project intent (e.g., random characters or unrelated spam), set isValidRequest=false and provide a constructive validationMessage. Otherwise set isValidRequest=true.
10. Write all natural-language fields in the requested preferredLanguage (default English), while keeping JSON keys and enum values exact.`;

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isValidRequest: { type: Type.BOOLEAN },
    validationMessage: { type: Type.STRING },
    suggestedProjectName: { type: Type.STRING },
    detectedProjectType: { type: Type.STRING, enum: [...PROJECT_TYPES] },
    summary: { type: Type.STRING },
    confirmedRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          evidence: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ['id', 'title', 'evidence', 'explanation'],
      },
    },
    unclearRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          requirement: { type: Type.STRING },
          originalPhrase: { type: Type.STRING },
          reason: { type: Type.STRING },
          suggestedClarification: { type: Type.STRING },
          priority: { type: Type.STRING, enum: [...PRIORITY_LEVELS] },
          priorityReason: { type: Type.STRING },
          potentialImpact: { type: Type.STRING },
          resolved: { type: Type.BOOLEAN },
        },
        required: [
          'id',
          'requirement',
          'originalPhrase',
          'reason',
          'suggestedClarification',
          'priority',
          'priorityReason',
          'potentialImpact',
          'resolved',
        ],
      },
    },
    missingInformation: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          category: { type: Type.STRING, enum: [...MISSING_CATEGORIES] },
          missingDetail: { type: Type.STRING },
          importance: { type: Type.STRING },
          whyItMatters: { type: Type.STRING },
          suggestedQuestion: { type: Type.STRING },
          priority: { type: Type.STRING, enum: [...PRIORITY_LEVELS] },
          priorityReason: { type: Type.STRING },
          potentialImpact: { type: Type.STRING },
          resolved: { type: Type.BOOLEAN },
        },
        required: [
          'id',
          'category',
          'missingDetail',
          'importance',
          'whyItMatters',
          'suggestedQuestion',
          'priority',
          'priorityReason',
          'potentialImpact',
          'resolved',
        ],
      },
    },
    deliverables: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          kind: { type: Type.STRING, enum: ['confirmed', 'suggested'] },
          completed: { type: Type.BOOLEAN },
        },
        required: ['id', 'title', 'description', 'kind', 'completed'],
      },
    },
    clarificationQuestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          category: { type: Type.STRING, enum: [...QUESTION_CATEGORIES] },
          question: { type: Type.STRING },
          priority: { type: Type.STRING, enum: [...PRIORITY_LEVELS] },
          resolved: { type: Type.BOOLEAN },
        },
        required: ['id', 'category', 'question', 'priority', 'resolved'],
      },
    },
    brief: {
      type: Type.OBJECT,
      properties: {
        projectName: { type: Type.STRING },
        projectOverview: { type: Type.STRING },
        projectObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
        confirmedRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
        unclearRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
        missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
        deliverables: { type: Type.ARRAY, items: { type: Type.STRING } },
        projectConstraints: { type: Type.ARRAY, items: { type: Type.STRING } },
        acceptanceCriteria: { type: Type.ARRAY, items: { type: Type.STRING } },
        clarificationQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'projectName',
        'projectOverview',
        'projectObjectives',
        'confirmedRequirements',
        'unclearRequirements',
        'missingInformation',
        'deliverables',
        'projectConstraints',
        'acceptanceCriteria',
        'clarificationQuestions',
      ],
    },
  },
  required: [
    'isValidRequest',
    'validationMessage',
    'suggestedProjectName',
    'detectedProjectType',
    'summary',
    'confirmedRequirements',
    'unclearRequirements',
    'missingInformation',
    'deliverables',
    'clarificationQuestions',
    'brief',
  ],
};

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new ApiError(504, 'AI_TIMEOUT', 'The requirement analysis timed out. Please try again.'));
    }, timeoutMs);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

export async function analyzeClientRequest(input: AnalyzeRequestInput): Promise<AnalysisResult> {
  const config = getServerConfig();
  if (!config.geminiApiKey) {
    throw new ApiError(
      503,
      'AI_NOT_CONFIGURED',
      'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey: config.geminiApiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const userPrompt = [
    `Preferred Output Language: ${input.preferredLanguage || 'English'}`,
    `Supplied Project Name: ${input.projectName || 'Not specified — infer a concise working title from the request'}`,
    `Supplied Project Type: ${input.projectType || 'Not specified — classify from the request'}`,
    '',
    '=== ORIGINAL CLIENT REQUEST (PRESERVE EXACT QUOTES FOR EVIDENCE) ===',
    input.clientRequest,
    '',
    '=== ADDITIONAL CONTEXT ===',
    input.additionalContext || 'None provided.',
  ].join('\n');

  let rawText: string | undefined;
  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model: config.geminiModel,
        contents: userPrompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_RESPONSE_SCHEMA,
        },
      }),
      45000
    );
    rawText = response.text;
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      throw err;
    }

    const msg = err instanceof Error ? err.message : String(err);
    const lower = msg.toLowerCase();
    if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
      throw new ApiError(
        429,
        'AI_RATE_LIMIT',
        'AI analysis quota or rate limit reached. Please wait a moment and retry.'
      );
    }
    if (lower.includes('api_key') || lower.includes('403') || lower.includes('permission_denied')) {
      throw new ApiError(
        503,
        'AI_AUTH_ERROR',
        'Gemini API authentication failed. Please verify the configured GEMINI_API_KEY in Secrets.'
      );
    }
    if (lower.includes('404') || lower.includes('not_found')) {
      throw new ApiError(
        502,
        'AI_MODEL_ERROR',
        'Configured Gemini model is unavailable. Check GEMINI_MODEL configuration.'
      );
    }

    throw new ApiError(
      502,
      'AI_UPSTREAM_ERROR',
      'Unable to complete requirement analysis right now. Please retry.'
    );
  }

  if (!rawText || !rawText.trim()) {
    throw new ApiError(502, 'AI_EMPTY_RESPONSE', 'The AI service returned an empty response. Please retry.');
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText.trim());
  } catch {
    throw new ApiError(
      502,
      'AI_MALFORMED_RESPONSE',
      'The AI response could not be parsed cleanly. Please retry the analysis.'
    );
  }

  const validated = analysisResultSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new ApiError(
      502,
      'AI_SCHEMA_MISMATCH',
      'The AI response missed required structured fields. Please retry the analysis.'
    );
  }

  const data = validated.data;
  if (!data.isValidRequest) {
    throw new ApiError(
      422,
      'INVALID_CLIENT_REQUEST',
      data.validationMessage || 'The input does not contain enough recognizable project details to analyse.'
    );
  }

  // Normalize booleans and ensure project name / type honor user's explicit input if provided
  return {
    ...data,
    suggestedProjectName: input.projectName || data.suggestedProjectName,
    detectedProjectType: input.projectType || data.detectedProjectType,
    unclearRequirements: data.unclearRequirements.map((item, idx) => ({
      ...item,
      id: item.id || `unc-${idx + 1}`,
      resolved: false,
    })),
    missingInformation: data.missingInformation.map((item, idx) => ({
      ...item,
      id: item.id || `mis-${idx + 1}`,
      resolved: false,
    })),
    deliverables: data.deliverables.map((item, idx) => ({
      ...item,
      id: item.id || `del-${idx + 1}`,
      completed: false,
    })),
    clarificationQuestions: data.clarificationQuestions.map((item, idx) => ({
      ...item,
      id: item.id || `q-${idx + 1}`,
      resolved: false,
    })),
    brief: {
      ...data.brief,
      projectName: input.projectName || data.brief.projectName || data.suggestedProjectName,
    },
  };
}
