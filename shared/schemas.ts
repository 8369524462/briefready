import { z } from 'zod';

export const PROJECT_TYPES = [
  'Website',
  'Mobile Application',
  'E-commerce',
  'Software',
  'Business Platform',
  'Other',
] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number];

export const PRIORITY_LEVELS = ['High', 'Medium', 'Low'] as const;
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export const MISSING_CATEGORIES = [
  'Features',
  'Deliverables',
  'Timeline',
  'Budget',
  'Design',
  'Content',
  'Resources',
  'Responsibilities',
  'Technical Requirements',
  'Hosting',
  'Integrations',
  'Acceptance Criteria',
  'Other',
] as const;

export const QUESTION_CATEGORIES = [
  'Features',
  'Design',
  'Timeline',
  'Budget',
  'Content',
  'Technical Requirements',
  'Other',
] as const;

export const analyzeRequestSchema = z.object({
  projectName: z.string().trim().max(200, 'Project name must be 200 characters or fewer.').optional().default(''),
  projectType: z.enum(PROJECT_TYPES).optional(),
  clientRequest: z
    .string()
    .trim()
    .min(12, 'Please provide at least 12 characters describing the client request so we can analyse it meaningfully.')
    .max(20000, 'Client request must be 20,000 characters or fewer.'),
  additionalContext: z.string().trim().max(10000, 'Additional context must be 10,000 characters or fewer.').optional().default(''),
  preferredLanguage: z.string().trim().max(40).optional().default('English'),
});

export type AnalyzeRequestInput = z.infer<typeof analyzeRequestSchema>;

export const confirmedRequirementSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(300),
  evidence: z.string().min(1).max(1500),
  explanation: z.string().min(1).max(1000),
});

export const unclearRequirementSchema = z.object({
  id: z.string().min(1).max(64),
  requirement: z.string().min(1).max(300),
  originalPhrase: z.string().min(1).max(1500),
  reason: z.string().min(1).max(1000),
  suggestedClarification: z.string().min(1).max(1000),
  priority: z.enum(PRIORITY_LEVELS),
  priorityReason: z.string().min(1).max(1000),
  potentialImpact: z.string().min(1).max(1000),
  resolved: z.boolean().default(false),
});

export const missingInformationSchema = z.object({
  id: z.string().min(1).max(64),
  category: z.enum(MISSING_CATEGORIES),
  missingDetail: z.string().min(1).max(300),
  importance: z.string().min(1).max(500),
  whyItMatters: z.string().min(1).max(1000),
  suggestedQuestion: z.string().min(1).max(1000),
  priority: z.enum(PRIORITY_LEVELS),
  priorityReason: z.string().min(1).max(1000),
  potentialImpact: z.string().min(1).max(1000),
  resolved: z.boolean().default(false),
});

export const deliverableItemSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(300),
  description: z.string().min(1).max(1000),
  kind: z.enum(['confirmed', 'suggested']),
  completed: z.boolean().default(false),
});

export const clarificationQuestionSchema = z.object({
  id: z.string().min(1).max(64),
  category: z.enum(QUESTION_CATEGORIES),
  question: z.string().min(1).max(1000),
  priority: z.enum(PRIORITY_LEVELS),
  resolved: z.boolean().default(false),
});

export const structuredBriefSchema = z.object({
  projectName: z.string().min(1).max(200),
  projectOverview: z.string().min(1).max(4000),
  projectObjectives: z.array(z.string().min(1).max(500)).max(30),
  confirmedRequirements: z.array(z.string().min(1).max(600)).max(50),
  unclearRequirements: z.array(z.string().min(1).max(600)).max(50),
  missingInformation: z.array(z.string().min(1).max(600)).max(50),
  deliverables: z.array(z.string().min(1).max(600)).max(50),
  projectConstraints: z.array(z.string().min(1).max(600)).max(30),
  acceptanceCriteria: z.array(z.string().min(1).max(600)).max(30),
  clarificationQuestions: z.array(z.string().min(1).max(600)).max(50),
});

export const analysisResultSchema = z.object({
  isValidRequest: z.boolean(),
  validationMessage: z.string().max(1000),
  suggestedProjectName: z.string().min(1).max(200),
  detectedProjectType: z.enum(PROJECT_TYPES),
  summary: z.string().min(1).max(1500),
  confirmedRequirements: z.array(confirmedRequirementSchema).max(50),
  unclearRequirements: z.array(unclearRequirementSchema).max(50),
  missingInformation: z.array(missingInformationSchema).max(50),
  deliverables: z.array(deliverableItemSchema).max(50),
  clarificationQuestions: z.array(clarificationQuestionSchema).max(50),
  brief: structuredBriefSchema,
});

export type ConfirmedRequirement = z.infer<typeof confirmedRequirementSchema>;
export type UnclearRequirement = z.infer<typeof unclearRequirementSchema>;
export type MissingInformationItem = z.infer<typeof missingInformationSchema>;
export type DeliverableItem = z.infer<typeof deliverableItemSchema>;
export type ClarificationQuestion = z.infer<typeof clarificationQuestionSchema>;
export type StructuredBrief = z.infer<typeof structuredBriefSchema>;
export type AnalysisResult = z.infer<typeof analysisResultSchema>;

export const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password must be 128 characters or fewer.')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
  .regex(/[0-9]/, 'Password must include at least one number.')
  .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character.');

export const emailSchema = z
  .string()
  .trim()
  .email('Please enter a valid email address.')
  .max(200, 'Email must be 200 characters or fewer.')
  .transform((val) => val.toLowerCase());

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.')
      .max(120, 'Full name must be 120 characters or fewer.'),
    email: emailSchema,
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Please enter your password.').max(128),
  rememberMe: z.boolean().optional().default(false),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(16, 'Invalid or missing password reset token.').max(256),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(120, 'Full name must be 120 characters or fewer.'),
  photoURL: z
    .string()
    .trim()
    .max(500, 'Photo URL must be 500 characters or fewer.')
    .refine(
      (val) => !val || /^https?:\/\//i.test(val),
      'Photo URL must start with http:// or https://.'
    )
    .optional()
    .default(''),
});

export const userSettingsInputSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']),
  defaultProjectType: z.enum(PROJECT_TYPES),
  preferredLanguage: z.string().trim().min(2).max(40),
  emailNotifications: z.boolean(),
  defaultDashboardView: z.enum(['overview', 'projects', 'analysis']),
});

export const createProjectSchema = z.object({
  id: z.string().trim().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  projectName: z.string().trim().min(1).max(200),
  projectType: z.enum(PROJECT_TYPES),
  originalRequest: z.string().trim().min(1).max(20000),
  additionalContext: z.string().trim().max(10000).optional().default(''),
  status: z.enum(['draft', 'active', 'archived']).optional().default('active'),
  analysis: analysisResultSchema,
  userNotes: z.string().max(15000).optional().default(''),
});

export const updateProjectSchema = z.object({
  projectName: z.string().trim().min(1).max(200).optional(),
  projectType: z.enum(PROJECT_TYPES).optional(),
  status: z.enum(['draft', 'active', 'archived']).optional(),
  analysis: analysisResultSchema.optional(),
  userNotes: z.string().max(15000).optional(),
});

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  photoURL: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRecord {
  id: string;
  userId: string;
  projectName: string;
  projectType: ProjectType;
  originalRequest: string;
  additionalContext: string;
  status: 'draft' | 'active' | 'archived';
  analysis: AnalysisResult;
  userNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  userId: string;
  theme: 'light' | 'dark' | 'system';
  defaultProjectType: ProjectType;
  preferredLanguage: string;
  emailNotifications: boolean;
  defaultDashboardView: 'overview' | 'projects' | 'analysis';
  updatedAt?: string;
}
