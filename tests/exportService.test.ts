import { describe, expect, it } from 'vitest';
import type { ProjectRecord } from '../shared/schemas';
import { formatBriefAsText, formatChecklistAsText, formatQuestionsAsText } from '../src/services/exportService';

const mockProject: ProjectRecord = {
  id: 'proj_test_1',
  userId: 'user_1',
  projectName: 'Edited Bakery Brief',
  projectType: 'Website',
  originalRequest: 'Build a modern website for my business quickly.',
  additionalContext: '',
  status: 'active',
  userNotes: 'Confirm photography ownership on Friday call.',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-02T12:00:00.000Z',
  analysis: {
    isValidRequest: true,
    validationMessage: '',
    suggestedProjectName: 'Bakery Website',
    detectedProjectType: 'Website',
    summary: 'Marketing website for local bakery.',
    confirmedRequirements: [],
    unclearRequirements: [],
    missingInformation: [],
    deliverables: [
      {
        id: 'd1',
        title: 'Responsive Landing Page',
        description: 'Build primary business landing page.',
        kind: 'confirmed',
        completed: true,
      },
      {
        id: 'd2',
        title: 'CMS Integration',
        description: 'Allow owner to update menu items.',
        kind: 'suggested',
        completed: false,
      },
    ],
    clarificationQuestions: [
      {
        id: 'q1',
        category: 'Timeline',
        question: 'What exact launch date do you need?',
        priority: 'High',
        resolved: false,
      },
    ],
    brief: {
      projectName: 'Edited Bakery Brief',
      projectOverview: 'Updated overview text edited by user.',
      projectObjectives: ['Establish online presence'],
      confirmedRequirements: ['Business website'],
      unclearRequirements: ['"Modern" aesthetic definition'],
      missingInformation: ['Budget range'],
      deliverables: ['Responsive Landing Page'],
      projectConstraints: ['To be confirmed with the client'],
      acceptanceCriteria: ['To be confirmed with the client'],
      clarificationQuestions: ['What exact launch date do you need?'],
    },
  },
};

describe('exportService formatting', () => {
  it('formats latest edited brief and user notes for clipboard copy', () => {
    const text = formatBriefAsText(mockProject);
    expect(text).toContain('PROJECT BRIEF: Edited Bakery Brief');
    expect(text).toContain('Updated overview text edited by user.');
    expect(text).toContain('Confirm photography ownership on Friday call.');
  });

  it('formats deliverables checklist preserving completion state and suggested confirmation notice', () => {
    const text = formatChecklistAsText(mockProject);
    expect(text).toContain('[x] Responsive Landing Page (Confirmed)');
    expect(text).toContain('[ ] CMS Integration (Suggested — requires client confirmation)');
  });

  it('formats clarification questions with category and priority', () => {
    const text = formatQuestionsAsText(mockProject);
    expect(text).toContain('[Timeline · High Priority] What exact launch date do you need?');
  });
});
