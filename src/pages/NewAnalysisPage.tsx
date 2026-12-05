import React, { useEffect, useState } from 'react';
import { AlertCircle, Loader2, RotateCw } from 'lucide-react';
import { PROJECT_TYPES, type ProjectType } from '../../shared/schemas';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectsContext';
import { useToast } from '../context/ToastContext';
import type { AppRoute } from './LandingPage';

const QUICK_EXAMPLES: { label: string; name: string; type: ProjectType; text: string }[] = [
  {
    label: 'Vague Website',
    name: 'Studio Website',
    type: 'Website',
    text: 'Build a modern website for my business quickly with a homepage, about page, and a contact form.',
  },
  {
    label: 'E-commerce Store',
    name: 'RoastCraft Store',
    type: 'E-commerce',
    text: 'Create an online coffee store with product pages, shopping cart, Stripe checkout, and order confirmation emails.',
  },
  {
    label: 'Mobile App',
    name: 'TrackFit App',
    type: 'Mobile Application',
    text: 'Build an iOS and Android gym app where members can book classes, view schedules, and get push reminders.',
  },
];

export function NewAnalysisPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { settings } = useAuth();
  const { analyzing, runAnalysisAndSave } = useProjects();
  const { showToast } = useToast();

  const [projectName, setProjectName] = useState('');
  const [projectType, setProjectType] = useState<ProjectType | ''>(settings?.defaultProjectType || '');
  const [clientRequest, setClientRequest] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!projectType && settings?.defaultProjectType) {
      setProjectType(settings.defaultProjectType);
    }
  }, [settings?.defaultProjectType, projectType]);

  const executeAnalysis = async () => {
    setError(null);
    const trimmed = clientRequest.trim();
    if (trimmed.length < 12) {
      setError('Enter at least 12 characters describing the client request.');
      return;
    }

    try {
      await runAnalysisAndSave({
        projectName: projectName.trim(),
        projectType: projectType || undefined,
        clientRequest: trimmed,
        additionalContext: '',
        preferredLanguage: settings?.preferredLanguage || 'English',
      });
      showToast('success', 'Analysis complete.');
      onNavigate('/results');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete analysis.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!analyzing) {
      void executeAnalysis();
    }
  };

  const resetFields = () => {
    setProjectName('');
    setProjectType(settings?.defaultProjectType || '');
    setClientRequest('');
    setError(null);
    setConfirmClear(false);
  };

  const handleClear = () => {
    if (clientRequest.trim().length > 40) {
      setConfirmClear(true);
      return;
    }
    resetFields();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-[#55443B] dark:text-[#F5F0E8]">
          Analyse your project
        </h1>
        <p className="mt-1 text-sm text-[#78685F] dark:text-[#B9ABA0]">
          Paste a client request to identify requirements and missing details.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E4DDD3] bg-white p-6 sm:p-8 space-y-5 dark:border-[#382F29] dark:bg-[#221D19]"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="project-name" className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
              Project Name
            </label>
            <input
              id="project-name"
              type="text"
              maxLength={200}
              disabled={analyzing}
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Optional working title"
              className="mt-1.5 w-full rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/60 px-3.5 py-2.5 text-sm text-[#3B2F29] focus:border-[#B87555] focus:bg-white focus:outline-none disabled:opacity-60 dark:border-[#382F29] dark:bg-[#191512] dark:text-[#F5F0E8]"
            />
          </div>

          <div>
            <label htmlFor="project-type" className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
              Project Type
            </label>
            <select
              id="project-type"
              disabled={analyzing}
              value={projectType}
              onChange={(e) => setProjectType(e.target.value as ProjectType | '')}
              className="mt-1.5 w-full rounded-lg border border-[#E4DDD3] bg-[#F5F0E8]/60 px-3.5 py-2.5 text-sm text-[#3B2F29] focus:border-[#B87555] focus:bg-white focus:outline-none disabled:opacity-60 dark:border-[#382F29] dark:bg-[#191512] dark:text-[#F5F0E8]"
            >
              <option value="">Auto-detect</option>
              {PROJECT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="client-request" className="block text-xs font-medium text-[#55443B] dark:text-[#F5F0E8]">
              Client Request
            </label>
            <span className="text-xs text-[#78685F] tabular-nums dark:text-[#B9ABA0]">
              {clientRequest.length.toLocaleString()} / 20,000
            </span>
          </div>
          <textarea
            id="client-request"
            required
            rows={9}
            maxLength={20000}
            disabled={analyzing}
            value={clientRequest}
            onChange={(e) => {
              setClientRequest(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Paste your client's project request here. For example: Build a modern website for my business with login functionality and product pages."
            className="mt-1.5 w-full rounded-xl border border-[#E4DDD3] bg-[#F5F0E8]/55 p-4 text-sm leading-relaxed text-[#3B2F29] focus:border-[#B87555] focus:bg-white focus:outline-none disabled:opacity-60 dark:border-[#382F29] dark:bg-[#191512] dark:text-[#F5F0E8]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#78685F] dark:text-[#B9ABA0]">
          <span>Examples:</span>
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              disabled={analyzing}
              onClick={() => {
                setProjectName(ex.name);
                setProjectType(ex.type);
                setClientRequest(ex.text);
                setError(null);
              }}
              className="rounded-md border border-[#E4DDD3] px-2.5 py-1 hover:border-[#B87555] hover:text-[#55443B] disabled:opacity-50 dark:border-[#382F29] dark:hover:text-[#F5F0E8]"
            >
              {ex.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B87555]/40 bg-[#B87555]/10 px-4 py-3 text-xs text-[#55443B] dark:text-[#F5F0E8]">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#B87555]" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              disabled={analyzing}
              onClick={() => void executeAnalysis()}
              className="inline-flex items-center gap-1 rounded-md bg-[#B87555] px-3 py-1 font-medium text-white"
            >
              <RotateCw className="h-3 w-3" />
              Retry
            </button>
          </div>
        )}

        {analyzing && (
          <div className="flex items-center gap-3 rounded-xl bg-[#E6D8C8]/45 px-4 py-3 text-xs text-[#55443B] dark:bg-[#2C2520] dark:text-[#F5F0E8]">
            <Loader2 className="h-4 w-4 animate-spin text-[#B87555]" />
            <span>Extracting requirements and checking for gaps...</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-[#E4DDD3] pt-5 dark:border-[#382F29]">
          <button
            type="button"
            disabled={analyzing || (!clientRequest && !projectName)}
            onClick={handleClear}
            className="rounded-lg border border-[#E4DDD3] px-4 py-2 text-sm font-medium text-[#78685F] hover:bg-[#F5F0E8] hover:text-[#55443B] disabled:opacity-40 dark:border-[#382F29] dark:text-[#B9ABA0] dark:hover:bg-[#2C2520]"
          >
            Clear
          </button>

          <button
            type="submit"
            disabled={analyzing}
            className="inline-flex items-center gap-2 rounded-lg bg-[#B87555] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A16346] transition-colors disabled:opacity-60"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analysing...
              </>
            ) : (
              'Analyse Requirements'
            )}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmClear}
        title="Clear input?"
        description="This will clear the client request currently entered."
        confirmLabel="Clear"
        destructive
        onConfirm={resetFields}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
