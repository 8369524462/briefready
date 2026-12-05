import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'Something went wrong while loading this view.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error && String(parsed.error).toLowerCase().includes('permission')) {
        friendly = 'Permission denied while accessing workspace data. Verify your account and retry.';
      }
    } catch {
      // Keep default friendly message
    }
    return { hasError: true, message: friendly };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F5F0E8] p-6 dark:bg-[#191512]">
          <div className="w-full max-w-md rounded-2xl border border-[#E4DDD3] bg-white p-8 text-center dark:border-[#382F29] dark:bg-[#221D19]">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#B87555]/15 text-[#B87555]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-2xl text-[#55443B] dark:text-[#F5F0E8]">
              Workspace Interrupted
            </h2>
            <p className="mt-2 text-sm text-[#78685F] dark:text-[#B9ABA0]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#B87555] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A16346]"
            >
              <RotateCcw className="h-4 w-4" />
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
