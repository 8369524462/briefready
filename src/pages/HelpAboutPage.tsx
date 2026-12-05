import React from 'react';
import type { AppRoute } from './LandingPage';

export function HelpAboutPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-[#55443B] dark:text-[#F5F0E8]">
          Help &amp; About
        </h1>
        <p className="mt-1 text-sm text-[#78685F] dark:text-[#B9ABA0]">
          BriefReady by Team VisionHackers turns incomplete client requests into clear project briefs.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E4DDD3] bg-white p-6 space-y-2.5 dark:border-[#382F29] dark:bg-[#221D19]">
        <h2 className="font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">
          How classification works
        </h2>
        <ul className="space-y-1.5 text-sm text-[#78685F] dark:text-[#B9ABA0]">
          <li>· Confirmed items always cite an exact quote from the client request.</li>
          <li>· Unclear items flag subjective or ambiguous phrasing.</li>
          <li>· Missing items list unstated timeline, budget, scope, or acceptance details.</li>
        </ul>
      </div>

      <div className="rounded-2xl border border-[#E4DDD3] bg-white p-6 space-y-3 dark:border-[#382F29] dark:bg-[#221D19]">
        <h2 className="font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">
          Private accounts &amp; saved briefs
        </h2>
        <p className="text-sm text-[#78685F] dark:text-[#B9ABA0]">
          Every project brief, deliverables checklist, and preference belongs strictly to your BriefReady account.
        </p>
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('/analyze')}
            className="rounded-lg bg-[#B87555] px-4 py-2 text-xs font-medium text-white hover:bg-[#A16346]"
          >
            New Analysis
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/projects')}
            className="rounded-lg border border-[#E4DDD3] px-4 py-2 text-xs font-medium text-[#55443B] dark:border-[#382F29] dark:text-[#F5F0E8]"
          >
            My Projects
          </button>
        </div>
      </div>
    </div>
  );
}
