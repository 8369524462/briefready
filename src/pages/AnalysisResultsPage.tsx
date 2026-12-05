import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Download,
  Edit3,
  FileText,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  QUESTION_CATEGORIES,
  type DeliverableItem,
  type PriorityLevel,
  type ProjectRecord,
} from '../../shared/schemas';
import { useProjects } from '../context/ProjectsContext';
import { useToast } from '../context/ToastContext';
import {
  copyTextToClipboard,
  exportBriefToDocx,
  exportBriefToPdf,
  formatQuestionsAsText,
} from '../services/exportService';
import type { AppRoute } from './LandingPage';

type ResultTab = 'overview' | 'confirmed' | 'unclear' | 'missing' | 'deliverables' | 'questions';

const TABS: { id: ResultTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'unclear', label: 'Unclear' },
  { id: 'missing', label: 'Missing' },
  { id: 'deliverables', label: 'Deliverables' },
  { id: 'questions', label: 'Questions' },
];

export function AnalysisResultsPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { projects, activeProject, setActiveProjectId, updateProject } = useProjects();
  const { showToast } = useToast();

  const project: ProjectRecord | null = activeProject || projects[0] || null;
  const [activeTab, setActiveTab] = useState<ResultTab>('overview');
  const [showOriginalRequest, setShowOriginalRequest] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<'All' | PriorityLevel>('All');

  const [newDelivTitle, setNewDelivTitle] = useState('');
  const [newDelivKind, setNewDelivKind] = useState<'confirmed' | 'suggested'>('suggested');
  const [editingDelivId, setEditingDelivId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const groupedQuestions = useMemo(() => {
    if (!project) return [];
    return QUESTION_CATEGORIES.map((category) => ({
      category,
      items: project.analysis.clarificationQuestions.filter((q) => q.category === category),
    })).filter((g) => g.items.length > 0);
  }, [project]);

  if (!project) {
    return (
      <div className="rounded-2xl border border-dashed border-[#E4DDD3] bg-white p-12 text-center dark:border-[#382F29] dark:bg-[#221D19]">
        <FileText className="mx-auto h-8 w-8 text-[#B87555]" />
        <h1 className="mt-3 font-display text-2xl text-[#55443B] dark:text-[#F5F0E8]">
          No project selected
        </h1>
        <p className="mt-1 text-sm text-[#78685F] dark:text-[#B9ABA0]">
          Run a new analysis to review extracted requirements and gaps.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/analyze')}
          className="mt-6 rounded-lg bg-[#B87555] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A16346]"
        >
          Analyse a Project
        </button>
      </div>
    );
  }

  const { analysis } = project;

  const saveAnalysis = async (nextAnalysis: typeof analysis) => {
    try {
      await updateProject(project.id, { analysis: nextAnalysis });
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not save change.');
    }
  };

  const handleToggleUnclear = (id: string) => {
    const nextUnclear = analysis.unclearRequirements.map((u) =>
      u.id === id ? { ...u, resolved: !u.resolved } : u
    );
    void saveAnalysis({
      ...analysis,
      unclearRequirements: nextUnclear,
      brief: {
        ...analysis.brief,
        unclearRequirements: nextUnclear
          .filter((u) => !u.resolved)
          .map((u) => `${u.requirement} ("${u.originalPhrase}")`),
      },
    });
  };

  const handleToggleMissing = (id: string) => {
    const nextMissing = analysis.missingInformation.map((m) =>
      m.id === id ? { ...m, resolved: !m.resolved } : m
    );
    void saveAnalysis({
      ...analysis,
      missingInformation: nextMissing,
      brief: {
        ...analysis.brief,
        missingInformation: nextMissing
          .filter((m) => !m.resolved)
          .map((m) => `[${m.category}] ${m.missingDetail}`),
      },
    });
  };

  const handleToggleDeliverable = (id: string) => {
    const next = analysis.deliverables.map((d) =>
      d.id === id ? { ...d, completed: !d.completed } : d
    );
    void saveAnalysis({ ...analysis, deliverables: next });
  };

  const handleAddDeliverable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDelivTitle.trim()) return;
    const item: DeliverableItem = {
      id: `del_${Date.now()}`,
      title: newDelivTitle.trim(),
      description: 'Added in checklist.',
      kind: newDelivKind,
      completed: false,
    };
    void saveAnalysis({ ...analysis, deliverables: [...analysis.deliverables, item] });
    setNewDelivTitle('');
    showToast('success', 'Deliverable added.');
  };

  const handleSaveEditDeliverable = (id: string) => {
    if (!editTitle.trim()) return;
    const next = analysis.deliverables.map((d) =>
      d.id === id ? { ...d, title: editTitle.trim() } : d
    );
    setEditingDelivId(null);
    void saveAnalysis({ ...analysis, deliverables: next });
  };

  const handleDeleteDeliverable = (id: string) => {
    const next = analysis.deliverables.filter((d) => d.id !== id);
    void saveAnalysis({ ...analysis, deliverables: next });
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      const ok = await copyTextToClipboard(text);
      if (ok) showToast('success', `${label} copied.`);
      else showToast('error', 'Clipboard unavailable.');
    } catch {
      showToast('error', 'Copy failed.');
    }
  };

  const filteredUnclear = analysis.unclearRequirements.filter(
    (u) => priorityFilter === 'All' || u.priority === priorityFilter
  );
  const filteredMissing = analysis.missingInformation.filter(
    (m) => priorityFilter === 'All' || m.priority === priorityFilter
  );

  return (
    <div className="space-y-6">
      {/* Project Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#78685F] dark:text-[#B9ABA0]">
            <span>{project.projectType}</span>
            <span aria-hidden="true">·</span>
            <span>{new Date(project.updatedAt).toLocaleDateString()}</span>
          </div>
          <h1 className="mt-1 font-display text-3xl text-[#55443B] dark:text-[#F5F0E8]">
            {project.projectName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {projects.length > 1 && (
            <select
              aria-label="Switch project"
              value={project.id}
              onChange={(e) => setActiveProjectId(e.target.value)}
              className="rounded-lg border border-[#E4DDD3] bg-white px-3 py-2 text-xs text-[#55443B] dark:border-[#382F29] dark:bg-[#221D19] dark:text-[#F5F0E8]"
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
            <Edit3 className="h-3.5 w-3.5" />
            Edit Brief
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                exportBriefToPdf(project);
                showToast('success', 'PDF downloaded.');
              } catch {
                showToast('error', 'PDF export failed.');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DDD3] bg-white px-3 py-2 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:bg-[#221D19] dark:text-[#F5F0E8]"
          >
            <Download className="h-3.5 w-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={() =>
              void exportBriefToDocx(project)
                .then(() => showToast('success', 'DOCX downloaded.'))
                .catch(() => showToast('error', 'DOCX export failed.'))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DDD3] bg-white px-3 py-2 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:bg-[#221D19] dark:text-[#F5F0E8]"
          >
            <Download className="h-3.5 w-3.5" />
            DOCX
          </button>
        </div>
      </div>

      {/* Collapsible Original Request */}
      <div className="rounded-2xl border border-[#E4DDD3] bg-white dark:border-[#382F29] dark:bg-[#221D19]">
        <button
          type="button"
          onClick={() => setShowOriginalRequest((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]"
        >
          <span>Original Client Request</span>
          {showOriginalRequest ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {showOriginalRequest && (
          <div className="border-t border-[#E4DDD3] px-5 py-4 text-sm leading-relaxed text-[#3B2F29] whitespace-pre-wrap dark:border-[#382F29] dark:text-[#F5F0E8]/90">
            {project.originalRequest}
          </div>
        )}
      </div>

      {/* Clean Tab Bar */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#E4DDD3] dark:border-[#382F29]">
        {TABS.map((tab) => {
          const count =
            tab.id === 'confirmed'
              ? analysis.confirmedRequirements.length
              : tab.id === 'unclear'
                ? analysis.unclearRequirements.length
                : tab.id === 'missing'
                  ? analysis.missingInformation.length
                  : tab.id === 'deliverables'
                    ? analysis.deliverables.length
                    : tab.id === 'questions'
                      ? analysis.clarificationQuestions.length
                      : null;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 px-4 py-2.5 text-sm whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'border-[#B87555] font-medium text-[#55443B] dark:text-[#F5F0E8]'
                  : 'border-transparent text-[#78685F] hover:text-[#55443B] dark:text-[#B9ABA0] dark:hover:text-[#F5F0E8]'
              }`}
            >
              {tab.label}
              {count !== null && (
                <span className="ml-1.5 text-xs text-[#78685F] tabular-nums dark:text-[#B9ABA0]">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E4DDD3] bg-white p-6 dark:border-[#382F29] dark:bg-[#221D19]">
            <h2 className="font-display text-lg text-[#55443B] dark:text-[#F5F0E8]">Summary</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#78685F] dark:text-[#B9ABA0]">
              {analysis.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setActiveTab('confirmed')}
              className="rounded-2xl border border-[#E4DDD3] bg-white p-5 text-left hover:border-[#6B8068] transition-colors dark:border-[#382F29] dark:bg-[#221D19]"
            >
              <div className="text-xs font-medium text-[#5E7A61]">Confirmed</div>
              <div className="mt-1.5 font-display text-3xl text-[#55443B] tabular-nums dark:text-[#F5F0E8]">
                {analysis.confirmedRequirements.length}
              </div>
              <div className="mt-1 text-xs text-[#78685F] dark:text-[#B9ABA0]">Evidence-verified</div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('unclear')}
              className="rounded-2xl border border-[#E4DDD3] bg-white p-5 text-left hover:border-[#B88644] transition-colors dark:border-[#382F29] dark:bg-[#221D19]"
            >
              <div className="text-xs font-medium text-[#A67835]">Unclear</div>
              <div className="mt-1.5 font-display text-3xl text-[#55443B] tabular-nums dark:text-[#F5F0E8]">
                {analysis.unclearRequirements.length}
              </div>
              <div className="mt-1 text-xs text-[#78685F] dark:text-[#B9ABA0]">Ambiguous phrasing</div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('missing')}
              className="rounded-2xl border border-[#E4DDD3] bg-white p-5 text-left hover:border-[#B87555] transition-colors dark:border-[#382F29] dark:bg-[#221D19]"
            >
              <div className="text-xs font-medium text-[#B87555]">Missing</div>
              <div className="mt-1.5 font-display text-3xl text-[#55443B] tabular-nums dark:text-[#F5F0E8]">
                {analysis.missingInformation.length}
              </div>
              <div className="mt-1 text-xs text-[#78685F] dark:text-[#B9ABA0]">Needs client input</div>
            </button>
          </div>
        </div>
      )}

      {activeTab === 'confirmed' && (
        <div className="space-y-3">
          {analysis.confirmedRequirements.length === 0 ? (
            <div className="rounded-2xl border border-[#E4DDD3] bg-white p-8 text-sm text-[#78685F] dark:border-[#382F29] dark:bg-[#221D19] dark:text-[#B9ABA0]">
              No unambiguous requirements were stated directly in the request.
            </div>
          ) : (
            analysis.confirmedRequirements.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl border border-[#E4DDD3] bg-white p-5 dark:border-[#382F29] dark:bg-[#221D19]"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-[#5E7A61]">
                  <span>Confirmed</span>
                </div>
                <div className="mt-1 font-medium text-sm text-[#55443B] dark:text-[#F5F0E8]">
                  {req.title}
                </div>
                <p className="mt-1.5 text-xs text-[#78685F] dark:text-[#B9ABA0]">{req.explanation}</p>
                <div className="mt-3 rounded-lg bg-[#F5F0E8] px-3 py-2 text-xs text-[#55443B] dark:bg-[#191512] dark:text-[#E6D8C8]">
                  Evidence: &ldquo;{req.evidence}&rdquo;
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {(activeTab === 'unclear' || activeTab === 'missing') && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-white p-1 border border-[#E4DDD3] dark:bg-[#221D19] dark:border-[#382F29]">
              {(['All', 'High', 'Medium', 'Low'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriorityFilter(p)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    priorityFilter === p
                      ? 'bg-[#E6D8C8] text-[#55443B] dark:bg-[#2C2520] dark:text-[#F5F0E8]'
                      : 'text-[#78685F] dark:text-[#B9ABA0]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/gaps')}
              className="text-xs font-medium text-[#B87555] hover:underline"
            >
              Open full Gap Detection view
            </button>
          </div>

          {activeTab === 'unclear' &&
            (filteredUnclear.length === 0 ? (
              <div className="rounded-2xl border border-[#E4DDD3] bg-white p-8 text-sm text-[#78685F] dark:border-[#382F29] dark:bg-[#221D19] dark:text-[#B9ABA0]">
                No unclear requirements for this filter.
              </div>
            ) : (
              filteredUnclear.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl border border-[#E4DDD3] bg-white p-5 dark:border-[#382F29] dark:bg-[#221D19] ${
                    item.resolved ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium text-[#A67835]">Unclear</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#78685F] dark:text-[#B9ABA0]">{item.priority} priority</span>
                      {item.resolved && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#5E7A61] font-medium">Resolved</span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleUnclear(item.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E4DDD3] px-2.5 py-1 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8]"
                    >
                      {item.resolved ? <RotateCcw className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                      {item.resolved ? 'Reopen' : 'Resolve'}
                    </button>
                  </div>
                  <div className="mt-1.5 font-medium text-sm text-[#55443B] dark:text-[#F5F0E8]">
                    {item.requirement}
                  </div>
                  <div className="mt-2 rounded-lg bg-[#F5F0E8] px-3 py-1.5 text-xs text-[#55443B] dark:bg-[#191512] dark:text-[#E6D8C8]">
                    Phrase: &ldquo;{item.originalPhrase}&rdquo;
                  </div>
                  <p className="mt-2 text-xs text-[#78685F] dark:text-[#B9ABA0]">{item.reason}</p>
                  <p className="mt-1 text-xs text-[#55443B] dark:text-[#F5F0E8]">
                    Ask: {item.suggestedClarification}
                  </p>
                </div>
              ))
            ))}

          {activeTab === 'missing' &&
            (filteredMissing.length === 0 ? (
              <div className="rounded-2xl border border-[#E4DDD3] bg-white p-8 text-sm text-[#78685F] dark:border-[#382F29] dark:bg-[#221D19] dark:text-[#B9ABA0]">
                No missing details for this filter.
              </div>
            ) : (
              filteredMissing.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl border border-[#E4DDD3] bg-white p-5 dark:border-[#382F29] dark:bg-[#221D19] ${
                    item.resolved ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium text-[#B87555]">Missing · {item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#78685F] dark:text-[#B9ABA0]">{item.priority} priority</span>
                      {item.resolved && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#5E7A61] font-medium">Resolved</span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleMissing(item.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E4DDD3] px-2.5 py-1 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8]"
                    >
                      {item.resolved ? <RotateCcw className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                      {item.resolved ? 'Reopen' : 'Resolve'}
                    </button>
                  </div>
                  <div className="mt-1.5 font-medium text-sm text-[#55443B] dark:text-[#F5F0E8]">
                    {item.missingDetail}
                  </div>
                  <p className="mt-1.5 text-xs text-[#78685F] dark:text-[#B9ABA0]">{item.whyItMatters}</p>
                  <p className="mt-1 text-xs text-[#55443B] dark:text-[#F5F0E8]">
                    Ask: {item.suggestedQuestion}
                  </p>
                </div>
              ))
            ))}
        </div>
      )}

      {activeTab === 'deliverables' && (
        <div className="rounded-2xl border border-[#E4DDD3] bg-white p-6 dark:border-[#382F29] dark:bg-[#221D19]">
          <div className="divide-y divide-[#E4DDD3] dark:divide-[#382F29]">
            {analysis.deliverables.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 py-3">
                {editingDelivId === item.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="flex-1 rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/60 px-3 py-1.5 text-sm dark:border-[#382F29] dark:bg-[#191512]"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveEditDeliverable(item.id)}
                      className="rounded-md bg-[#B87555] px-3 py-1.5 text-xs font-medium text-white"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingDelivId(null)}
                      className="rounded-md border border-[#E4DDD3] px-3 py-1.5 text-xs dark:border-[#382F29]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <label className="flex flex-1 items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={() => handleToggleDeliverable(item.id)}
                        className="mt-1 h-4 w-4 rounded border-[#E4DDD3] accent-[#B87555]"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-sm font-medium ${item.completed ? 'line-through opacity-55' : ''}`}>
                            {item.title}
                          </span>
                          <span
                            className={`text-[11px] ${
                              item.kind === 'confirmed' ? 'text-[#5E7A61]' : 'text-[#B87555]'
                            }`}
                          >
                            {item.kind === 'confirmed' ? 'Confirmed' : 'Suggested · Confirm with client'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#78685F] dark:text-[#B9ABA0]">
                          {item.description}
                        </p>
                      </div>
                    </label>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDelivId(item.id);
                          setEditTitle(item.title);
                        }}
                        className="rounded-md p-1.5 text-[#78685F] hover:bg-[#F5F0E8] dark:text-[#B9ABA0] dark:hover:bg-[#2C2520]"
                        aria-label="Edit deliverable"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDeliverable(item.id)}
                        className="rounded-md p-1.5 text-[#B87555] hover:bg-[#F5F0E8] dark:hover:bg-[#2C2520]"
                        aria-label="Delete deliverable"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleAddDeliverable} className="mt-4 flex flex-wrap gap-2 border-t border-[#E4DDD3] pt-4 dark:border-[#382F29]">
            <input
              type="text"
              value={newDelivTitle}
              onChange={(e) => setNewDelivTitle(e.target.value)}
              placeholder="Add deliverable..."
              className="flex-1 min-w-[200px] rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/60 px-3 py-2 text-xs dark:border-[#382F29] dark:bg-[#191512]"
            />
            <select
              value={newDelivKind}
              onChange={(e) => setNewDelivKind(e.target.value as 'confirmed' | 'suggested')}
              className="rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/60 px-3 py-2 text-xs dark:border-[#382F29] dark:bg-[#191512]"
            >
              <option value="suggested">Suggested</option>
              <option value="confirmed">Confirmed</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-[#B87555] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#A16346]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
        </div>
      )}

      {activeTab === 'questions' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void handleCopy(formatQuestionsAsText(project), 'All questions')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DDD3] bg-white px-3.5 py-2 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:bg-[#221D19] dark:text-[#F5F0E8]"
            >
              <ClipboardCopy className="h-3.5 w-3.5" />
              Copy All Questions
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {groupedQuestions.map((group) => (
              <div
                key={group.category}
                className="rounded-2xl border border-[#E4DDD3] bg-white p-5 dark:border-[#382F29] dark:bg-[#221D19]"
              >
                <div className="text-xs font-medium text-[#B87555]">{group.category}</div>
                <ul className="mt-3 space-y-2.5">
                  {group.items.map((q) => (
                    <li
                      key={q.id}
                      className="flex items-start justify-between gap-2 rounded-xl bg-[#F5F0E8]/70 p-3 text-xs dark:bg-[#191512]"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-[11px] text-[#78685F] dark:text-[#B9ABA0]">
                          <span>{q.priority} priority</span>
                          {q.resolved && (
                            <span className="inline-flex items-center gap-1 text-[#5E7A61]">
                              <Check className="h-3 w-3" /> Resolved
                            </span>
                          )}
                        </div>
                        <p className="text-[#3B2F29] dark:text-[#F5F0E8]">{q.question}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopy(q.question, 'Question')}
                        className="rounded-md p-1.5 text-[#78685F] hover:text-[#55443B] shrink-0 dark:text-[#B9ABA0]"
                        aria-label="Copy question"
                      >
                        <ClipboardCopy className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
