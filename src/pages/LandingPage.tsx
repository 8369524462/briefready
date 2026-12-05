import React, { useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { ResilientImage } from '../components/ui/ResilientImage';

export type AppRoute =
  | '/'
  | '/signin'
  | '/login'
  | '/signup'
  | '/register'
  | '/forgot-password'
  | '/reset-password'
  | '/dashboard'
  | '/analyze'
  | '/results'
  | '/brief'
  | '/projects'
  | '/history'
  | '/gaps'
  | '/settings'
  | '/profile'
  | '/help';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
  isSignedIn: boolean;
}

export function LandingPage({ onNavigate, isSignedIn }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F5F0E8] text-[#3B2F29] dark:bg-[#191512] dark:text-[#F5F0E8]">
      {/* Minimal 3-Zone Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E4DDD3] bg-[#F5F0E8]/95 backdrop-blur-sm dark:border-[#382F29] dark:bg-[#191512]/95">
        <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="rounded-md focus-visible:outline-2 focus-visible:outline-[#B87555]"
          >
            <BrandMark />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#78685F] dark:text-[#B9ABA0]">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="hover:text-[#55443B] dark:hover:text-[#F5F0E8] transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-[#55443B] dark:hover:text-[#F5F0E8] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-[#55443B] dark:hover:text-[#F5F0E8] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => onNavigate(isSignedIn ? '/dashboard' : '/signin')}
              className="hover:text-[#55443B] dark:hover:text-[#F5F0E8] transition-colors whitespace-nowrap shrink-0"
            >
              {isSignedIn ? 'Dashboard' : 'Sign In'}
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(isSignedIn ? '/analyze' : '/signup')}
              className="hidden sm:inline-flex items-center rounded-lg bg-[#B87555] px-4 py-2 text-sm font-medium text-white hover:bg-[#A16346] transition-colors whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden rounded-lg border border-[#E4DDD3] p-2 text-[#55443B] dark:border-[#382F29] dark:text-[#F5F0E8]"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E4DDD3] bg-white px-6 py-4 md:hidden dark:border-[#382F29] dark:bg-[#221D19]">
            <div className="flex flex-col gap-3 text-sm">
              <button type="button" onClick={() => scrollToSection('features')} className="text-left py-1.5">
                Features
              </button>
              <button type="button" onClick={() => scrollToSection('how-it-works')} className="text-left py-1.5">
                How It Works
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate(isSignedIn ? '/dashboard' : '/signin');
                }}
                className="text-left py-1.5"
              >
                {isSignedIn ? 'Dashboard' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate(isSignedIn ? '/analyze' : '/signup');
                }}
                className="mt-1 rounded-lg bg-[#B87555] px-4 py-2.5 text-center font-medium text-white"
              >
                {isSignedIn ? 'Start Analysing' : 'Get Started'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-[1160px] px-6 py-16 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-medium tracking-[0.14em] text-[#78685F] dark:text-[#B9ABA0]">
              AI-POWERED PROJECT CLARITY
            </p>
            <h1
              className="mt-4 font-display text-[#55443B] dark:text-[#F5F0E8]"
              style={{ fontSize: 'clamp(2.4rem, 4.2vw, 3.5rem)', lineHeight: 1.08, textWrap: 'balance' }}
            >
              Clarity before you create.
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-[#78685F] dark:text-[#B9ABA0]">
              Turn unclear client requests into structured project briefs with AI.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate(isSignedIn ? '/analyze' : '/signup')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#B87555] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A16346] transition-colors whitespace-nowrap shrink-0"
              >
                Start Analysing
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="inline-flex items-center rounded-lg border border-[#E4DDD3] bg-white px-5 py-2.5 text-sm font-medium text-[#55443B] hover:bg-[#E6D8C8]/40 transition-colors dark:border-[#382F29] dark:bg-[#221D19] dark:text-[#F5F0E8] dark:hover:bg-[#2C2520] whitespace-nowrap shrink-0"
              >
                How It Works
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#E4DDD3] bg-white shadow-sm dark:border-[#382F29] dark:bg-[#221D19]">
              <ResilientImage
                src="/src/assets/images/hero_clarity_workspace_1796451269241.jpg"
                alt="Architect reviewing structured project requirements at a daylight desk"
                className="h-72 sm:h-96 w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 1. The Problem */}
      <section className="border-t border-[#E4DDD3] bg-white py-16 dark:border-[#382F29] dark:bg-[#221D19]">
        <div className="mx-auto max-w-[1160px] px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-wider text-[#B87555]">THE PROBLEM</p>
              <h2 className="mt-2 font-display text-3xl text-[#55443B] dark:text-[#F5F0E8]">
                Vague briefs lead to expensive rework.
              </h2>
            </div>
            <div className="lg:col-span-7">
              <ul className="space-y-3.5 text-sm text-[#3B2F29] dark:text-[#F5F0E8]/90">
                <li className="rounded-xl border border-[#E4DDD3] bg-[#F5F0E8]/60 px-5 py-3.5 dark:border-[#382F29] dark:bg-[#191512]">
                  Client messages often omit scope, timeline, content ownership, and budget.
                </li>
                <li className="rounded-xl border border-[#E4DDD3] bg-[#F5F0E8]/60 px-5 py-3.5 dark:border-[#382F29] dark:bg-[#191512]">
                  Silent assumptions turn into missed expectations after development starts.
                </li>
                <li className="rounded-xl border border-[#E4DDD3] bg-[#F5F0E8]/60 px-5 py-3.5 dark:border-[#382F29] dark:bg-[#191512]">
                  Teams spend hours extracting facts manually before writing a clean brief.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 2. How It Works */}
      <section id="how-it-works" className="border-t border-[#E4DDD3] py-16 dark:border-[#382F29]">
        <div className="mx-auto max-w-[1160px] px-6">
          <p className="text-xs font-medium tracking-wider text-[#B87555]">HOW IT WORKS</p>
          <h2 className="mt-2 font-display text-3xl text-[#55443B] dark:text-[#F5F0E8]">
            Four steps to a clear brief.
          </h2>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { num: '01.', title: 'Paste Request', points: ['Add client message and context', 'Keep original wording intact'] },
              { num: '02.', title: 'Classify Facts', points: ['Extract confirmed requirements', 'Link exact supporting quotes'] },
              { num: '03.', title: 'Surface Gaps', points: ['Flag unclear phrases and missing scope', 'Rank risks High, Medium, or Low'] },
              { num: '04.', title: 'Edit & Export', points: ['Refine brief and deliverables', 'Export PDF, DOCX, or copy text'] },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-[#E4DDD3] bg-white p-6 dark:border-[#382F29] dark:bg-[#221D19]"
              >
                <div className="text-xs font-semibold text-[#B87555] tabular-nums">{step.num}</div>
                <h3 className="mt-2 font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">
                  {step.title}
                </h3>
                <ul className="mt-3 space-y-1.5 text-xs text-[#78685F] dark:text-[#B9ABA0]">
                  {step.points.map((pt) => (
                    <li key={pt}>· {pt}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Key Features */}
      <section id="features" className="border-t border-[#E4DDD3] bg-white py-16 dark:border-[#382F29] dark:bg-[#221D19]">
        <div className="mx-auto max-w-[1160px] px-6">
          <p className="text-xs font-medium tracking-wider text-[#B87555]">KEY FEATURES</p>
          <h2 className="mt-2 font-display text-3xl text-[#55443B] dark:text-[#F5F0E8]">
            Everything needed before kick-off.
          </h2>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: 'Evidence-Linked Extraction',
                desc: 'Every confirmed item cites the exact client phrase with zero invented facts.',
              },
              {
                title: 'Confirmed, Unclear & Missing',
                desc: 'Separates verified scope from ambiguity and unstated requirements.',
              },
              {
                title: 'Priority Gap Detection',
                desc: 'Ranks open questions by project impact and tracks resolution.',
              },
              {
                title: 'Deliverables Checklist',
                desc: 'Distinguishes confirmed deliverables from items awaiting client approval.',
              },
              {
                title: 'Document Brief Editor',
                desc: 'Edit overview, constraints, acceptance criteria, and team notes inline.',
              },
              {
                title: 'PDF & DOCX Export',
                desc: 'Download client-ready Word and PDF briefs reflecting your latest edits.',
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="rounded-2xl border border-[#E4DDD3] bg-[#F5F0E8]/55 p-6 dark:border-[#382F29] dark:bg-[#191512]"
              >
                <h3 className="font-display text-lg text-[#55443B] dark:text-[#F5F0E8]">
                  {feat.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#78685F] dark:text-[#B9ABA0]">
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Final Call to Action */}
      <section className="border-t border-[#E4DDD3] py-16 dark:border-[#382F29]">
        <div className="mx-auto max-w-[1160px] px-6">
          <div className="rounded-2xl bg-[#E6D8C8]/65 px-8 py-12 text-center dark:bg-[#2C2520]">
            <h2 className="font-display text-3xl text-[#55443B] dark:text-[#F5F0E8]">
              Start your next project with clarity.
            </h2>
            <p className="mx-auto mt-2.5 max-w-md text-sm text-[#78685F] dark:text-[#B9ABA0]">
              Analyse a request right away or sign in to save and export your briefs.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(isSignedIn ? '/analyze' : '/signup')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#B87555] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A16346] transition-colors"
              >
                Start Analysing
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(isSignedIn ? '/dashboard' : '/signup')}
                className="rounded-lg border border-[#E4DDD3] bg-white px-5 py-2.5 text-sm font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:bg-[#221D19] dark:text-[#F5F0E8]"
              >
                {isSignedIn ? 'Open Dashboard' : 'Create Account'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Footer */}
      <footer className="border-t border-[#E4DDD3] bg-white py-8 dark:border-[#382F29] dark:bg-[#221D19]">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span className="text-xs text-[#78685F] dark:text-[#B9ABA0]">
              · Built by Team VisionHackers
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#78685F] dark:text-[#B9ABA0]">
            <button type="button" onClick={() => scrollToSection('features')} className="hover:text-[#55443B] dark:hover:text-[#F5F0E8]">
              Features
            </button>
            <button type="button" onClick={() => scrollToSection('how-it-works')} className="hover:text-[#55443B] dark:hover:text-[#F5F0E8]">
              How It Works
            </button>
            <button type="button" onClick={() => onNavigate('/help')} className="hover:text-[#55443B] dark:hover:text-[#F5F0E8]">
              Help
            </button>
            <button type="button" onClick={() => onNavigate('/signin')} className="hover:text-[#55443B] dark:hover:text-[#F5F0E8]">
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
