import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import type { AppRoute } from './LandingPage';

export function NotFoundPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  return (
    <div className="min-h-screen bg-[#F5F0E8] flex flex-col items-center justify-center px-6 py-12 text-center dark:bg-[#191512]">
      <BrandMark />
      <div className="mt-8 w-full max-w-md rounded-2xl border border-[#E4DDD3] bg-white p-10 dark:border-[#382F29] dark:bg-[#221D19]">
        <div className="text-xs font-medium text-[#B87555] tabular-nums">404</div>
        <h1 className="mt-2 font-display text-2xl text-[#55443B] dark:text-[#F5F0E8]">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-[#78685F] dark:text-[#B9ABA0]">
          The page you requested does not exist.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#B87555] px-4 py-2 text-sm font-medium text-white hover:bg-[#A16346]"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/analyze')}
            className="rounded-lg border border-[#E4DDD3] px-4 py-2 text-sm font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8]"
          >
            New Analysis
          </button>
        </div>
      </div>
    </div>
  );
}
