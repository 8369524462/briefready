import React, { useEffect, useState } from 'react';
import { ClipboardCopy, Download, Edit3, Eye, FileText, Plus, Save, Trash2 } from 'lucide-react';
import type { ProjectRecord, StructuredBrief } from '../../shared/schemas';
import { useProjects } from '../context/ProjectsContext';
import { useToast } from '../context/ToastContext';
import {
  copyTextToClipboard,
  exportBriefToDocx,
  exportBriefToPdf,
  formatBriefAsText,
  formatChecklistAsText,
} from '../services/exportService';
import type { AppRoute } from './LandingPage';

type BriefArrayField =
  | 'confirmedRequirements'
  | 'unclearRequirements'
  | 'missingInformation'
  | 'deliverables'
  | 'projectConstraints'
  | 'acceptanceCriteria'
  | 'clarificationQuestions';

const DOCUMENT_SECTIONS: { field: BriefArrayField; title: string; placeholder: string }[] = [
  { field: 'confirmedRequirements', title: 'Requirements (Confirmed)', placeholder: 'Add confirmed requirement...' },
  { field: 'unclearRequirements', title: 'Requirements (Unclear)', placeholder: 'Add unclear requirement...' },
  { field: 'missingInformation', title: 'Missing Information', placeholder: 'Add missing detail...' },
  { field: 'deliverables', title: 'Deliverables', placeholder: 'Add deliverable...' },
  { field: 'projectConstraints', title: 'Constraints', placeholder: 'Add constraint or "To be confirmed."...' },
  { field: 'acceptanceCriteria', title: 'Acceptance Criteria', placeholder: 'Add criterion or "To be confirmed."...' },
  { field: 'clarificationQuestions', title: 'Client Questions', placeholder: 'Add client question...' },
];

export function EditableBriefPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { projects, activeProject, setActiveProjectId, updateProject } = useProjects();
  const { showToast } = useToast();

  const project: ProjectRecord | null = activeProject || projects[0] || null;
  const [isEditing, setIsEditing] = useState(true);
  const [draftBrief, setDraftBrief] = useState<StructuredBrief | null>(null);
  const [draftNotes, setDraftNotes] = useState('');
  const [newInputs, setNewInputs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (project) {
      setDraftBrief(structuredClone(project.analysis.brief));
      setDraftNotes(project.userNotes || '');
    } else {
      setDraftBrief(null);
      setDraftNotes('');
    }
  }, [project]);

  if (!project || !draftBrief) {
    return (
      <div className="rounded-2xl border border-dashed border-[#E4DDD3] bg-white p-12 text-center dark:border-[#382F29] dark:bg-[#221D19]">
        <FileText className="mx-auto h-8 w-8 text-[#B87555]" />
        <h1 className="mt-3 font-display text-2xl text-[#55443B] dark:text-[#F5F0E8]">
          No saved briefs yet
        </h1>
        <p className="mt-1 text-sm text-[#78685F] dark:text-[#B9ABA0]">
          Analyse a project request to generate an editable brief.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/analyze')}
          className="mt-6 rounded-lg bg-[#B87555] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A16346]"
        >
          New Analysis
        </button>
      </div>
    );
  }

  const latestSnapshot: ProjectRecord = {
    ...project,
    projectName: draftBrief.projectName.trim() || project.projectName,
    userNotes: draftNotes,
    analysis: {
      ...project.analysis,
      brief: draftBrief,
    },
  };

  const handleSave = async () => {
    if (!draftBrief.projectName.trim()) {
      showToast('error', 'Project name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateProject(project.id, {
        projectName: draftBrief.projectName.trim(),
        userNotes: draftNotes,
        analysis: { ...project.analysis, brief: draftBrief },
      });
      showToast('success', 'Brief saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateItem = (field: BriefArrayField, idx: number, value: string) => {
    setDraftBrief((prev) => {
      if (!prev) return prev;
      const next = [...prev[field]];
      next[idx] = value;
      return { ...prev, [field]: next };
    });
  };

  const handleDeleteItem = (field: BriefArrayField, idx: number) => {
    setDraftBrief((prev) =>
      prev ? { ...prev, [field]: prev[field].filter((_, i) => i !== idx) } : prev
    );
  };

  const handleAddItem = (field: BriefArrayField) => {
    const val = (newInputs[field] || '').trim();
    if (!val) return;
    setDraftBrief((prev) => (prev ? { ...prev, [field]: [...prev[field], val] } : prev));
    setNewInputs((prev) => ({ ...prev, [field]: '' }));
  };

  const handleCopyBrief = async () => {
    try {
      const ok = await copyTextToClipboard(formatBriefAsText(latestSnapshot));
      if (ok) showToast('success', 'Brief copied.');
      else showToast('error', 'Clipboard unavailable.');
    } catch {
      showToast('error', 'Copy failed.');
    }
  };

  const handleCopyChecklist = async () => {
    try {
      const ok = await copyTextToClipboard(formatChecklistAsText(latestSnapshot));
      if (ok) showToast('success', 'Checklist copied.');
      else showToast('error', 'Clipboard unavailable.');
    } catch {
      showToast('error', 'Copy failed.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Simple Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4DDD3] bg-white px-5 py-3.5 dark:border-[#382F29] dark:bg-[#221D19]">
        <div className="flex items-center gap-3">
          {projects.length > 1 && (
            <select
              aria-label="Select brief"
              value={project.id}
              onChange={(e) => setActiveProjectId(e.target.value)}
              className="rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/60 px-3 py-1.5 text-xs text-[#55443B] dark:border-[#382F29] dark:bg-[#191512] dark:text-[#F5F0E8]"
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
            onClick={() => setIsEditing((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DDD3] px-3 py-1.5 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8]"
          >
            {isEditing ? <Eye className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
            {isEditing ? 'Preview' : 'Edit'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B87555] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#A16346] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => void handleCopyBrief()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DDD3] px-3 py-1.5 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8]"
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
            Copy
          </button>
          <button
            type="button"
            onClick={() => void handleCopyChecklist()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DDD3] px-3 py-1.5 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8]"
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
            Checklist
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                exportBriefToPdf(latestSnapshot);
                showToast('success', 'PDF downloaded.');
              } catch {
                showToast('error', 'PDF export failed.');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DDD3] px-3 py-1.5 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8]"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() =>
              void exportBriefToDocx(latestSnapshot)
                .then(() => showToast('success', 'DOCX downloaded.'))
                .catch(() => showToast('error', 'DOCX export failed.'))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DDD3] px-3 py-1.5 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8]"
          >
            <Download className="h-3.5 w-3.5" />
            Export DOCX
          </button>
        </div>
      </div>

      {/* Document Paper */}
      <article className="rounded-2xl border border-[#E4DDD3] bg-white p-8 sm:p-10 space-y-8 dark:border-[#382F29] dark:bg-[#221D19]">
        <div>
          {isEditing ? (
            <input
              type="text"
              value={draftBrief.projectName}
              onChange={(e) => setDraftBrief({ ...draftBrief, projectName: e.target.value })}
              className="w-full border-b border-[#E4DDD3] bg-transparent pb-2 font-display text-3xl text-[#55443B] focus:border-[#B87555] focus:outline-none dark:border-[#382F29] dark:text-[#F5F0E8]"
            />
          ) : (
            <h1 className="font-display text-3xl text-[#55443B] dark:text-[#F5F0E8]">
              {draftBrief.projectName}
            </h1>
          )}
          <div className="mt-2 text-xs text-[#78685F] dark:text-[#B9ABA0]">
            {project.projectType} · Updated {new Date(project.updatedAt).toLocaleDateString()}
          </div>
        </div>

        {/* Project Overview */}
        <section className="border-t border-[#E4DDD3] pt-6 dark:border-[#382F29]">
          <h2 className="font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">
            Project Overview
          </h2>
          {isEditing ? (
            <textarea
              rows={3}
              value={draftBrief.projectOverview}
              onChange={(e) => setDraftBrief({ ...draftBrief, projectOverview: e.target.value })}
              className="mt-2.5 w-full rounded-xl border border-[#E4DDD3] bg-[#F5F0E8]/55 p-3.5 text-sm leading-relaxed text-[#3B2F29] focus:border-[#B87555] focus:bg-white focus:outline-none dark:border-[#382F29] dark:bg-[#191512] dark:text-[#F5F0E8]"
            />
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-[#3B2F29] dark:text-[#F5F0E8]/90">
              {draftBrief.projectOverview || 'To be confirmed.'}
            </p>
          )}
        </section>

        {/* Requirements, Missing, Deliverables, Constraints, Acceptance, Questions */}
        {DOCUMENT_SECTIONS.map((sec) => {
          const items = draftBrief[sec.field];
          return (
            <section key={sec.field} className="border-t border-[#E4DDD3] pt-6 dark:border-[#382F29]">
              <h2 className="font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">
                {sec.title}
              </h2>

              {isEditing ? (
                <div className="mt-3 space-y-2">
                  {items.map((item, idx) => (
                    <div key={`${sec.field}_${idx}`} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => handleUpdateItem(sec.field, idx, e.target.value)}
                        className="flex-1 rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/55 px-3 py-2 text-sm text-[#3B2F29] focus:border-[#B87555] focus:bg-white focus:outline-none dark:border-[#382F29] dark:bg-[#191512] dark:text-[#F5F0E8]"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(sec.field, idx)}
                        className="rounded-lg p-2 text-[#B87555] hover:bg-[#F5F0E8] dark:hover:bg-[#2C2520]"
                        aria-label="Delete item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={newInputs[sec.field] || ''}
                      onChange={(e) =>
                        setNewInputs((prev) => ({ ...prev, [sec.field]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddItem(sec.field);
                        }
                      }}
                      placeholder={sec.placeholder}
                      className="flex-1 rounded-lg border border-dashed border-[#E4DDD3] bg-transparent px-3 py-2 text-xs text-[#3B2F29] focus:border-[#B87555] focus:outline-none dark:border-[#382F29] dark:text-[#F5F0E8]"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddItem(sec.field)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E4DDD3] px-3 py-2 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>
              ) : items.length === 0 ? (
                <p className="mt-2 text-sm italic text-[#78685F] dark:text-[#B9ABA0]">
                  To be confirmed.
                </p>
              ) : (
                <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[#3B2F29] dark:text-[#F5F0E8]/90">
                  {items.map((item, idx) => (
                    <li key={`${sec.field}_v_${idx}`}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}

        {/* Notes */}
        <section className="border-t border-[#E4DDD3] pt-6 dark:border-[#382F29]">
          <h2 className="font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">Notes</h2>
          {isEditing ? (
            <textarea
              rows={3}
              value={draftNotes}
              onChange={(e) => setDraftNotes(e.target.value)}
              placeholder="Internal notes..."
              className="mt-2.5 w-full rounded-xl border border-[#E4DDD3] bg-[#F5F0E8]/55 p-3.5 text-sm leading-relaxed text-[#3B2F29] focus:border-[#B87555] focus:bg-white focus:outline-none dark:border-[#382F29] dark:bg-[#191512] dark:text-[#F5F0E8]"
            />
          ) : (
            <p className="mt-2 whitespace-pre-wrap text-sm text-[#78685F] dark:text-[#B9ABA0]">
              {draftNotes.trim() || 'To be confirmed.'}
            </p>
          )}
        </section>
      </article>
    </div>
  );
}
