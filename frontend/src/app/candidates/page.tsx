
"use client";

import Sidebar from "../../components/Sidebar";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bell,
  Eye,
  FileCheck2,
  FileText,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { apiGet } from "../../lib/api";
import { getAccessToken } from "../../lib/auth";

type StatusFilter = "All" | "Review required" | "Processed";

interface Job {
  id: string;
  title: string;
  screening_id?: string | null;
}

interface ScreeningResultsResponse {
  screening_id: string;
  status: string;
  total_count: number;
  limit: number;
  offset: number;
  results: ScreeningCandidateResult[];
}

interface ScreeningCandidateResult {
  id: string;
  candidate_reference: string;
  file_name: string;
  technical_skills_score: number;
  relevant_experience_score: number;
  project_experience_score: number;
  role_alignment_score: number;
  certifications_score: number;
  overall_score: number;
  evaluation_data: Record<string, unknown>;
  security_flags: string[];
  processing_warnings?: string[];
  human_review_required: boolean;
  created_at: string;
}

interface Candidate extends ScreeningCandidateResult {
  jobTitle: string;
  screeningId: string;
}

const statusStyles: Record<string, string> = {
  "Review required": "bg-amber-50 text-amber-700",
  Processed: "bg-emerald-50 text-emerald-700",
};

function formatDate(value: string) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function displayScore(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function ScoreBar({
  label,
  score,
}: {
  label: string;
  score: number;
}) {
  const safeScore = displayScore(score);

  const color =
    safeScore >= 85
      ? "bg-emerald-600"
      : safeScore >= 70
        ? "bg-amber-500"
        : "bg-rose-500";

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{label}</p>
        <p className="text-sm font-semibold text-slate-800">
          {safeScore}%
        </p>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${safeScore}%` }}
        />
      </div>
    </div>
  );
}

function getCandidateLabel(candidate: Candidate) {
  return (
    candidate.candidate_reference ||
    candidate.file_name ||
    "Candidate record"
  );
}

export default function CandidatesPage() {
  const router = useRouter();

  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("All");
  const [selectedCandidate, setSelectedCandidate] =
    useState<Candidate | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadCandidates = useCallback(
    async (isRefresh = false) => {
      const token = getAccessToken();

      if (!token) {
        router.push("/login");
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const jobsResponse = await apiGet<Job[]>(
          "/jobs?limit=100&offset=0",
          token
        );

        const jobs = Array.isArray(jobsResponse)
          ? jobsResponse
          : [];

        const jobsWithScreenings = jobs.filter(
          (job) => job.screening_id
        );

        const screeningRequests = await Promise.allSettled(
          jobsWithScreenings.map(async (job) => {
            const screeningId = job.screening_id!;

            const response =
              await apiGet<ScreeningResultsResponse>(
                `/screenings/${encodeURIComponent(
                  screeningId
                )}/results?limit=200&offset=0`,
                token
              );

            return {
              job,
              response,
            };
          })
        );

        const loadedCandidates: Candidate[] = [];

        let failedScreenings = 0;

        for (const result of screeningRequests) {
          if (result.status === "rejected") {
            failedScreenings += 1;
            continue;
          }

          const { job, response } = result.value;

          if (!Array.isArray(response.results)) continue;

          for (const candidate of response.results) {
            loadedCandidates.push({
              ...candidate,
              jobTitle: job.title,
              screeningId: response.screening_id,
            });
          }
        }

        loadedCandidates.sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
        );

        setCandidates(loadedCandidates);

        if (failedScreenings > 0) {
          setError(
            `Some screening results could not be loaded (${failedScreenings} screening request(s)). Other available results are displayed.`
          );
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load candidate results.";

        setError(message);
        setCandidates([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCandidates();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadCandidates]);

  const filteredCandidates = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return candidates.filter((candidate) => {
      const candidateLabel =
        getCandidateLabel(candidate).toLowerCase();

      const matchesSearch =
        !search ||
        candidateLabel.includes(search) ||
        candidate.file_name.toLowerCase().includes(search) ||
        candidate.jobTitle.toLowerCase().includes(search) ||
        candidate.screeningId.toLowerCase().includes(search);

      const candidateStatus = candidate.human_review_required
        ? "Review required"
        : "Processed";

      const matchesStatus =
        statusFilter === "All" ||
        candidateStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [candidates, searchTerm, statusFilter]);

  const reviewRequired = candidates.filter(
    (candidate) => candidate.human_review_required
  ).length;

  const processed = candidates.length - reviewRequired;

  const averageScore =
    candidates.length > 0
      ? Math.round(
          candidates.reduce(
            (total, candidate) =>
              total + displayScore(candidate.overall_score),
            0
          ) / candidates.length
        )
      : 0;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-800">
      <Sidebar activePath="/candidates" />

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur sm:px-8">
          <div>
            <p className="text-xs text-slate-400">
              Workspace / Candidates
            </p>
            <h2 className="mt-1 text-sm font-semibold text-slate-800">
              Candidate management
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
          <section>
            <p className="mb-2 text-sm text-slate-500">
              Recruitment workspace
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Candidates
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Review real resume evaluation results from your screening
              sessions.
            </p>
          </section>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Total candidates",
                value: candidates.length,
                note: "Resume evaluation records",
                icon: Users,
                color: "bg-blue-50 text-blue-700",
              },
              {
                label: "Review required",
                value: reviewRequired,
                note: "Requires human review",
                icon: FileCheck2,
                color: "bg-amber-50 text-amber-700",
              },
              {
                label: "Processed",
                value: processed,
                note: "No human review flag",
                icon: FileText,
                color: "bg-emerald-50 text-emerald-700",
              },
              {
                label: "Average evaluation score",
                value: `${averageScore}%`,
                note: "Across available results",
                icon: Sparkles,
                color: "bg-violet-50 text-violet-700",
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

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    All candidates
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Candidates from available job screening sessions
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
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
                      placeholder="Search candidate or job..."
                      className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => void loadCandidates(true)}
                    disabled={loading || refreshing}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw
                      size={15}
                      className={refreshing ? "animate-spin" : ""}
                    />
                    Refresh
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {(
                  [
                    "All",
                    "Review required",
                    "Processed",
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
                    {filter === "All" ? "All candidates" : filter}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-5 py-4 font-semibold">
                      Candidate reference
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Resume file
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Applied role
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Evaluation score
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Review status
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-12 text-center text-sm text-slate-500"
                      >
                        <RefreshCw
                          size={22}
                          className="mx-auto mb-3 animate-spin text-emerald-700"
                        />
                        Loading candidate results...
                      </td>
                    </tr>
                  ) : (
                    <>
                      {filteredCandidates.map((candidate) => {
                        const status = candidate.human_review_required
                          ? "Review required"
                          : "Processed";

                        return (
                          <tr
                            key={candidate.id}
                            className="transition hover:bg-slate-50/70"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-800">
                                  <FileText size={18} />
                                </div>

                                <div>
                                  <p className="text-sm font-semibold text-slate-800">
                                    {getCandidateLabel(candidate)}
                                  </p>
                                  <p className="mt-1 text-xs text-slate-400">
                                    {candidate.id.slice(0, 8)}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-600">
                              <span className="block max-w-[190px] truncate">
                                {candidate.file_name}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <p className="text-sm font-medium text-slate-700">
                                {candidate.jobTitle}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                Screening: {candidate.screeningId.slice(0, 8)}
                              </p>
                            </td>

                            <td className="px-5 py-4">
                              <div className="min-w-[110px]">
                                <p className="mb-2 text-sm font-bold text-emerald-700">
                                  {displayScore(candidate.overall_score)}%
                                </p>
                                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-emerald-600"
                                    style={{
                                      width: `${displayScore(
                                        candidate.overall_score
                                      )}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${statusStyles[status]}`}
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                {status}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedCandidate(candidate)
                                }
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                              >
                                <Eye size={15} />
                                View details
                              </button>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredCandidates.length === 0 && (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-5 py-12 text-center"
                          >
                            <Users
                              size={30}
                              className="mx-auto text-slate-300"
                            />

                            <p className="mt-3 text-sm font-semibold text-slate-700">
                              {candidates.length === 0
                                ? "No candidate results available"
                                : "No candidates found"}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {candidates.length === 0
                                ? "Create a job, upload resumes and complete a screening to see results here."
                                : "Try another candidate reference, job title or status."}
                            </p>

                            {candidates.length === 0 && (
                              <Link
                                href="/screenings"
                                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                              >
                                View screenings
                              </Link>
                            )}
                          </td>
                        </tr>
                      )}
                    </>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-100 px-5 py-4">
              <p className="text-xs text-slate-400">
                Showing {filteredCandidates.length} of{" "}
                {candidates.length} available evaluation records
              </p>
            </div>
          </section>

          <section className="rounded-xl bg-emerald-800 p-6 text-white shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-white/10 p-3">
                <Sparkles size={23} />
              </div>

              <div>
                <h3 className="font-semibold">
                  AI-powered candidate evaluation
                </h3>
                <p className="mt-1 text-xs text-emerald-100">
                  Resume scoring and evidence review
                </p>
              </div>
            </div>

            <p className="mt-5 max-w-2xl text-sm leading-6 text-emerald-100">
              Evaluation scores summarize the backend assessment of
              technical skills, relevant experience, projects, role
              alignment and certifications. They are not hiring
              decisions. Recruiters should review the underlying
              evidence and flagged items before making decisions.
            </p>
          </section>

          <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
            Aurelia AI Resume Screening Agent · Recruiter workspace
          </footer>
        </main>
      </div>

      {selectedCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="candidate-profile-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Candidate evaluation
                </p>

                <h2
                  id="candidate-profile-title"
                  className="mt-2 text-xl font-bold text-slate-900"
                >
                  Candidate details
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCandidate(null)}
                aria-label="Close details"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-6 rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                  <FileText size={22} />
                </div>

                <div className="min-w-0">
                  <h3 className="break-all text-base font-semibold text-slate-900">
                    {getCandidateLabel(selectedCandidate)}
                  </h3>
                  <p className="mt-1 break-all text-xs text-slate-500">
                    {selectedCandidate.file_name}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-400">Applied role</p>
                  <p className="mt-1 text-sm font-medium text-slate-700">
                    {selectedCandidate.jobTitle}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Created date</p>
                  <p className="mt-1 text-sm font-medium text-slate-700">
                    {formatDate(selectedCandidate.created_at)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Candidate ID</p>
                  <p className="mt-1 break-all text-sm font-medium text-slate-700">
                    {selectedCandidate.id}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Screening ID</p>
                  <p className="mt-1 break-all text-sm font-medium text-slate-700">
                    {selectedCandidate.screeningId}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-slate-200 p-4">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles size={17} className="text-emerald-700" />
                  <p className="text-sm font-semibold text-slate-800">
                    Evaluation score breakdown
                  </p>
                </div>

                <p className="text-xl font-bold text-emerald-700">
                  {displayScore(selectedCandidate.overall_score)}%
                </p>
              </div>

              <div className="space-y-4">
                <ScoreBar
                  label="Technical skills"
                  score={selectedCandidate.technical_skills_score}
                />
                <ScoreBar
                  label="Relevant experience"
                  score={selectedCandidate.relevant_experience_score}
                />
                <ScoreBar
                  label="Project experience"
                  score={selectedCandidate.project_experience_score}
                />
                <ScoreBar
                  label="Role alignment"
                  score={selectedCandidate.role_alignment_score}
                />
                <ScoreBar
                  label="Certifications"
                  score={selectedCandidate.certifications_score}
                />
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center gap-2">
                <ShieldAlert size={17} className="text-amber-600" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Security flags
                </h3>
              </div>

              {selectedCandidate.security_flags.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {selectedCandidate.security_flags.map((flag, index) => (
                    <li
                      key={`${flag}-${index}`}
                      className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800"
                    >
                      {flag}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  No security flags reported.
                </p>
              )}
            </div>

            <div className="mt-5">
              <div className="flex items-center gap-2">
                <AlertCircle size={17} className="text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Processing warnings
                </h3>
              </div>

              {selectedCandidate.processing_warnings &&
              selectedCandidate.processing_warnings.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {selectedCandidate.processing_warnings.map(
                    (warning, index) => (
                      <li
                        key={`${warning}-${index}`}
                        className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600"
                      >
                        {warning}
                      </li>
                    )
                  )}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  No processing warnings reported.
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <span className="text-sm text-slate-500">
                Human review required
              </span>

              <span
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                  selectedCandidate.human_review_required
                    ? statusStyles["Review required"]
                    : statusStyles.Processed
                }`}
              >
                {selectedCandidate.human_review_required
                  ? "Yes — review required"
                  : "No review flag"}
              </span>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCandidate(null)}
                className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                Close details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
