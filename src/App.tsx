import React, { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProjectsProvider } from './context/ProjectsContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { WorkspaceLayout } from './layouts/WorkspaceLayout';
import { AnalysisResultsPage } from './pages/AnalysisResultsPage';
import { AuthPages } from './pages/AuthPages';
import { DashboardOverviewPage } from './pages/DashboardOverviewPage';
import { EditableBriefPage } from './pages/EditableBriefPage';
import { GapDetectionPage } from './pages/GapDetectionPage';
import { HelpAboutPage } from './pages/HelpAboutPage';
import { LandingPage, type AppRoute } from './pages/LandingPage';
import { NewAnalysisPage } from './pages/NewAnalysisPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProjectsAndHistoryPage } from './pages/ProjectsAndHistoryPage';
import { SettingsPage } from './pages/SettingsPage';

const KNOWN_ROUTES = new Set<string>([
  '/',
  '/signin',
  '/login',
  '/signup',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/dashboard',
  '/analyze',
  '/results',
  '/brief',
  '/projects',
  '/history',
  '/gaps',
  '/settings',
  '/profile',
  '/help',
]);

const PROTECTED_ROUTES = new Set<string>([
  '/dashboard',
  '/analyze',
  '/results',
  '/brief',
  '/projects',
  '/history',
  '/gaps',
  '/settings',
  '/profile',
  '/help',
]);

const GUEST_ONLY_AUTH_ROUTES = new Set<string>([
  '/signin',
  '/login',
  '/signup',
  '/register',
  '/forgot-password',
]);

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

function AppRouter() {
  const { user, authReady, settings } = useAuth();
  const [route, setRoute] = useState<string>(() => normalizePath(window.location.pathname));
  const [redirectNotice, setRedirectNotice] = useState<string | null>(null);
  const [intendedRoute, setIntendedRoute] = useState<AppRoute | null>(null);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    if (window.location.pathname !== next) {
      window.history.pushState({}, '', next);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!authReady) return;

    // Redirect unauthenticated users away from protected workspace routes
    if (!user && PROTECTED_ROUTES.has(route)) {
      setIntendedRoute(route as AppRoute);
      setRedirectNotice('Please sign in to access your BriefReady workspace.');
      setRoute('/signin');
      if (window.location.pathname !== '/signin') {
        window.history.replaceState({}, '', '/signin');
      }
      return;
    }

    // Prevent authenticated users from lingering on Login or Register pages
    if (user && GUEST_ONLY_AUTH_ROUTES.has(route)) {
      const defaultTarget: AppRoute =
        settings?.defaultDashboardView === 'projects'
          ? '/projects'
          : settings?.defaultDashboardView === 'analysis'
            ? '/analyze'
            : '/dashboard';
      const target = intendedRoute && PROTECTED_ROUTES.has(intendedRoute) ? intendedRoute : defaultTarget;
      setIntendedRoute(null);
      setRedirectNotice(null);
      setRoute(target);
      if (window.location.pathname !== target) {
        window.history.replaceState({}, '', target);
      }
    }
  }, [authReady, user, route, settings?.defaultDashboardView, intendedRoute]);

  if (!KNOWN_ROUTES.has(route)) {
    return <NotFoundPage onNavigate={navigate} />;
  }

  const typedRoute = route as AppRoute;

  if (typedRoute === '/') {
    return <LandingPage onNavigate={navigate} isSignedIn={Boolean(user)} />;
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F0E8] flex flex-col items-center justify-center gap-3 text-[#55443B] dark:bg-[#191512] dark:text-[#F5F0E8]">
        <Loader2 className="h-6 w-6 animate-spin text-[#B87555]" />
        <p className="text-xs text-[#78685F] dark:text-[#B9ABA0]">Checking your session...</p>
      </div>
    );
  }

  if (typedRoute === '/signin' || typedRoute === '/login') {
    if (user) return null;
    return <AuthPages mode="signin" onNavigate={navigate} redirectNotice={redirectNotice} />;
  }
  if (typedRoute === '/signup' || typedRoute === '/register') {
    if (user) return null;
    return <AuthPages mode="signup" onNavigate={navigate} />;
  }
  if (typedRoute === '/forgot-password') {
    if (user) return null;
    return <AuthPages mode="forgot-password" onNavigate={navigate} />;
  }
  if (typedRoute === '/reset-password') {
    return <AuthPages mode="reset-password" onNavigate={navigate} />;
  }

  if (!user) {
    return <AuthPages mode="signin" onNavigate={navigate} redirectNotice={redirectNotice} />;
  }

  return (
    <WorkspaceLayout currentRoute={typedRoute} onNavigate={navigate}>
      {typedRoute === '/dashboard' && <DashboardOverviewPage onNavigate={navigate} />}
      {typedRoute === '/analyze' && <NewAnalysisPage onNavigate={navigate} />}
      {typedRoute === '/results' && <AnalysisResultsPage onNavigate={navigate} />}
      {typedRoute === '/brief' && <EditableBriefPage onNavigate={navigate} />}
      {typedRoute === '/gaps' && <GapDetectionPage onNavigate={navigate} />}
      {typedRoute === '/projects' && (
        <ProjectsAndHistoryPage mode="projects" onNavigate={navigate} />
      )}
      {typedRoute === '/history' && (
        <ProjectsAndHistoryPage mode="history" onNavigate={navigate} />
      )}
      {typedRoute === '/settings' && <SettingsPage onNavigate={navigate} />}
      {typedRoute === '/profile' && <SettingsPage onNavigate={navigate} focusProfile />}
      {typedRoute === '/help' && <HelpAboutPage onNavigate={navigate} />}
    </WorkspaceLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <ProjectsProvider>
              <AppRouter />
            </ProjectsProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
