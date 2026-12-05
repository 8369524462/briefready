import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCopy, FileText, RotateCcw, ShieldAlert } from 'lucide-react';
import type { PriorityLevel, ProjectRecord } from '../../shared/schemas';
import { useProjects } from '../context/ProjectsContext';
import { useToast } from '../context/ToastContext';
import { copyTextToClipboard } from '../services/exportService';
import type { AppRoute } from './LandingPage';

interface UnifiedGap {
  source: 'unclear' | 'missing';
  id: string;
  title: string;
  meta: string;
  priority: PriorityLevel;
  reason: string;
  impact: string;
  question: string;
  resolved: boolean;
}

const PRIORITY_RANK: Record<PriorityLevel, number> = { High: 0, Medium: 1, Low: 2 };

export function GapDetectionPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { projects, activeProject, setActiveProjectId, updateProject } = useProjects();
  const { showToast } = useToast();

  const project: ProjectRecord | null = activeProject || projects[0] || null;
  const [priorityFilter, setPriorityFilter] = useState<'All' | PriorityLevel>('All');
  const [showResolved, setShowResolved] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const allGaps = useMemo<UnifiedGap[]>(() => {
    if (!project) return [];
    const unclear: UnifiedGap[] = project.analysis.unclearRequirements.map((u) => ({
      source: 'unclear',
      id: u.id,
      title: u.requirement,
      meta: `Unclear · "${u.originalPhrase}"`,
      priority: u.priority,
      reason: u.reason,
      impact: u.potentialImpact,
      question: u.suggestedClarification,
      resolved: u.resolved,
    }));
    const missing: UnifiedGap[] = project.analysis.missingInformation.map((m) => ({
      source: 'missing',
      id: m.id,
      title: m.missingDetail,
      meta: `Missing · ${m.category}`,
      priority: m.priority,
      reason: m.whyItMatters,
      impact: m.potentialImpact,
      question: m.suggestedQuestion,
      resolved: m.resolved,
    }));
    return [...unclear, ...missing].sort((a, b) => {
      if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    });
  }, [project]);

  const filteredGaps = useMemo(
    () =>
      allGaps.filter((g) => {
        if (priorityFilter !== 'All' && g.priority !== priorityFilter) return false;
        if (!showResolved && g.resolved) return false;
        return true;
      }),
    [allGaps, priorityFilter, showResolved]
  );

  if (!project) {
    return (
      <div className="rounded-2xl border border-dashed border-[#E4DDD3] bg-white p-12 text-center dark:border-[#382F29] dark:bg-[#221D19]">
        <ShieldAlert className="mx-auto h-8 w-8 text-[#B87555]" />
        <h1 className="mt-3 font-display text-2xl text-[#55443B] dark:text-[#F5F0E8]">
          No project selected
        </h1>
        <button
          type="button"
          onClick={() => onNavigate('/analyze')}
          className="mt-6 rounded-lg bg-[#B87555] px-5 py-2.5 text-sm font-medium text-white"
        >
          New Analysis
        </button>
      </div>
    );
  }

  const handleToggleResolved = async (gap: UnifiedGap) => {
    setUpdatingId(gap.id);
    try {
      const nextUnclear =
        gap.source === 'unclear'
          ? project.analysis.unclearRequirements.map((u) =>
              u.id === gap.id ? { ...u, resolved: !u.resolved } : u
            )
          : project.analysis.unclearRequirements;
      const nextMissing =
        gap.source === 'missing'
          ? project.analysis.missingInformation.map((m) =>
              m.id === gap.id ? { ...m, resolved: !m.resolved } : m
            )
          : project.analysis.missingInformation;

      await updateProject(project.id, {
        analysis: {
          ...project.analysis,
          unclearRequirements: nextUnclear,
          missingInformation: nextMissing,
          brief: {
            ...project.analysis.brief,
            unclearRequirements: nextUnclear
              .filter((u) => !u.resolved)
              .map((u) => `${u.requirement} ("${u.originalPhrase}")`),
            missingInformation: nextMissing
              .filter((m) => !m.resolved)
              .map((m) => `[${m.category}] ${m.missingDetail}`),
          },
        },
      });
      showToast('success', gap.resolved ? 'Gap reopened.' : 'Gap resolved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#55443B] dark:text-[#F5F0E8]">
            Gap Detection
          </h1>
          <p className="mt-1 text-sm text-[#78685F] dark:text-[#B9ABA0]">
            Prioritised clarifications before development starts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {projects.length > 1 && (
            <select
              aria-label="Select project"
              value={project.id}
              onChange={(e) => setActiveProjectId(e.target.value)}
              className="rounded-lg border border-[#E4DDD3] bg-white px-3 py-2 text-xs dark:border-[#382F29] dark:bg-[#221D19]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.projectName}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => onNavigate('/brief')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B87555] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#A16346]"
          >
            <FileText className="h-3.5 w-3.5" />
            Edit Brief
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4DDD3] bg-white p-3.5 dark:border-[#382F29] dark:bg-[#221D19]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[#F5F0E8] p-1 dark:bg-[#191512]">
            {(['All', 'High', 'Medium', 'Low'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setPriorityFilter(level)}
                className={`rounded-md px-3 py-1 text-xs font-medium ${
                  priorityFilter === level
                    ? 'bg-white text-[#55443B] shadow-xs dark:bg-[#221D19] dark:text-[#F5F0E8]'
                    : 'text-[#78685F] dark:text-[#B9ABA0]'
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          <label className="ml-2 inline-flex items-center gap-2 text-xs text-[#78685F] cursor-pointer dark:text-[#B9ABA0]">
            <input
              type="checkbox"
              checked={showResolved}
              onChange={(e) => setShowResolved(e.target.checked)}
              className="rounded accent-[#B87555]"
            />
            Show resolved
          </label>
        </div>

        <span className="text-xs text-[#78685F] tabular-nums dark:text-[#B9ABA0]">
          {allGaps.filter((g) => !g.resolved).length} open
        </span>
      </div>

      {filteredGaps.length === 0 ? (
        <div className="rounded-2xl border border-[#E4DDD3] bg-white p-10 text-center text-sm text-[#78685F] dark:border-[#382F29] dark:bg-[#221D19] dark:text-[#B9ABA0]">
          No gaps match this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredGaps.map((gap) => (
            <div
              key={`${gap.source}_${gap.id}`}
              className={`rounded-2xl border border-[#E4DDD3] bg-white p-5 dark:border-[#382F29] dark:bg-[#221D19] ${
                gap.resolved ? 'opacity-65' : ''
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`font-medium ${
                        gap.priority === 'High'
                          ? 'text-[#B87555]'
                          : gap.priority === 'Medium'
                            ? 'text-[#A67835]'
                            : 'text-[#78685F] dark:text-[#B9ABA0]'
                      }`}
                    >
                      {gap.priority} Priority
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#78685F] dark:text-[#B9ABA0]">{gap.meta}</span>
                    {gap.resolved && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#5E7A61] font-medium">Resolved</span>
                      </>
                    )}
                  </div>
                  <h2 className="mt-1 font-medium text-base text-[#55443B] dark:text-[#F5F0E8]">
                    {gap.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      void copyTextToClipboard(gap.question).then((ok) =>
                        showToast(ok ? 'info' : 'error', ok ? 'Question copied.' : 'Clipboard unavailable.')
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E4DDD3] px-3 py-1.5 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8]"
                  >
                    <ClipboardCopy className="h-3.5 w-3.5" />
                    Copy
                  </button>
                  <button
                    type="button"
                    disabled={updatingId === gap.id}
                    onClick={() => void handleToggleResolved(gap)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#B87555] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#A16346] disabled:opacity-50"
                  >
                    {gap.resolved ? <RotateCcw className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    {gap.resolved ? 'Reopen' : 'Resolve'}
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#E4DDD3] pt-3 text-xs md:grid-cols-3 dark:border-[#382F29]">
                <div>
                  <span className="font-medium text-[#55443B] dark:text-[#F5F0E8]">Why: </span>
                  <span className="text-[#78685F] dark:text-[#B9ABA0]">{gap.reason}</span>
                </div>
                <div>
                  <span className="font-medium text-[#55443B] dark:text-[#F5F0E8]">Impact: </span>
                  <span className="text-[#78685F] dark:text-[#B9ABA0]">{gap.impact}</span>
                </div>
                <div>
                  <span className="font-medium text-[#B87555]">Ask: </span>
                  <span className="text-[#3B2F29] dark:text-[#F5F0E8]">{gap.question}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
