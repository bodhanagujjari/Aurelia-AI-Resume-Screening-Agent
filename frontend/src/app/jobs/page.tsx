
"use client";

import Sidebar from "../../components/Sidebar";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  FileCheck2,
  MapPin,
  Plus,
  Search,
  Users,
  X,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { apiGet, apiPost } from "../../lib/api";
import { getAccessToken } from "../../lib/auth";

interface JobResponse {
  id: string;
  title: string;
  description: string;
  requirements: Record<string, unknown>;
  minimum_experience_years: number | null;
  maximum_experience_years: number | null;
  created_at: string;
  screening_id?: string | null;
}

interface JobCreatedResponse {
  job: JobResponse;
  screening_id: string;
  analysis_method: string;
  analysis_warning: string;
  analysis_warnings: string[];
  uncertain_requirements: Record<string, unknown>[];
  model_name: string;
}

interface DashboardSummary {
  active_jobs: number;
  total_screenings: number;
  total_resumes_received: number;
  awaiting_review: number;
}

interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  posted: string;
  screeningId: string | null;
}

type StatusFilter = "All" | "Created";

const emptySummary: DashboardSummary = {
  active_jobs: 0,
  total_screenings: 0,
  total_resumes_received: 0,
  awaiting_review: 0,
};

function getRequirement(
  requirements: Record<string, unknown> | undefined,
  key: string,
  fallback: string
): string {
  const value = requirements?.[key];

  return typeof value === "string" && value.trim()
    ? value
    : fallback;
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function mapApiJob(job: JobResponse): Job {
  return {
    id: job.id,
    title: job.title,
    department: getRequirement(
      job.requirements,
      "department",
      "Not specified"
    ),
    location: getRequirement(
      job.requirements,
      "location",
      "Not specified"
    ),
    employmentType: getRequirement(
      job.requirements,
      "employment_type",
      "Not specified"
    ),
    posted: formatDate(job.created_at),
    screeningId: job.screening_id ?? null,
  };
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [summary, setSummary] =
    useState<DashboardSummary>(emptySummary);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("All");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // LOAD JOBS AND DASHBOARD DATA FROM BACKEND
  async function loadJobs() {
    const token = getAccessToken();

    if (!token) {
      setError("Please log in to view and manage job openings.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const jobsResponse = await apiGet<JobResponse[]>(
        "/jobs?limit=100&offset=0",
        token
      );

      setJobs(jobsResponse.map(mapApiJob));

      try {
        const dashboardResponse =
          await apiGet<DashboardSummary>(
            "/dashboard/summary",
            token
          );

        setSummary(dashboardResponse);
      } catch {
        setSummary(emptySummary);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }

  // Schedule initial loading outside the synchronous effect.
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadJobs();
    }, 0);

    return () => {
  window.clearTimeout(timeoutId);
};
}, []);

  // SEARCH AND FILTER
  const filteredJobs = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return jobs.filter((job) => {
      const matchesSearch =
        job.title.toLowerCase().includes(search) ||
        job.department.toLowerCase().includes(search) ||
        job.location.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "All" || statusFilter === "Created";

      return matchesSearch && matchesStatus;
    });
  }, [jobs, searchTerm, statusFilter]);

  // CREATE JOB THROUGH BACKEND
  async function handleCreateJob(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const token = getAccessToken();

    if (!token) {
      setError("Your login session is missing. Please log in again.");
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);

    const title = String(formData.get("title") ?? "").trim();

    const description = String(
      formData.get("description") ?? ""
    ).trim();

    const department = String(
      formData.get("department") ?? ""
    ).trim();

    const location = String(
      formData.get("location") ?? ""
    ).trim();

    const employmentType = String(
      formData.get("employmentType") ?? "Full-time"
    );

    const minimumExperience = String(
      formData.get("minimumExperience") ?? ""
    ).trim();

    const maximumExperience = String(
      formData.get("maximumExperience") ?? ""
    ).trim();

    if (!title || !description) {
      setError("Job title and job description are required.");
      return;
    }

    if (
      (minimumExperience &&
        !Number.isFinite(Number(minimumExperience))) ||
      (maximumExperience &&
        !Number.isFinite(Number(maximumExperience)))
    ) {
      setError("Please enter valid experience values.");
      return;
    }

    if (
      minimumExperience &&
      Number(minimumExperience) < 0
    ) {
      setError("Minimum experience cannot be negative.");
      return;
    }

    if (
      maximumExperience &&
      Number(maximumExperience) < 0
    ) {
      setError("Maximum experience cannot be negative.");
      return;
    }

    if (
      minimumExperience &&
      maximumExperience &&
      Number(maximumExperience) < Number(minimumExperience)
    ) {
      setError(
        "Maximum experience must be greater than or equal to minimum experience."
      );
      return;
    }

    const payload = {
      title,
      description,
      requirements: {
        department,
        location,
        employment_type: employmentType,
      },
      minimum_experience_years: minimumExperience
        ? Number(minimumExperience)
        : null,
      maximum_experience_years: maximumExperience
        ? Number(maximumExperience)
        : null,
      analysis_engine: "Gemini AI" as const,
    };

    setIsSubmitting(true);
    setError("");
    setSuccessMessage("");

    try {
      const response = await apiPost<JobCreatedResponse>(
        "/jobs",
        payload,
        token
      );

      const newJob = mapApiJob({
        ...response.job,
        screening_id:
          response.screening_id || response.job.screening_id,
      });

      setJobs((currentJobs) => [
        newJob,
        ...currentJobs.filter((job) => job.id !== newJob.id),
      ]);

      setStatusFilter("All");
      setSearchTerm("");

      setSuccessMessage(
        `Job created successfully. Screening ID: ${response.screening_id}`
      );

      form.reset();
      setIsModalOpen(false);

      // Refresh dashboard statistics after job creation.
      try {
        const dashboardResponse =
          await apiGet<DashboardSummary>(
            "/dashboard/summary",
            token
          );

        setSummary(dashboardResponse);
      } catch {
        // Job creation remains successful if statistics refresh fails.
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  const stats = [
    {
      label: "Total openings",
      value: jobs.length,
      note: "Jobs returned by the backend",
      icon: BriefcaseBusiness,
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Active jobs",
      value: summary.active_jobs,
      note: "Backend dashboard count",
      icon: Users,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Total resumes",
      value: summary.total_resumes_received,
      note: "Resumes received across screenings",
      icon: FileCheck2,
      color: "bg-violet-50 text-violet-700",
    },
    {
      label: "Total screenings",
      value: summary.total_screenings,
      note: "Backend screening count",
      icon: CalendarDays,
      color: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-800">
      <Sidebar activePath="/jobs" />

      <div className="lg:pl-64">
        {/* TOPBAR */}
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur sm:px-8">
          <div>
            <p className="text-xs text-slate-400">
              Workspace / Job openings
            </p>

            <h2 className="mt-1 text-sm font-semibold text-slate-800">
              Job management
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
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="mb-2 text-sm text-slate-500">
                Recruitment workspace
              </p>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Job openings
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Create, organize and track your recruitment opportunities.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void loadJobs()}
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={isLoading ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccessMessage("");
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
              >
                <Plus size={18} />
                Add new job
              </button>
            </div>
          </section>

          {/* API ERROR */}
          {error && (
            <div
              role="alert"
              className="flex flex-col justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center"
            >
              <p>{error}</p>

              {!getAccessToken() && (
                <a
                  href="/login"
                  className="font-semibold underline"
                >
                  Go to login
                </a>
              )}
            </div>
          )}

          {/* SUCCESS MESSAGE */}
          {successMessage && (
            <div
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              {successMessage}
            </div>
          )}

          {/* SUMMARY CARDS */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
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
                    {isLoading ? "—" : stat.value}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {stat.note}
                  </p>
                </div>
              );
            })}
          </section>

          {/* JOB LIST */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    All job postings
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Live job records retrieved from the backend
                  </p>
                </div>

                {/* SEARCH */}
                <div className="relative w-full md:max-w-xs">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(event) =>
                      setSearchTerm(event.target.value)
                    }
                    placeholder="Search jobs, department..."
                    className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              {/* FILTER */}
              <div className="mt-5 flex flex-wrap gap-2">
                {(["All", "Created"] as StatusFilter[]).map(
                  (filter) => (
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
                      {filter === "All" ? "All jobs" : filter}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* TABLE */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-5 py-4 font-semibold">
                      Job title
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Location
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Job type
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Resumes
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Created
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-16 text-center">
                        <Loader2
                          size={26}
                          className="mx-auto animate-spin text-emerald-700"
                        />

                        <p className="mt-3 text-sm text-slate-500">
                          Loading jobs from the backend...
                        </p>
                      </td>
                    </tr>
                  ) : filteredJobs.length > 0 ? (
                    filteredJobs.map((job) => (
                      <tr
                        key={job.id}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-slate-800">
                            {job.title}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {job.id.slice(0, 8)} · {job.department}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <MapPin
                              size={15}
                              className="text-slate-400"
                            />
                            {job.location}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {job.employmentType}
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-sm text-slate-500">
                            —
                          </span>
                        </td>

                        <td className="px-5 py-4 text-xs text-slate-500">
                          {job.posted}
                        </td>

                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            Created
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center">
                        <BriefcaseBusiness
                          size={30}
                          className="mx-auto text-slate-300"
                        />

                        <p className="mt-3 text-sm font-semibold text-slate-700">
                          {jobs.length === 0
                            ? "No jobs available"
                            : "No jobs found"}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {jobs.length === 0
                            ? "Create your first job opening to get started."
                            : "Try another search term."}
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* TABLE FOOTER */}
            <div className="border-t border-slate-100 px-5 py-4">
              <p className="text-xs text-slate-400">
                Showing {filteredJobs.length} of {jobs.length} job postings
              </p>
            </div>
          </section>

          <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
            Aurelia AI Resume Screening Agent · Recruiter workspace
          </footer>
        </main>
      </div>

      {/* CREATE JOB MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-job-title"
            className="my-6 w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2
                  id="add-job-title"
                  className="text-xl font-bold text-slate-900"
                >
                  Create a new job
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Enter the job details to create a screening.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close form"
                disabled={isSubmitting}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleCreateJob}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="job-title"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Job title *
                </label>

                <input
                  id="job-title"
                  name="title"
                  required
                  maxLength={255}
                  placeholder="e.g. Software Engineer"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label
                  htmlFor="job-description"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Job description *
                </label>

                <textarea
                  id="job-description"
                  name="description"
                  required
                  rows={4}
                  placeholder="Describe the role, responsibilities and required skills..."
                  className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label
                  htmlFor="department"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Department
                </label>

                <input
                  id="department"
                  name="department"
                  placeholder="e.g. Engineering"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="location"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Location
                  </label>

                  <input
                    id="location"
                    name="location"
                    placeholder="e.g. Hyderabad"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="employmentType"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Employment type
                  </label>

                  <select
                    id="employmentType"
                    name="employmentType"
                    defaultValue="Full-time"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  >
                    <option>Full-time</option>
                    <option>Part-time</option>
                    <option>Contract</option>
                    <option>Internship</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="minimumExperience"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Minimum experience (years)
                  </label>

                  <input
                    id="minimumExperience"
                    name="minimumExperience"
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="e.g. 0"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="maximumExperience"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Maximum experience (years)
                  </label>

                  <input
                    id="maximumExperience"
                    name="maximumExperience"
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="e.g. 3"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-400">
                Creating a job also creates its associated screening in the backend.
              </p>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      Create job
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
