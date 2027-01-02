
"use client";

import Sidebar from "../../components/Sidebar";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  Activity,
  AlertCircle,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  FileCheck2,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
  Users,
  X,
} from "lucide-react";
import { apiGet, apiRequest } from "../../lib/api";
import { getAccessToken } from "../../lib/auth";

type ScreeningStatus =
  | "Completed"
  | "In progress"
  | "Review needed"
  | "Unavailable";

type StatusFilter = "All" | ScreeningStatus;

const MAX_FILES_PER_UPLOAD = 20;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const POLLING_INTERVAL_MS = 5000;

interface JobResponse {
  id: string;
  title: string;
  description: string;
  requirements: Record<string, unknown>;
  created_at: string;
  screening_id?: string | null;
}

interface ScreeningStatusResponse {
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

interface ResumeUploadResponse {
  screening_id: string;
  status: string;
  total_files: number;
  processed_files: number;
  successful_files: number;
  failed_files: number;
  successful_count: number;
  failed_count: number;
  results: unknown[];
}

interface Screening {
  id: string;
  role: string;
  candidates: number;
  processed: number;
  successful: number;
  failed: number;
  progress: number;
  date: string;
  status: ScreeningStatus;
  description: string;
  createdAt: string;
}

const statusStyles: Record<ScreeningStatus, string> = {
  Completed: "bg-emerald-50 text-emerald-700",
  "In progress": "bg-blue-50 text-blue-700",
  "Review needed": "bg-amber-50 text-amber-700",
  Unavailable: "bg-slate-100 text-slate-600",
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function formatDate(value: string): string {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isSupportedResume(file: File): boolean {
  const fileName = file.name.toLowerCase();

  return fileName.endsWith(".pdf") || fileName.endsWith(".docx");
}

function normalizeStatus(
  status: string,
  failedFiles: number,
  progress: number
): ScreeningStatus {
  const normalized = status.toLowerCase().replace(/[\s-]+/g, "_");

  if (
    normalized.includes("complete") ||
    normalized === "finished" ||
    normalized === "done"
  ) {
    return failedFiles > 0 ? "Review needed" : "Completed";
  }

  if (
    normalized.includes("review") ||
    normalized.includes("failed") ||
    normalized.includes("error")
  ) {
    return "Review needed";
  }

  if (
    normalized.includes("process") ||
    normalized.includes("pending") ||
    normalized.includes("queued") ||
    normalized.includes("upload") ||
    normalized.includes("running") ||
    normalized.includes("started")
  ) {
    return "In progress";
  }

  if (progress >= 100) {
    return failedFiles > 0 ? "Review needed" : "Completed";
  }

  return "In progress";
}

function mapScreening(
  job: JobResponse,
  screening: ScreeningStatusResponse
): Screening {
  const progress = Math.min(
    100,
    Math.max(0, screening.progress_percentage || 0)
  );

  const status = normalizeStatus(
    screening.status,
    screening.failed_files,
    progress
  );

  const description =
    status === "Completed"
      ? "Resume processing is complete. Screening results are available for review."
      : status === "Review needed"
        ? "Some resumes failed processing or require recruiter attention."
        : "Resume processing is underway. Check back for updated screening results.";

  return {
    id: screening.screening_id,
    role: job.title,
    candidates: screening.total_files,
    processed: screening.processed_files,
    successful: screening.successful_files,
    failed: screening.failed_files,
    progress,
    date: formatDate(
      screening.completed_at ||
        screening.started_at ||
        screening.created_at
    ),
    status,
    description,
    createdAt: screening.created_at,
  };
}

export default function ScreeningsPage() {
  const [screenings, setScreenings] = useState<Screening[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("All");

  const [selectedScreening, setSelectedScreening] =
    useState<Screening | null>(null);

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");

  const isLoadingScreeningsRef = useRef(false);

  // LOAD JOBS AND THEIR SCREENING STATUSES
  async function loadScreenings(
    showRefresh = false,
    silent = false
  ) {
    if (isLoadingScreeningsRef.current) return;

    const token = getAccessToken();

    if (!token) {
      setError("Please log in to view screening sessions.");
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    isLoadingScreeningsRef.current = true;

    if (showRefresh) {
      setIsRefreshing(true);
    } else if (!silent) {
      setIsLoading(true);
    }

    setError("");

    try {
      const jobs = await apiGet<JobResponse[]>(
        "/jobs?limit=100&offset=0",
        token
      );

      const jobsWithScreenings = jobs.filter(
        (job) => Boolean(job.screening_id)
      );

      const results = await Promise.all(
        jobsWithScreenings.map(async (job) => {
          try {
            const screeningStatus =
              await apiGet<ScreeningStatusResponse>(
                `/screenings/${job.screening_id}/status`,
                token
              );

            return mapScreening(job, screeningStatus);
          } catch {
            return {
              id: job.screening_id as string,
              role: job.title,
              candidates: 0,
              processed: 0,
              successful: 0,
              failed: 0,
              progress: 0,
              date: formatDate(job.created_at),
              status: "Unavailable" as ScreeningStatus,
              description:
                "The screening status could not be retrieved. Refresh to try again.",
              createdAt: job.created_at,
            };
          }
        })
      );

      setScreenings(results);

      if (
        selectedScreening &&
        !results.some((item) => item.id === selectedScreening.id)
      ) {
        setSelectedScreening(null);
      } else if (selectedScreening) {
        const updated = results.find(
          (item) => item.id === selectedScreening.id
        );

        if (updated) {
          setSelectedScreening(updated);
        }
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      isLoadingScreeningsRef.current = false;

      if (!silent) {
        setIsLoading(false);
      }

      if (showRefresh) {
        setIsRefreshing(false);
      }
    }
  }

  // INITIAL PAGE LOAD
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadScreenings();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
    // Initial page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // AUTOMATIC PROGRESS POLLING
  useEffect(() => {
    const hasActiveScreening = screenings.some(
      (screening) => screening.status === "In progress"
    );

    if (!hasActiveScreening) return;

    const intervalId = window.setInterval(() => {
      void loadScreenings(false, true);
    }, POLLING_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
    // Restart polling when screening statuses change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screenings]);

  // SEARCH AND FILTER
  const filteredScreenings = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return screenings.filter((screening) => {
      const matchesSearch =
        screening.role.toLowerCase().includes(search) ||
        screening.id.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "All" ||
        screening.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [screenings, searchTerm, statusFilter]);

  // SUMMARY COUNTS FROM REAL SCREENING DATA
  const completedCount = screenings.filter(
    (item) => item.status === "Completed"
  ).length;

  const inProgressCount = screenings.filter(
    (item) => item.status === "In progress"
  ).length;

  const reviewCount = screenings.filter(
    (item) =>
      item.status === "Review needed" ||
      item.status === "Unavailable"
  ).length;

  const summaryCards = [
    {
      label: "Total sessions",
      value: screenings.length,
      note: "Sessions linked to jobs",
      icon: Activity,
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Completed",
      value: completedCount,
      note: "Screening finished",
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "In progress",
      value: inProgressCount,
      note: "Currently processing",
      icon: Clock3,
      color: "bg-violet-50 text-violet-700",
    },
    {
      label: "Review needed",
      value: reviewCount,
      note: "Failed or unavailable",
      icon: AlertCircle,
      color: "bg-amber-50 text-amber-700",
    },
  ];

  // HANDLE FILE SELECTION AND VALIDATION
  function handleFileSelection(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(event.target.files || []);

    setUploadMessage("");
    setUploadError("");

    if (files.length === 0) {
      setSelectedFiles([]);
      return;
    }

    if (files.length > MAX_FILES_PER_UPLOAD) {
      setSelectedFiles([]);
      event.target.value = "";
      setUploadError(
        `You can upload a maximum of ${MAX_FILES_PER_UPLOAD} files per request.`
      );
      return;
    }

    const invalidFiles = files.filter(
      (file) => !isSupportedResume(file)
    );

    if (invalidFiles.length > 0) {
      setSelectedFiles([]);
      event.target.value = "";
      setUploadError(
        "Unsupported file format. Please select PDF or DOCX resumes only."
      );
      return;
    }

    const oversizedFiles = files.filter(
      (file) => file.size > MAX_FILE_SIZE_BYTES
    );

    if (oversizedFiles.length > 0) {
      setSelectedFiles([]);
      event.target.value = "";
      setUploadError(
        "Each resume must be 10 MB or smaller. Please remove oversized files."
      );
      return;
    }

    setSelectedFiles(files);
  }

  // UPLOAD RESUMES
  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedScreening || selectedFiles.length === 0) {
      setUploadError(
        "Please select at least one PDF or DOCX resume."
      );
      return;
    }

    // Repeat validation immediately before sending the request.
    if (selectedFiles.length > MAX_FILES_PER_UPLOAD) {
      setUploadError(
        `A maximum of ${MAX_FILES_PER_UPLOAD} files is allowed per request.`
      );
      return;
    }

    const invalidFiles = selectedFiles.filter(
      (file) => !isSupportedResume(file)
    );

    if (invalidFiles.length > 0) {
      setUploadError("Only PDF and DOCX files are supported.");
      return;
    }

    const oversizedFiles = selectedFiles.filter(
      (file) => file.size > MAX_FILE_SIZE_BYTES
    );

    if (oversizedFiles.length > 0) {
      setUploadError("Each resume must be 10 MB or smaller.");
      return;
    }

    const token = getAccessToken();

    if (!token) {
      setUploadError("Please log in before uploading resumes.");
      return;
    }

    setIsUploading(true);
    setUploadError("");
    setUploadMessage("");

    try {
      const formData = new FormData();

      selectedFiles.forEach((file) => {
        formData.append("files", file);
      });

      const response = await apiRequest<ResumeUploadResponse>(
        `/screenings/${selectedScreening.id}/resumes`,
        {
          method: "POST",
          body: formData,
          token,
        }
      );

      setUploadMessage(
        `Upload accepted. ${response.successful_count} successful, ${response.failed_count} failed. Processing status: ${response.status}.`
      );

      setSelectedFiles([]);

      const fileInput = document.getElementById(
        "screening-resume-upload"
      ) as HTMLInputElement | null;

      if (fileInput) {
        fileInput.value = "";
      }

      await loadScreenings(true);
    } catch (err) {
      setUploadError(getErrorMessage(err));
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-800">
      <Sidebar activePath="/screenings" />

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
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-sm text-slate-500">
                Recruitment workspace
              </p>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Screening sessions
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Monitor resume screening activity and review candidate assessments.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadScreenings(true)}
              disabled={isLoading || isRefreshing}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={isRefreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </section>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {/* SUMMARY CARDS */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {summaryCards.map((stat) => {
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

          {/* SCREENING TABLE */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    All screening sessions
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Screening sessions retrieved from your jobs
                  </p>
                </div>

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
                    "Unavailable",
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
                  {isLoading ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-14 text-center">
                        <Loader2
                          size={28}
                          className="mx-auto animate-spin text-emerald-700"
                        />
                        <p className="mt-3 text-sm text-slate-500">
                          Loading screening sessions...
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredScreenings.map((screening) => (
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
                            <Users
                              size={16}
                              className="text-slate-400"
                            />
                            {screening.candidates}
                          </div>
                          <p className="mt-1 text-xs text-slate-400">
                            {screening.processed} processed
                          </p>
                        </td>

                        <td className="px-5 py-4 text-xs text-slate-500">
                          {screening.date}
                        </td>

                        <td className="px-5 py-4">
                          <div className="space-y-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${statusStyles[screening.status]}`}
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-current" />
                              {screening.status}
                            </span>

                            {screening.status !== "Unavailable" && (
                              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className="h-full rounded-full bg-emerald-600"
                                  style={{
                                    width: `${screening.progress}%`,
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedScreening(screening);
                              setSelectedFiles([]);
                              setUploadMessage("");
                              setUploadError("");
                            }}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                          >
                            <Eye size={15} />
                            View details
                          </button>
                        </td>
                      </tr>
                    ))
                  )}

                  {!isLoading &&
                    filteredScreenings.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-12 text-center"
                        >
                          <FileCheck2
                            size={30}
                            className="mx-auto text-slate-300"
                          />

                          <p className="mt-3 text-sm font-semibold text-slate-700">
                            {screenings.length === 0
                              ? "No screening sessions available"
                              : "No matching screening sessions"}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {screenings.length === 0
                              ? "Create a job first to generate a screening session."
                              : "Try a different search term or status filter."}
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
                {screenings.length} screening sessions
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
            Aurelia AI Resume Screening Agent · Recruiter workspace
          </footer>
        </main>
      </div>

      {/* SCREENING DETAILS MODAL */}
      {selectedScreening && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="screening-details-title"
            className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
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
                  Total resumes
                </span>

                <span className="text-sm font-semibold text-slate-800">
                  {selectedScreening.candidates}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <span className="flex items-center gap-2 text-sm text-slate-500">
                  <FileCheck2 size={16} />
                  Successfully processed
                </span>

                <span className="text-sm font-semibold text-emerald-700">
                  {selectedScreening.successful}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <span className="flex items-center gap-2 text-sm text-slate-500">
                  <AlertCircle size={16} />
                  Failed resumes
                </span>

                <span className="text-sm font-semibold text-red-600">
                  {selectedScreening.failed}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <span className="flex items-center gap-2 text-sm text-slate-500">
                  <CalendarDays size={16} />
                  Last updated
                </span>

                <span className="text-right text-xs font-semibold text-slate-800">
                  {selectedScreening.date}
                </span>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-800">
                    Processing progress
                  </p>
                  <span className="text-sm font-semibold text-emerald-700">
                    {selectedScreening.progress}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{
                      width: `${selectedScreening.progress}%`,
                    }}
                  />
                </div>
              </div>

              <p className="rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                {selectedScreening.description}
              </p>

              {/* RESUME UPLOAD */}
              <form onSubmit={handleUpload} className="space-y-3">
                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-800">
                    Upload resumes
                  </p>

                  <label
                    htmlFor="screening-resume-upload"
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-5 text-center transition hover:border-emerald-400 hover:bg-emerald-50/50"
                  >
                    <Upload
                      size={24}
                      className="text-emerald-700"
                    />

                    <span className="mt-2 text-sm font-semibold text-slate-700">
                      Select PDF or DOCX resume files
                    </span>

                    <span className="mt-1 text-xs text-slate-400">
                      Maximum 20 files per upload · 10 MB per file
                    </span>

                    <input
                      id="screening-resume-upload"
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      multiple
                      onChange={handleFileSelection}
                      className="hidden"
                      disabled={isUploading}
                    />
                  </label>
                </div>

                {selectedFiles.length > 0 && (
                  <div className="rounded-lg border border-slate-200 p-3">
                    <p className="mb-2 text-xs font-semibold text-slate-600">
                      Selected files ({selectedFiles.length}/{MAX_FILES_PER_UPLOAD})
                    </p>

                    <div className="max-h-28 space-y-2 overflow-y-auto">
                      {selectedFiles.map((file, index) => (
                        <div
                          key={`${file.name}-${index}`}
                          className="flex items-center justify-between gap-2 text-xs text-slate-600"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <FileText
                              size={14}
                              className="shrink-0 text-slate-400"
                            />
                            <span className="truncate">{file.name}</span>
                          </span>
                          <span className="shrink-0 text-slate-400">
                            {formatFileSize(file.size)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {uploadMessage && (
                  <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">
                    {uploadMessage}
                  </p>
                )}

                {uploadError && (
                  <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
                    {uploadError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={
                    isUploading ||
                    selectedFiles.length === 0
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isUploading ? (
                    <>
                      <Loader2
                        size={17}
                        className="animate-spin"
                      />
                      Uploading resumes...
                    </>
                  ) : (
                    <>
                      <Upload size={17} />
                      Upload resumes
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedScreening(null)}
                className="rounded-lg bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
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
