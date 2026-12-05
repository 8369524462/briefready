import React, { useState } from 'react';
import {
  FileCheck2,
  FilePlus2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  UploadCloud,
  User,
  X,
} from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectsContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import type { AppRoute } from '../pages/LandingPage';

interface WorkspaceLayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  children: React.ReactNode;
}

const SIDEBAR_ITEMS: { route: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { route: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { route: '/analyze', label: 'New Analysis', icon: FilePlus2 },
  { route: '/projects', label: 'My Projects', icon: FolderKanban },
  { route: '/brief', label: 'Saved Briefs', icon: FileCheck2 },
  { route: '/settings', label: 'Settings', icon: Settings },
  { route: '/profile', label: 'Profile', icon: User },
];

export function WorkspaceLayout({ currentRoute, onNavigate, children }: WorkspaceLayoutProps) {
  const { user, logout } = useAuth();
  const { guestDraftCount, importGuestDraftsToAccount, activeProject } = useProjects();
  const { resolvedTheme, setTheme } = useTheme();
  const { showToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [importing, setImporting] = useState(false);

  const handleSignOut = async () => {
    try {
      await logout();
      showToast('success', 'Signed out.');
      onNavigate('/signin');
    } catch {
      showToast('error', 'Unable to sign out right now.');
    }
  };

  const handleImportDrafts = async () => {
    setImporting(true);
    try {
      const count = await importGuestDraftsToAccount();
      showToast('success', `Migrated ${count} saved browser draft${count === 1 ? '' : 's'} to your account.`);
    } catch {
      showToast('error', 'Failed to migrate local drafts.');
    } finally {
      setImporting(false);
    }
  };

  const displayName = user?.fullName || user?.email?.split('@')[0] || 'BriefReady User';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const currentLabel =
    currentRoute === '/results'
      ? 'Analysis Results'
      : currentRoute === '/gaps'
        ? 'Gap Detection'
        : currentRoute === '/history'
          ? 'Project History'
          : currentRoute === '/help'
            ? 'Help'
            : SIDEBAR_ITEMS.find((n) => n.route === currentRoute)?.label || 'Overview';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between border-r border-[#E4DDD3] bg-white dark:border-[#382F29] dark:bg-[#221D19]">
      <div>
        <div className="flex items-center justify-between px-5 py-5 border-b border-[#E4DDD3] dark:border-[#382F29]">
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              onNavigate('/');
            }}
            className="rounded-md focus-visible:outline-2 focus-visible:outline-[#B87555]"
          >
            <BrandMark />
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1 text-[#78685F] hover:bg-[#F5F0E8] dark:text-[#B9ABA0] dark:hover:bg-[#2C2520]"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-4 space-y-1 px-3" aria-label="Workspace Navigation">
          {SIDEBAR_ITEMS.map((item) => {
            const isActive =
              currentRoute === item.route ||
              (item.route === '/projects' &&
                (currentRoute === '/results' || currentRoute === '/gaps' || currentRoute === '/history'));
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  onNavigate(item.route);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#E6D8C8]/75 font-medium text-[#55443B] dark:bg-[#2C2520] dark:text-[#F5F0E8]'
                    : 'text-[#78685F] hover:bg-[#F5F0E8] hover:text-[#55443B] dark:text-[#B9ABA0] dark:hover:bg-[#191512] dark:hover:text-[#F5F0E8]'
                }`}
              >
                <item.icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#B87555]' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#E4DDD3] p-4 space-y-2.5 dark:border-[#382F29]">
        <div className="flex items-center gap-3 rounded-xl bg-[#F5F0E8] px-3 py-2.5 dark:bg-[#191512]">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E6D8C8] text-xs font-semibold text-[#55443B] dark:bg-[#2C2520] dark:text-[#F5F0E8]">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
              {displayName}
            </div>
            <div className="truncate text-[11px] text-[#78685F] dark:text-[#B9ABA0]">
              {user?.email}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#78685F] hover:bg-[#F5F0E8] hover:text-[#55443B] transition-colors dark:text-[#B9ABA0] dark:hover:bg-[#191512] dark:hover:text-[#F5F0E8]"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F0E8] text-[#3B2F29] dark:bg-[#191512] dark:text-[#F5F0E8] flex">
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#3B2F29]/45" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-60 max-w-[80vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0">
        {user && guestDraftCount > 0 && (
          <div className="border-b border-[#E4DDD3] bg-white px-4 py-2 text-xs dark:border-[#382F29] dark:bg-[#221D19]">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
              <span>
                {guestDraftCount} previously saved browser draft{guestDraftCount === 1 ? '' : 's'} found.
              </span>
              <button
                type="button"
                disabled={importing}
                onClick={handleImportDrafts}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#B87555] px-3 py-1 font-medium text-white hover:bg-[#A16346] disabled:opacity-50"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                {importing ? 'Importing...' : 'Import to Account'}
              </button>
            </div>
          </div>
        )}

        <header className="sticky top-0 z-30 border-b border-[#E4DDD3] bg-[#F5F0E8]/95 backdrop-blur-sm px-4 sm:px-8 py-3.5 dark:border-[#382F29] dark:bg-[#191512]/95">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-lg border border-[#E4DDD3] bg-white p-2 text-[#55443B] dark:border-[#382F29] dark:bg-[#221D19] dark:text-[#F5F0E8]"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="font-medium text-[#55443B] dark:text-[#F5F0E8] whitespace-nowrap">
                  {currentLabel}
                </span>
                {activeProject && (
                  <>
                    <span className="text-[#78685F] dark:text-[#B9ABA0]" aria-hidden="true">/</span>
                    <span className="truncate text-xs text-[#78685F] dark:text-[#B9ABA0] max-w-[180px] sm:max-w-xs">
                      {activeProject.projectName}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                className="rounded-lg border border-[#E4DDD3] bg-white p-2 text-[#78685F] hover:text-[#55443B] dark:border-[#382F29] dark:bg-[#221D19] dark:text-[#B9ABA0] dark:hover:text-[#F5F0E8]"
                aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
              >
                {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              {currentRoute !== '/analyze' && (
                <button
                  type="button"
                  onClick={() => onNavigate('/analyze')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#B87555] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#A16346] transition-colors whitespace-nowrap shrink-0"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  <span>New Analysis</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
