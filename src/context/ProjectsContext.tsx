import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AnalysisResult, AnalyzeRequestInput, ProjectRecord, ProjectType } from '../../shared/schemas';
import { ApiRequestError, apiRequest } from '../services/apiClient';
import { clearGuestProjects, loadGuestProjects } from '../services/guestStorage';
import { useAuth } from './AuthContext';

interface ProjectsContextValue {
  projects: ProjectRecord[];
  loading: boolean;
  error: string | null;
  activeProjectId: string | null;
  setActiveProjectId: (id: string | null) => void;
  activeProject: ProjectRecord | null;
  analyzing: boolean;
  runAnalysisAndSave: (input: AnalyzeRequestInput) => Promise<ProjectRecord>;
  updateProject: (
    projectId: string,
    updates: {
      projectName?: string;
      projectType?: ProjectType;
      status?: 'draft' | 'active' | 'archived';
      analysis?: AnalysisResult;
      userNotes?: string;
    }
  ) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  retrySync: () => void;
  guestDraftCount: number;
  importGuestDraftsToAccount: () => Promise<number>;
}

const ProjectsContext = createContext<ProjectsContextValue | undefined>(undefined);

export function ProjectsProvider({ children }: { children: React.ReactNode }) {
  const { user, authReady, refreshSession } = useAuth();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [syncVersion, setSyncVersion] = useState(0);
  const [guestDraftCount, setGuestDraftCount] = useState(() => loadGuestProjects().length);

  const loadProjects = useCallback(async () => {
    if (!user) {
      setProjects([]);
      setActiveProjectId(null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ projects: ProjectRecord[] }>('/api/projects');
      setProjects(data.projects);
      setGuestDraftCount(loadGuestProjects().length);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        await refreshSession();
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load projects.');
      }
    } finally {
      setLoading(false);
    }
  }, [user, refreshSession]);

  useEffect(() => {
    if (!authReady) return;
    void loadProjects();
  }, [authReady, loadProjects, syncVersion]);

  const retrySync = useCallback(() => {
    setSyncVersion((v) => v + 1);
  }, []);

  const runAnalysisAndSave = useCallback(
    async (input: AnalyzeRequestInput): Promise<ProjectRecord> => {
      if (!user) {
        throw new Error('Please sign in to analyse and save projects.');
      }
      if (analyzing) {
        throw new Error('An analysis is already in progress.');
      }

      setAnalyzing(true);
      try {
        const analyzeData = await apiRequest<{ success: boolean; analysis: AnalysisResult }>(
          '/api/analyze',
          {
            method: 'POST',
            body: input,
          }
        );

        const analysis = analyzeData.analysis;
        const resolvedName = input.projectName?.trim() || analysis.suggestedProjectName;
        const resolvedType = input.projectType || analysis.detectedProjectType;

        const savedData = await apiRequest<{ project: ProjectRecord }>('/api/projects', {
          method: 'POST',
          body: {
            projectName: resolvedName,
            projectType: resolvedType,
            originalRequest: input.clientRequest.trim(),
            additionalContext: input.additionalContext?.trim() || '',
            status: 'active',
            analysis,
            userNotes: '',
          },
        });

        setProjects((prev) => [savedData.project, ...prev]);
        setActiveProjectId(savedData.project.id);
        return savedData.project;
      } finally {
        setAnalyzing(false);
      }
    },
    [analyzing, user]
  );

  const updateProject = useCallback(
    async (
      projectId: string,
      updates: {
        projectName?: string;
        projectType?: ProjectType;
        status?: 'draft' | 'active' | 'archived';
        analysis?: AnalysisResult;
        userNotes?: string;
      }
    ) => {
      const data = await apiRequest<{ project: ProjectRecord }>(
        `/api/projects/${encodeURIComponent(projectId)}`,
        {
          method: 'PATCH',
          body: updates,
        }
      );

      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? data.project : p))
      );
    },
    []
  );

  const deleteProject = useCallback(
    async (projectId: string) => {
      await apiRequest<{ success: boolean }>(
        `/api/projects/${encodeURIComponent(projectId)}`,
        {
          method: 'DELETE',
        }
      );

      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      if (activeProjectId === projectId) {
        setActiveProjectId(null);
      }
    },
    [activeProjectId]
  );

  const importGuestDraftsToAccount = useCallback(async (): Promise<number> => {
    if (!user) return 0;
    const drafts = loadGuestProjects();
    if (!drafts.length) return 0;

    const payload = drafts.map((draft) => ({
      id: draft.id,
      projectName: draft.projectName,
      projectType: draft.projectType,
      originalRequest: draft.originalRequest,
      additionalContext: draft.additionalContext || '',
      status: draft.status || 'active',
      analysis: draft.analysis,
      userNotes: draft.userNotes || '',
    }));

    const data = await apiRequest<{ importedCount: number; projects: ProjectRecord[] }>(
      '/api/projects/import',
      {
        method: 'POST',
        body: { projects: payload },
      }
    );

    clearGuestProjects();
    setGuestDraftCount(0);
    await loadProjects();
    return data.importedCount;
  }, [user, loadProjects]);

  const activeProject = projects.find((p) => p.id === activeProjectId) || null;

  return (
    <ProjectsContext.Provider
      value={{
        projects,
        loading,
        error,
        activeProjectId,
        setActiveProjectId,
        activeProject,
        analyzing,
        runAnalysisAndSave,
        updateProject,
        deleteProject,
        retrySync,
        guestDraftCount,
        importGuestDraftsToAccount,
      }}
    >
      {children}
    </ProjectsContext.Provider>
  );
}

export function useProjects() {
  const ctx = useContext(ProjectsContext);
  if (!ctx) throw new Error('useProjects must be used inside ProjectsProvider');
  return ctx;
}
