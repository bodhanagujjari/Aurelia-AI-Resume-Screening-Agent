
"use client";

import Sidebar from "../../components/Sidebar";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  FileCheck2,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";

type ScreeningStatus = "Completed" | "In progress" | "Review needed";
type StatusFilter = "All" | ScreeningStatus;

interface Screening {
  id: string;
  role: string;
  candidates: number;
  date: string;
  status: ScreeningStatus;
  description: string;
}

const screeningRecords: Screening[] = [
  {
    id: "SCR-024",
    role: "Junior Data Analyst",
    candidates: 42,
    date: "Today, 10:42 AM",
    status: "Review needed",
    description:
      "Candidate screening is complete. Some profiles need recruiter attention before final selection.",
  },
  {
    id: "SCR-023",
    role: "Python Developer",
    candidates: 36,
    date: "Today, 09:15 AM",
    status: "Completed",
    description:
      "All submitted resumes have been processed and screening results are available.",
  },
  {
    id: "SCR-022",
    role: "Frontend Developer",
    candidates: 28,
    date: "Yesterday",
    status: "Completed",
    description:
      "The screening process is complete. Candidate skill matches and scores are ready for review.",
  },
  {
    id: "SCR-021",
    role: "Business Analyst",
    candidates: 19,
    date: "Yesterday",
    status: "In progress",
    description:
      "Resume processing is still in progress. Final screening results are not yet available.",
  },
  {
    id: "SCR-020",
    role: "Machine Learning Intern",
    candidates: 54,
    date: "Dec 23, 2026",
    status: "Completed",
    description:
      "All sample resumes have been screened against the internship requirements.",
  },
  {
    id: "SCR-019",
    role: "UI/UX Designer",
    candidates: 16,
    date: "Dec 22, 2026",
    status: "In progress",
    description:
      "This screening session is being processed. Results will be available after completion.",
  },
];

const statusStyles: Record<ScreeningStatus, string> = {
  Completed: "bg-emerald-50 text-emerald-700",
  "In progress": "bg-blue-50 text-blue-700",
  "Review needed": "bg-amber-50 text-amber-700",
};

export default function ScreeningsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [selectedScreening, setSelectedScreening] =
    useState<Screening | null>(null);

  // SEARCH AND FILTER
  const filteredScreenings = useMemo(() => {
    return screeningRecords.filter((screening) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        screening.role.toLowerCase().includes(search) ||
        screening.id.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "All" || screening.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [searchTerm, statusFilter]);

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-800">

      {/* SHARED SIDEBAR */}
      <Sidebar activePath="/screenings" />

      {/* MAIN CONTENT */}
      <div className="lg:pl-64">

        {/* TOPBAR */}
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur sm:px-8">
          <div>
            <p className="text-xs text-slate-400">
              Workspace / Screenings
            </p>

            <h2 className="mt-1 text-sm font-semibold text-slate-800">
              Screening management
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-400 sm:flex">
              <Search size={16} />
              <span>Recruiter workspace</span>
            </div>

            <div
              aria-label="Notifications"
              className="rounded-lg border border-slate-200 p-2 text-slate-500"
            >
              <Bell size={19} />
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
              HR
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl space-y-8 p-5 sm:p-8">

          {/* PAGE HEADING */}
          <section>
            <p className="mb-2 text-sm text-slate-500">
              Recruitment workspace
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Screening sessions
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Monitor resume screening activity and review candidate assessments.
            </p>
          </section>

          {/* DEMO NOTICE */}
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Demo page: screening sessions and candidate counts are sample
            records. No backend is connected yet.
          </div>

          {/* SUMMARY CARDS */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Total sessions",
                value: "18",
                note: "Across all job roles",
                icon: Activity,
                color: "bg-blue-50 text-blue-700",
              },
              {
                label: "Completed",
                value: "12",
                note: "Screening finished",
                icon: CheckCircle2,
                color: "bg-emerald-50 text-emerald-700",
              },
              {
                label: "In progress",
                value: "04",
                note: "Currently processing",
                icon: Clock3,
                color: "bg-violet-50 text-violet-700",
              },
              {
                label: "Review needed",
                value: "02",
                note: "Requires HR attention",
                icon: AlertCircle,
                color: "bg-amber-50 text-amber-700",
              },
            ].map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <p className="text-sm font-medium text-slate-500">
                      {stat.label}
                    </p>

                    <div className={`rounded-lg p-2.5 ${stat.color}`}>
                      <Icon size={20} />
                    </div>
                  </div>

                  <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
                    {stat.value}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {stat.note}
                  </p>
                </div>
              );
            })}
          </section>

          {/* SCREENING TABLE */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    All screening sessions
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Track your latest resume screening activity
                  </p>
                </div>

                {/* SEARCH BOX */}
                <div className="relative w-full md:max-w-xs">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search role or screening ID..."
                    className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              {/* STATUS FILTERS */}
              <div className="mt-5 flex flex-wrap gap-2">
                {(
                  [
                    "All",
                    "Completed",
                    "In progress",
                    "Review needed",
                  ] as StatusFilter[]
                ).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setStatusFilter(filter)}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                      statusFilter === filter
                        ? "bg-emerald-700 text-white"
                        : "border border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    {filter === "All" ? "All sessions" : filter}
                  </button>
                ))}
              </div>
            </div>

            {/* TABLE */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-5 py-4 font-semibold">
                      Screening
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Resumes
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Last updated
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Status
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredScreenings.map((screening) => (
                    <tr
                      key={screening.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-800">
                          {screening.role}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {screening.id}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <Users size={16} className="text-slate-400" />
                          {screening.candidates}
                        </div>
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500">
                        {screening.date}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${statusStyles[screening.status]}`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {screening.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => setSelectedScreening(screening)}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          <Eye size={15} />
                          View details
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredScreenings.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center">
                        <FileCheck2
                          size={30}
                          className="mx-auto text-slate-300"
                        />

                        <p className="mt-3 text-sm font-semibold text-slate-700">
                          No screening sessions found
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Try a different search term or status filter.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-100 px-5 py-4">
              <p className="text-xs text-slate-400">
                Showing {filteredScreenings.length} of{" "}
                {screeningRecords.length} sample records
              </p>
            </div>
          </section>

          {/* INFORMATION CARD */}
          <section className="rounded-xl bg-emerald-800 p-6 text-white shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-white/10 p-3">
                <Sparkles size={23} />
              </div>

              <div>
                <h3 className="font-semibold">
                  AI-powered resume screening
                </h3>

                <p className="mt-1 text-xs text-emerald-100">
                  Evidence-based candidate evaluation
                </p>
              </div>
            </div>

            <p className="mt-5 max-w-2xl text-sm leading-6 text-emerald-100">
              Review candidate skills, experience and project evidence
              against job requirements. Recruiters can use screening
              results to support their hiring decisions.
            </p>
          </section>

          <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
            Aurelia AI Resume Screening Agent · Recruiter workspace · Demo
            interface
          </footer>
        </main>
      </div>

      {/* SCREENING DETAILS MODAL */}
      {selectedScreening && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="screening-details-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  {selectedScreening.id}
                </p>

                <h2
                  id="screening-details-title"
                  className="mt-2 text-xl font-bold text-slate-900"
                >
                  {selectedScreening.role}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedScreening(null)}
                aria-label="Close details"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 p-4">
                <span className="text-sm text-slate-500">
                  Screening status
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[selectedScreening.status]}`}
                >
                  {selectedScreening.status}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <span className="flex items-center gap-2 text-sm text-slate-500">
                  <Users size={16} />
                  Resumes received
                </span>

                <span className="text-sm font-semibold text-slate-800">
                  {selectedScreening.candidates}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <span className="flex items-center gap-2 text-sm text-slate-500">
                  <CalendarDays size={16} />
                  Last updated
                </span>

                <span className="text-sm font-semibold text-slate-800">
                  {selectedScreening.date}
                </span>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-slate-800">
                  Screening summary
                </p>

                <p className="rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                  {selectedScreening.description}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedScreening(null)}
                className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
