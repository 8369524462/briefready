import { describe, expect, it } from 'vitest';
import { validateAnalyzeInput } from '../server/validators/analyzeValidator';
import { analysisResultSchema } from '../shared/schemas';

describe('analyzeValidator', () => {
  it('accepts a realistic vague website request', () => {
    const result = validateAnalyzeInput({
      projectName: 'Local Bakery Site',
      projectType: 'Website',
      clientRequest: 'Build a modern website for my business quickly with a contact form.',
      additionalContext: 'Client runs an artisan bakery.',
    });
    expect(result.projectName).toBe('Local Bakery Site');
    expect(result.projectType).toBe('Website');
  });

  it('rejects overly short requests', () => {
    expect(() =>
      validateAnalyzeInput({
        clientRequest: 'hi',
      })
    ).toThrow(/at least 12 characters/i);
  });

  it('rejects gibberish or repetitive character strings', () => {
    expect(() =>
      validateAnalyzeInput({
        clientRequest: 'aaaaaaaaaaaaaaa',
      })
    ).toThrow(/meaningful project description/i);
  });

  it('validates a complete structured AI analysis payload via Zod', () => {
    const sample = {
      isValidRequest: true,
      validationMessage: '',
      suggestedProjectName: 'RoastCraft Storefront',
      detectedProjectType: 'E-commerce',
      summary: 'Online storefront for specialty coffee beans with checkout and order emails.',
      confirmedRequirements: [
        {
          id: 'c1',
          title: 'Shopping Cart & Checkout',
          evidence: 'shopping cart, Stripe checkout',
          explanation: 'Client explicitly asked for shopping cart and Stripe checkout.',
        },
      ],
      unclearRequirements: [
        {
          id: 'u1',
          requirement: 'Order tracking detail level',
          originalPhrase: 'order tracking emails',
          reason: 'Does not specify carrier API integration vs basic status updates.',
          suggestedClarification: 'Should emails only confirm dispatch or pull live tracking links?',
          priority: 'Medium',
          priorityReason: 'Affects shipping API integration effort.',
          potentialImpact: 'Could add 2-4 days of backend integration work.',
          resolved: false,
        },
      ],
      missingInformation: [
        {
          id: 'm1',
          category: 'Timeline',
          missingDetail: 'Target launch deadline',
          importance: 'Critical for sprint planning',
          whyItMatters: 'Launch date dictates team allocation and scope.',
          suggestedQuestion: 'What is your target launch window?',
          priority: 'High',
          priorityReason: 'Directly drives delivery schedule.',
          potentialImpact: 'Risk of misaligned launch expectations.',
          resolved: false,
        },
      ],
      deliverables: [
        {
          id: 'd1',
          title: 'Stripe Checkout Integration',
          description: 'Implement Stripe payment flow for cart orders.',
          kind: 'confirmed',
          completed: false,
        },
      ],
      clarificationQuestions: [
        {
          id: 'q1',
          category: 'Timeline',
          question: 'When do you aim to launch the store?',
          priority: 'High',
          resolved: false,
        },
      ],
      brief: {
        projectName: 'RoastCraft Storefront',
        projectOverview: 'E-commerce site for specialty coffee.',
        projectObjectives: ['Sell coffee beans online'],
        confirmedRequirements: ['Shopping cart and Stripe checkout'],
        unclearRequirements: ['Order tracking email scope'],
        missingInformation: ['Target launch date'],
        deliverables: ['Stripe Checkout Integration'],
        projectConstraints: ['To be confirmed with the client'],
        acceptanceCriteria: ['To be confirmed with the client'],
        clarificationQuestions: ['When do you aim to launch the store?'],
      },
    };

    const parsed = analysisResultSchema.safeParse(sample);
    expect(parsed.success).toBe(true);
  });
});
