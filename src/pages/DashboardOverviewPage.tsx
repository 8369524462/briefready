import React, { useMemo } from 'react';
import { AlertCircle, ArrowRight, FilePlus2, RotateCw } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useProjects } from '../context/ProjectsContext';
import { useTheme } from '../context/ThemeContext';
import type { AppRoute } from './LandingPage';

export function DashboardOverviewPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { projects, loading, error, retrySync, setActiveProjectId } = useProjects();
  const { resolvedTheme } = useTheme();

  const stats = useMemo(() => {
    let confirmed = 0;
    let unclear = 0;
    let missing = 0;
    let pendingClarifications = 0;
    let completedTasks = 0;

    for (const p of projects) {
      confirmed += p.analysis.confirmedRequirements.length;
      unclear += p.analysis.unclearRequirements.length;
      missing += p.analysis.missingInformation.length;
      pendingClarifications +=
        p.analysis.unclearRequirements.filter((u) => !u.resolved).length +
        p.analysis.missingInformation.filter((m) => !m.resolved).length;
      completedTasks += p.analysis.deliverables.filter((d) => d.completed).length;
    }

    return {
      totalProjects: projects.length,
      analysedRequirements: confirmed + unclear + missing,
      confirmed,
      unclear,
      missing,
      pendingClarifications,
      completedTasks,
    };
  }, [projects]);

  const requirementOverviewData = useMemo(
    () => [
      { name: 'Confirmed', count: stats.confirmed, fill: '#7B8C75' },
      { name: 'Unclear', count: stats.unclear, fill: '#A5A58D' },
      { name: 'Missing', count: stats.missing, fill: '#B87555' },
    ],
    [stats]
  );

  const projectActivityData = useMemo(() => {
    const map = new Map<string, number>();
    const sorted = [...projects].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    for (const p of sorted) {
      const label = new Date(p.createdAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      map.set(label, (map.get(label) || 0) + 1);
    }
    return Array.from(map.entries()).map(([date, projectsCount]) => ({ date, projects: projectsCount }));
  }, [projects]);

  const axisColor = resolvedTheme === 'dark' ? '#B9ABA0' : '#78685F';
  const gridColor = resolvedTheme === 'dark' ? '#382F29' : '#E4DDD3';
  const tooltipStyle = {
    backgroundColor: resolvedTheme === 'dark' ? '#221D19' : '#FFFFFF',
    border: `1px solid ${gridColor}`,
    borderRadius: '8px',
    fontSize: '12px',
    color: resolvedTheme === 'dark' ? '#F5F0E8' : '#3B2F29',
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-[#E4DDD3] bg-white dark:border-[#382F29] dark:bg-[#221D19]"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl border border-[#E4DDD3] bg-white dark:border-[#382F29] dark:bg-[#221D19]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-[#E4DDD3] bg-white p-8 text-center dark:border-[#382F29] dark:bg-[#221D19]">
        <AlertCircle className="mx-auto h-7 w-7 text-[#B87555]" />
        <h2 className="mt-3 font-display text-lg text-[#55443B] dark:text-[#F5F0E8]">
          Unable to load overview
        </h2>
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
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl text-[#55443B] dark:text-[#F5F0E8]">
          Good morning
        </h1>
        <p className="mt-1 text-sm text-[#78685F] dark:text-[#B9ABA0]">
          Here&apos;s an overview of your projects.
        </p>
      </div>

      {/* Four Minimal Statistic Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Projects', value: stats.totalProjects },
          { label: 'Analysed Requirements', value: stats.analysedRequirements },
          { label: 'Pending Clarifications', value: stats.pendingClarifications },
          { label: 'Completed Tasks', value: stats.completedTasks },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[#E4DDD3] bg-white p-5 dark:border-[#382F29] dark:bg-[#221D19]"
          >
            <div className="text-xs text-[#78685F] dark:text-[#B9ABA0]">{kpi.label}</div>
            <div className="mt-2 font-display text-3xl text-[#55443B] tabular-nums dark:text-[#F5F0E8]">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E4DDD3] bg-white p-12 text-center dark:border-[#382F29] dark:bg-[#221D19]">
          <FilePlus2 className="mx-auto h-8 w-8 text-[#B87555]" />
          <h2 className="mt-3 font-display text-xl text-[#55443B] dark:text-[#F5F0E8]">
            No projects yet
          </h2>
          <p className="mt-1 text-sm text-[#78685F] dark:text-[#B9ABA0]">
            Analyse a client request to see real requirement metrics and activity.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/analyze')}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#B87555] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A16346]"
          >
            New Analysis
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <>
          {/* Requirement Overview + Project Activity Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#E4DDD3] bg-white p-6 dark:border-[#382F29] dark:bg-[#221D19]">
              <h2 className="font-display text-lg text-[#55443B] dark:text-[#F5F0E8]">
                Requirement Overview
              </h2>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={requirementOverviewData}
                    margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 12 }} axisLine={{ stroke: gridColor }} />
                    <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 12 }} axisLine={{ stroke: gridColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={52}>
                      {requirementOverviewData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E4DDD3] bg-white p-6 dark:border-[#382F29] dark:bg-[#221D19]">
              <h2 className="font-display text-lg text-[#55443B] dark:text-[#F5F0E8]">
                Project Activity
              </h2>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={projectActivityData}
                    margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="date" tick={{ fill: axisColor, fontSize: 12 }} axisLine={{ stroke: gridColor }} />
                    <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 12 }} axisLine={{ stroke: gridColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="projects"
                      stroke="#B87555"
                      strokeWidth={2}
                      fill="#B87555"
                      fillOpacity={0.16}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Projects */}
          <div className="rounded-2xl border border-[#E4DDD3] bg-white p-6 dark:border-[#382F29] dark:bg-[#221D19]">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg text-[#55443B] dark:text-[#F5F0E8]">
                Recent Projects
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/projects')}
                className="text-xs font-medium text-[#B87555] hover:underline"
              >
                View all
              </button>
            </div>

            <div className="mt-4 divide-y divide-[#E4DDD3] dark:divide-[#382F29]">
              {projects.slice(0, 5).map((project) => {
                const openClarifications =
                  project.analysis.unclearRequirements.filter((u) => !u.resolved).length +
                  project.analysis.missingInformation.filter((m) => !m.resolved).length;

                return (
                  <div
                    key={project.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProjectId(project.id);
                          onNavigate('/results');
                        }}
                        className="block max-w-full truncate text-left text-sm font-medium text-[#55443B] hover:text-[#B87555] dark:text-[#F5F0E8]"
                      >
                        {project.projectName}
                      </button>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#78685F] tabular-nums dark:text-[#B9ABA0]">
                        <span>{project.projectType}</span>
                        <span aria-hidden="true">·</span>
                        <span>{openClarifications} open clarifications</span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(project.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProjectId(project.id);
                          onNavigate('/results');
                        }}
                        className="rounded-lg border border-[#E4DDD3] px-3 py-1.5 text-xs font-medium text-[#55443B] hover:bg-[#F5F0E8] dark:border-[#382F29] dark:text-[#F5F0E8] dark:hover:bg-[#2C2520]"
                      >
                        Results
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProjectId(project.id);
                          onNavigate('/brief');
                        }}
                        className="rounded-lg bg-[#B87555] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#A16346]"
                      >
                        Brief
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
