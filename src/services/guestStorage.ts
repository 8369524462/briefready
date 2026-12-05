import type { ProjectRecord } from '../../shared/schemas';

const STORAGE_KEY = 'briefready_guest_projects_v1';

export function loadGuestProjects(): ProjectRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGuestProjects(projects: ProjectRecord[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects.slice(0, 25)));
  } catch {
    // Ignore storage quota errors silently in localStorage helper
  }
}

export function upsertGuestProject(project: ProjectRecord): ProjectRecord[] {
  const existing = loadGuestProjects();
  const idx = existing.findIndex((p) => p.id === project.id);
  const next = idx >= 0
    ? existing.map((p) => (p.id === project.id ? project : p))
    : [project, ...existing];
  saveGuestProjects(next);
  return next;
}

export function removeGuestProject(projectId: string): ProjectRecord[] {
  const next = loadGuestProjects().filter((p) => p.id !== projectId);
  saveGuestProjects(next);
  return next;
}

export function clearGuestProjects(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
