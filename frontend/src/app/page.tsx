
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Sidebar from "../components/Sidebar";

import {
  Activity,
  Bell,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ChevronRight,
  Clock3,
  FileCheck2,
  FileText,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  UploadCloud,
} from "lucide-react";

import { apiGet } from "../lib/api";
import { getAccessToken } from "../lib/auth";

interface DashboardSummary {
  active_jobs: number;
  total_screenings: number;
  total_resumes_received: number;
  awaiting_review: number;
}

interface Job {
  id: string;
  title: string;
  description: string;
  screening_id: string | null;
  created_at: string;
}

interface ScreeningStatus {
  screening_id: string;
  status: string;
  total_files: number;
  processed_files: number;
  successful_files: number;
  failed_files: number;
  progress_percentage: number;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

interface RecentScreening {
  id: string;
  role: string;
  candidates: number;
  date: string;
  status: string;
  color: string;
  progress: number;
}

const initialSummary: DashboardSummary = {
  active_jobs: 0,
  total_screenings: 0,
  total_resumes_received: 0,
  awaiting_review: 0,
};

function formatDate(value?: string | null) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getScreeningDisplayStatus(status: string) {
  const normalized = status.toUpperCase();

  if (normalized === "COMPLETED") {
    return { label: "Completed", color: "green" };
  }

  if (normalized === "PARTIAL") {
    return { label: "Review needed", color: "amber" };
  }

  if (normalized === "FAILED") {
    return { label: "Failed", color: "amber" };
  }

  if (normalized === "PROCESSING") {
    return { label: "In progress", color: "blue" };
  }

  if (normalized === "QUEUED") {
    return { label: "Queued", color: "blue" };
  }

  return { label: status || "Unavailable", color: "amber" };
}

function StatusBadge({
  status,
  color,
}: {
  status: string;
  color: string;
}) {
  const styles: Record<string, string> = {
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-700",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
        styles[color] || styles.amber
      }`}
    >
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export default function Home() {
  const router = useRouter();

  const [authChecked, setAuthChecked] = useState(false);

  const [summary, setSummary] =
    useState<DashboardSummary>(initialSummary);

  const [recentScreenings, setRecentScreenings] =
    useState<RecentScreening[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = getAccessToken();

      if (!token) {
        router.replace("/login");
        return;
      }

      const [summaryResponse, jobsResponse] = await Promise.all([
        apiGet<DashboardSummary>("/dashboard/summary", token),
        apiGet<Job[]>("/jobs?limit=100&offset=0", token),
      ]);

      setSummary(summaryResponse);

      const jobsWithScreenings = jobsResponse
        .filter((job) => Boolean(job.screening_id))
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
        )
        .slice(0, 5);

      const screeningResults = await Promise.allSettled(
        jobsWithScreenings.map(async (job) => {
          const status = await apiGet<ScreeningStatus>(
            `/screenings/${job.screening_id}/status`,
            token
          );

          return { job, status };
        })
      );

      const mappedScreenings: RecentScreening[] =
        screeningResults.map((result, index) => {
          const job = jobsWithScreenings[index];

          if (result.status === "fulfilled") {
            const { status } = result.value;
            const displayStatus = getScreeningDisplayStatus(
              status.status
            );

            return {
              id: status.screening_id,
              role: job.title,
              candidates: status.total_files,
              date: formatDate(status.created_at || job.created_at),
              status: displayStatus.label,
              color: displayStatus.color,
              progress: status.progress_percentage || 0,
            };
          }

          return {
            id: job.screening_id || job.id,
            role: job.title,
            candidates: 0,
            date: formatDate(job.created_at),
            status: "Unavailable",
            color: "amber",
            progress: 0,
          };
        });

      setRecentScreenings(mappedScreenings);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard information."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  // Authentication check before displaying dashboard.
  useEffect(() => {
    const token = getAccessToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setAuthChecked(true);
      void loadDashboard();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [router, loadDashboard]);

  const stats = [
    {
      title: "Active job openings",
      value: summary.active_jobs,
      change: "Live backend data",
      icon: BriefcaseBusiness,
      color: "blue",
    },
    {
      title: "Resumes received",
      value: summary.total_resumes_received,
      change: "Total uploaded resumes",
      icon: Users,
      color: "violet",
    },
    {
      title: "Screening sessions",
      value: summary.total_screenings,
      change: "Total screening sessions",
      icon: Activity,
      color: "green",
    },
    {
      title: "Awaiting review",
      value: summary.awaiting_review,
      change: "Requires HR attention",
      icon: Clock3,
      color: "amber",
    },
  ];

  const iconColors: Record<string, string> = {
    blue: "bg-blue-50 text-blue-700",
    violet: "bg-violet-50 text-violet-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };

  const received = summary.total_resumes_received;
  const awaiting = Math.min(summary.awaiting_review, received);
  const processed = Math.max(received - awaiting, 0);

  const pipeline = [
    {
      label: "Resumes received",
      count: received,
      color: "bg-slate-400",
    },
    {
      label: "Not awaiting review",
      count: processed,
      color: "bg-blue-500",
    },
    {
      label: "Awaiting review",
      count: awaiting,
      color: "bg-amber-500",
    },
  ];

  // Do not render dashboard until authentication is verified.
  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA]">
        <p className="text-sm text-slate-500">
          Checking authentication...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-800">
      <Sidebar activePath="/" />

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur sm:px-8">
          <div>
            <p className="text-xs text-slate-400">
              Workspace / Overview
            </p>
            <h2 className="mt-1 text-sm font-semibold text-slate-800">
              Recruitment overview
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-400 sm:flex">
              <Search size={16} />
              <span>Search workspace</span>
              <span className="ml-5 rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                /
              </span>
            </div>

            <button
              type="button"
              onClick={() => void loadDashboard()}
              disabled={loading}
              aria-label="Refresh dashboard"
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={18}
                className={loading ? "animate-spin" : ""}
              />
            </button>

            <button
              type="button"
              aria-label="Notifications"
              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
            >
              <Bell size={19} />
            </button>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
              HR
            </div>
          </div>
        </header>

        <main
          id="overview"
          className="mx-auto max-w-7xl space-y-8 p-5 sm:p-8"
        >
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="mb-2 text-sm text-slate-500">
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Welcome back, HR Team
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Here&apos;s an overview of your recruitment activity.
              </p>
            </div>

            <Link
              href="/jobs"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
            >
              <BriefcaseBusiness size={18} />
              Create new job
            </Link>
          </section>

          {error && (
            <div className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between">
              <p>{error}</p>

              <button
                type="button"
                onClick={() => void loadDashboard()}
                className="font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.title}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <p className="text-sm font-medium text-slate-500">
                      {stat.title}
                    </p>

                    <div
                      className={`rounded-lg p-2.5 ${iconColors[stat.color]}`}
                    >
                      <Icon size={20} />
                    </div>
                  </div>

                  <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
                    {loading ? "—" : stat.value.toLocaleString("en-IN")}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {stat.change}
                  </p>
                </div>
              );
            })}
          </section>

          <section
            id="screenings"
            className="grid gap-6 xl:grid-cols-[1.7fr_1fr]"
          >
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    Recent screenings
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Latest screening sessions from your jobs
                  </p>
                </div>

                <Link
                  href="/screenings"
                  className="flex items-center gap-1 text-xs font-semibold text-emerald-700"
                >
                  View all <ChevronRight size={15} />
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="px-5 py-3 font-semibold">
                        Screening
                      </th>
                      <th className="px-5 py-3 font-semibold">
                        Resumes
                      </th>
                      <th className="px-5 py-3 font-semibold">
                        Updated
                      </th>
                      <th className="px-5 py-3 font-semibold">
                        Status
                      </th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-10 text-center text-sm text-slate-400"
                        >
                          Loading recent screenings...
                        </td>
                      </tr>
                    ) : recentScreenings.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-10 text-center text-sm text-slate-400"
                        >
                          No screening sessions available yet.
                          <p className="mt-2">
                            Create a job and upload resumes to get started.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      recentScreenings.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-slate-800">
                              {item.role}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {item.id}
                            </p>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600">
                            {item.candidates}
                          </td>

                          <td className="px-5 py-4 text-xs text-slate-500">
                            {item.date}
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge
                              status={item.status}
                              color={item.color}
                            />
                          </td>

                          <td className="px-5 py-4 text-slate-400">
                            <Link
                              href="/screenings"
                              aria-label={`View ${item.role} screening`}
                            >
                              <ChevronRight size={19} />
                            </Link>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div id="jobs" className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold text-slate-900">
                  Quick actions
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  Manage your recruitment workflow
                </p>

                <Link
                  href="/jobs"
                  className="mt-5 flex items-center gap-3 rounded-lg border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"
                >
                  <span className="rounded-lg bg-emerald-50 p-2.5 text-emerald-700">
                    <BriefcaseBusiness size={20} />
                  </span>

                  <span className="flex-1">
                    <span className="block text-sm font-semibold">
                      Create a job
                    </span>

                    <span className="mt-1 block text-xs text-slate-400">
                      Add a new job description
                    </span>
                  </span>

                  <ChevronRight size={17} className="text-slate-400" />
                </Link>

                <Link
                  href="/screenings"
                  className="mt-3 flex items-center gap-3 rounded-lg border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"
                >
                  <span className="rounded-lg bg-blue-50 p-2.5 text-blue-700">
                    <UploadCloud size={20} />
                  </span>

                  <span className="flex-1">
                    <span className="block text-sm font-semibold">
                      Upload resumes
                    </span>

                    <span className="mt-1 block text-xs text-slate-400">
                      Open a screening session
                    </span>
                  </span>

                  <ChevronRight size={17} className="text-slate-400" />
                </Link>
              </div>

              <div className="rounded-xl bg-emerald-800 p-5 text-white shadow-sm">
                <div className="flex items-center justify-between">
                  <Sparkles size={22} />

                  <span className="rounded-full bg-white/15 px-3 py-1 text-[10px]">
                    AURELIA AI
                  </span>
                </div>

                <h3 className="mt-5 text-lg font-semibold">
                  Evidence-based screening
                </h3>

                <p className="mt-2 text-sm leading-6 text-emerald-100">
                  Review candidate skills, experience and project evidence
                  against your job requirements.
                </p>
              </div>
            </div>
          </section>

          <section
            id="candidates"
            className="grid gap-6 md:grid-cols-2"
          >
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    Resume review overview
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Current counts from the dashboard API
                  </p>
                </div>

                <ChartNoAxesCombined
                  size={20}
                  className="text-emerald-700"
                />
              </div>

              <div className="mt-6 space-y-5">
                {pipeline.map((item) => {
                  const width =
                    received > 0
                      ? `${(item.count / received) * 100}%`
                      : "0%";

                  return (
                    <div key={item.label}>
                      <div className="mb-2 flex justify-between text-xs">
                        <span className="text-slate-500">
                          {item.label}
                        </span>

                        <span className="font-semibold text-slate-800">
                          {loading
                            ? "—"
                            : item.count.toLocaleString("en-IN")}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{ width: loading ? "0%" : width }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-5 text-xs leading-5 text-slate-400">
                The backend currently provides total resumes and awaiting
                review counts. This view does not represent hiring decisions
                or shortlisted candidates.
              </p>
            </div>

            <div
              id="reports"
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-violet-50 p-3 text-violet-700">
                  <FileText size={21} />
                </div>

                <div>
                  <h3 className="font-semibold text-slate-900">
                    Reports and insights
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Your screening documentation
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-sm font-medium">
                      Screening reports
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Detailed candidate assessments
                    </p>
                  </div>

                  <FileCheck2 size={20} className="text-emerald-700" />
                </div>

                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-sm font-medium">
                      Candidate comparison
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Compare skills and supporting evidence
                    </p>
                  </div>

                  <Users size={20} className="text-blue-700" />
                </div>

                <Link
                  href="/reports"
                  className="flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-medium">
                      Export centre
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Available screening exports
                    </p>
                  </div>

                  <ChevronRight
                    size={18}
                    className="text-slate-400"
                  />
                </Link>
              </div>
            </div>
          </section>

          <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
            Aurelia AI Resume Screening Agent · Recruiter workspace
          </footer>
        </main>
      </div>
    </div>
  );
}
