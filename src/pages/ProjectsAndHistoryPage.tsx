import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Edit3,
  FilePlus2,
  FileText,
  FolderKanban,
  RotateCw,
  Search,
  Trash2,
} from 'lucide-react';
import { PROJECT_TYPES, type ProjectRecord, type ProjectType } from '../../shared/schemas';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useProjects } from '../context/ProjectsContext';
import { useToast } from '../context/ToastContext';
import type { AppRoute } from './LandingPage';

interface ProjectsAndHistoryPageProps {
  mode: 'projects' | 'history';
  onNavigate: (route: AppRoute) => void;
}

export function ProjectsAndHistoryPage({ mode, onNavigate }: ProjectsAndHistoryPageProps) {
  const { projects, loading, error, retrySync, setActiveProjectId, updateProject, deleteProject } =
    useProjects();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | ProjectType>('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ProjectRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (typeFilter !== 'All' && p.projectType !== typeFilter) return false;
        if (q) {
          const matchesName = p.projectName.toLowerCase().includes(q);
          const matchesReq = p.originalRequest.toLowerCase().includes(q);
          if (!matchesName && !matchesReq) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ta = new Date(mode === 'history' ? a.updatedAt : a.createdAt).getTime();
        const tb = new Date(mode === 'history' ? b.updatedAt : b.createdAt).getTime();
        return sortOrder === 'newest' ? tb - ta : ta - tb;
      });
  }, [projects, searchQuery, typeFilter, sortOrder, mode]);

  const handleRenameSubmit = async (id: string) => {
    const nextName = renameValue.trim();
    if (!nextName) return;
    try {
      await updateProject(id, { projectName: nextName });
      setRenamingId(null);
      showToast('success', 'Project renamed.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Rename failed.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProject(deleteTarget.id);
      showToast('success', 'Project deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-2xl border border-[#E4DDD3] bg-white dark:border-[#382F29] dark:bg-[#221D19]"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-[#E4DDD3] bg-white p-8 text-center dark:border-[#382F29] dark:bg-[#221D19]">
        <AlertCircle className="mx-auto h-7 w-7 text-[#B87555]" />
        <h2 className="mt-3 font-display text-lg">Unable to load projects</h2>
        <p className="mt-1 text-sm text-[#78685F] dark:text-[#B9ABA0]">{error}</p>
        <button
          type="button"
          onClick={retrySync}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#B87555] px-4 py-2 text-sm font-medium text-white"
        >
          <RotateCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#55443B] dark:text-[#F5F0E8]">
            {mode === 'history' ? 'Project History' : 'My Projects'}
          </h1>
          <p className="mt-1 text-sm text-[#78685F] dark:text-[#B9ABA0]">
            {mode === 'history'
              ? 'Chronological timeline of analysed briefs.'
              : 'Search, filter, and reopen your saved analyses.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('/analyze')}
          className="inline-flex items-center gap-2 rounded-lg bg-[#B87555] px-4 py-2 text-sm font-medium text-white hover:bg-[#A16346]"
        >
          <FilePlus2 className="h-4 w-4" />
          New Analysis
        </button>
      </div>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E4DDD3] bg-white p-3.5 sm:grid-cols-12 dark:border-[#382F29] dark:bg-[#221D19]">
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78685F]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects..."
            className="w-full rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/60 py-2 pl-9 pr-3 text-sm focus:border-[#B87555] focus:bg-white focus:outline-none dark:border-[#382F29] dark:bg-[#191512]"
          />
        </div>

        <select
          aria-label="Filter by project type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'All' | ProjectType)}
          className="sm:col-span-3 rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/60 px-3 py-2 text-sm dark:border-[#382F29] dark:bg-[#191512]"
        >
          <option value="All">All Types</option>
          {PROJECT_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort by date"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
          className="sm:col-span-3 rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/60 px-3 py-2 text-sm dark:border-[#382F29] dark:bg-[#191512]"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E4DDD3] bg-white p-12 text-center dark:border-[#382F29] dark:bg-[#221D19]">
          <FolderKanban className="mx-auto h-8 w-8 text-[#B87555]" />
          <h2 className="mt-3 font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">
            {projects.length === 0 ? 'No saved projects' : 'No matching projects'}
          </h2>
          <p className="mt-1 text-sm text-[#78685F] dark:text-[#B9ABA0]">
            {projects.length === 0
              ? 'Analyse a client request to save your first brief.'
              : 'Try a different search or filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProjects.map((project) => {
            const openGaps =
              project.analysis.unclearRequirements.filter((u) => !u.resolved).length +
              project.analysis.missingInformation.filter((m) => !m.resolved).length;

            return (
              <div
                key={project.id}
                className="rounded-2xl border border-[#E4DDD3] bg-white p-5 dark:border-[#382F29] dark:bg-[#221D19]"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    {renamingId === project.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          className="rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/60 px-3 py-1.5 text-sm dark:border-[#382F29] dark:bg-[#191512]"
                        />
                        <button
                          type="button"
                          onClick={() => void handleRenameSubmit(project.id)}
                          className="rounded-lg bg-[#B87555] px-3 py-1.5 text-xs font-medium text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="rounded-lg border border-[#E4DDD3] px-3 py-1.5 text-xs dark:border-[#382F29]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">
                          {project.projectName}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(project.id);
                            setRenameValue(project.projectName);
                          }}
                          className="rounded-md p-1 text-[#78685F] hover:bg-[#F5F0E8] dark:text-[#B9ABA0] dark:hover:bg-[#2C2520]"
                          aria-label="Rename project"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#78685F] tabular-nums dark:text-[#B9ABA0]">
                      <span>{project.projectType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(project.updatedAt).toLocaleDateString()}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.analysis.confirmedRequirements.length} confirmed</span>
                      <span aria-hidden="true">·</span>
                      <span>{openGaps} open gaps</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProjectId(project.id);
                        onNavigate('/results');
                      }}
                      className="rounded-lg border border-[#E4DDD3] px-3 py-1.5 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8]"
                    >
                      Results
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProjectId(project.id);
                        onNavigate('/brief');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#B87555] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#A16346]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Brief
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
                      className="rounded-lg border border-[#E4DDD3] p-1.5 text-[#A65343] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:hover:bg-[#2C2520]"
                      aria-label={`Delete ${project.projectName}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project?"
        description={`"${deleteTarget?.projectName}" will be permanently deleted.`}
        confirmLabel="Delete"
        destructive
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
