
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import { apiGet } from "@/lib/api";
import { getAccessToken } from "@/lib/auth";
import {
  Users,
  TrendingUp,
  ShieldCheck,
  Clock,
  Search,
  Download,
  CheckCircle2,
  AlertCircle,
  Eye,
  BarChart3,
  RefreshCw,
  X,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";

// --------------------------------------------------
// BACKEND TYPES
// --------------------------------------------------

interface Job {
  id: string;
  title: string;
  screening_id: string | null;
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

interface ScreeningResultsResponse {
  screening_id: string;
  status: string;
  total_files: number;
  processed_files: number;
  successful_files: number;
  failed_files: number;
  created_at: string;
  completed_at: string | null;
  total_count: number;
  limit: number;
  offset: number;
  results: ScreeningCandidateResult[];
}

type ReviewStatus = "Review required" | "No review flag";

interface CandidateResult extends ScreeningCandidateResult {
  jobTitle: string;
  screeningId: string;
  reviewStatus: ReviewStatus;
}

interface ScoreItem {
  label: string;
  score: number;
}

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong while loading screening results.";
}

function formatDate(value: string): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString();
}

function getScoreItems(candidate: CandidateResult): ScoreItem[] {
  return [
    {
      label: "Technical skills",
      score: candidate.technical_skills_score,
    },
    {
      label: "Relevant experience",
      score: candidate.relevant_experience_score,
    },
    {
      label: "Project experience",
      score: candidate.project_experience_score,
    },
    {
      label: "Role alignment",
      score: candidate.role_alignment_score,
    },
    {
      label: "Certifications",
      score: candidate.certifications_score,
    },
  ];
}

// --------------------------------------------------
// SCORE BAR
// --------------------------------------------------

function ScoreBar({ score }: { score: number }) {
  const safeScore = Math.max(0, Math.min(100, score || 0));

  return (
    <div className="flex min-w-[105px] items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${
            safeScore >= 85
              ? "bg-emerald-600"
              : safeScore >= 70
                ? "bg-amber-500"
                : "bg-red-500"
          }`}
          style={{ width: `${safeScore}%` }}
        />
      </div>

      <span className="w-9 text-right text-xs font-semibold text-slate-700">
        {safeScore.toFixed(0)}%
      </span>
    </div>
  );
}

// --------------------------------------------------
// REVIEW BADGE
// --------------------------------------------------

function StatusBadge({ status }: { status: ReviewStatus }) {
  const styles =
    status === "Review required"
      ? "bg-amber-50 text-amber-700"
      : "bg-emerald-50 text-emerald-700";

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${styles}`}
    >
      {status}
    </span>
  );
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function ResultsPage() {
  const router = useRouter();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [candidates, setCandidates] = useState<CandidateResult[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCandidate, setSelectedCandidate] =
    useState<CandidateResult | null>(null);

  const [loading, setLoading] = useState(true);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedJob = jobs.find((job) => job.id === selectedJobId);

  // --------------------------------------------------
  // LOAD RESULTS FOR A SELECTED SCREENING
  // --------------------------------------------------

  const loadResults = useCallback(
    async (screeningId: string, jobTitle: string) => {
      const token = getAccessToken();

      if (!token) {
        router.push("/login");
        return;
      }

      setResultsLoading(true);
      setError("");
      setCandidates([]);
      setSelectedCandidate(null);

      try {
        const response = await apiGet<ScreeningResultsResponse>(
          `/screenings/${screeningId}/results?limit=200&offset=0`,
          token
        );

        const mappedCandidates: CandidateResult[] = (
          response.results || []
        ).map((candidate) => ({
          ...candidate,
          jobTitle,
          screeningId,
          reviewStatus: candidate.human_review_required
            ? "Review required"
            : "No review flag",
        }));

        setCandidates(mappedCandidates);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setResultsLoading(false);
      }
    },
    [router]
  );

  // --------------------------------------------------
  // LOAD JOBS WHEN PAGE OPENS
  // --------------------------------------------------

  const initialize = useCallback(async () => {
    const token = getAccessToken();

    if (!token) {
      router.push("/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await apiGet<Job[]>(
        "/jobs?limit=100&offset=0",
        token
      );

      const jobsWithScreenings = (response || []).filter(
        (job) => job.screening_id
      );

      setJobs(jobsWithScreenings);

      if (jobsWithScreenings.length > 0) {
        const firstJob = jobsWithScreenings[0];

        setSelectedJobId(firstJob.id);

        await loadResults(
          firstJob.screening_id!,
          firstJob.title
        );
      } else {
        setSelectedJobId("");
        setCandidates([]);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [loadResults, router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void initialize();
    }, 0);

    return () => clearTimeout(timer);
  }, [initialize]);

  // --------------------------------------------------
  // JOB SELECTION
  // --------------------------------------------------

  const handleJobChange = (jobId: string) => {
    setSelectedJobId(jobId);

    const job = jobs.find((item) => item.id === jobId);

    if (job?.screening_id) {
      void loadResults(job.screening_id, job.title);
    }
  };

  // --------------------------------------------------
  // FILTER CANDIDATES
  // --------------------------------------------------

  const filteredCandidates = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    if (!search) return candidates;

    return candidates.filter((candidate) => {
      return (
        candidate.candidate_reference
          .toLowerCase()
          .includes(search) ||
        candidate.file_name.toLowerCase().includes(search) ||
        candidate.jobTitle.toLowerCase().includes(search)
      );
    });
  }, [candidates, searchTerm]);

  // --------------------------------------------------
  // LIVE SUMMARY METRICS
  // --------------------------------------------------

  const averageScore = useMemo(() => {
    if (candidates.length === 0) return 0;

    const total = candidates.reduce(
      (sum, candidate) => sum + candidate.overall_score,
      0
    );

    return Math.round(total / candidates.length);
  }, [candidates]);

  const reviewRequired = candidates.filter(
    (candidate) => candidate.human_review_required
  ).length;

  const candidatesWithoutReviewFlag =
    candidates.length - reviewRequired;

  const averageTechnicalScore = useMemo(() => {
    if (candidates.length === 0) return 0;

    return Math.round(
      candidates.reduce(
        (sum, candidate) =>
          sum + candidate.technical_skills_score,
        0
      ) / candidates.length
    );
  }, [candidates]);

  // --------------------------------------------------
  // DYNAMIC CHART DATA
  // --------------------------------------------------

  const comparisonCandidates = candidates.slice(0, 6);

  const barChartData = useMemo(() => {
    const categories = [
      {
        category: "Technical",
        getScore: (candidate: CandidateResult) =>
          candidate.technical_skills_score,
      },
      {
        category: "Experience",
        getScore: (candidate: CandidateResult) =>
          candidate.relevant_experience_score,
      },
      {
        category: "Projects",
        getScore: (candidate: CandidateResult) =>
          candidate.project_experience_score,
      },
      {
        category: "Role alignment",
        getScore: (candidate: CandidateResult) =>
          candidate.role_alignment_score,
      },
      {
        category: "Certifications",
        getScore: (candidate: CandidateResult) =>
          candidate.certifications_score,
      },
    ];

    return categories.map((item) => {
      const row: Record<string, string | number> = {
        category: item.category,
      };

      comparisonCandidates.forEach((candidate) => {
        row[candidate.id] = item.getScore(candidate);
      });

      return row;
    });
  }, [comparisonCandidates]);

  const topCandidates = useMemo(
    () =>
      [...candidates]
        .sort((a, b) => b.overall_score - a.overall_score)
        .slice(0, 2),
    [candidates]
  );

  const radarChartData = useMemo(() => {
    const categories = [
      {
        category: "Technical",
        getScore: (candidate: CandidateResult) =>
          candidate.technical_skills_score,
      },
      {
        category: "Experience",
        getScore: (candidate: CandidateResult) =>
          candidate.relevant_experience_score,
      },
      {
        category: "Projects",
        getScore: (candidate: CandidateResult) =>
          candidate.project_experience_score,
      },
      {
        category: "Role alignment",
        getScore: (candidate: CandidateResult) =>
          candidate.role_alignment_score,
      },
      {
        category: "Certifications",
        getScore: (candidate: CandidateResult) =>
          candidate.certifications_score,
      },
    ];

    return categories.map((item) => {
      const row: Record<string, string | number> = {
        category: item.category,
      };

      topCandidates.forEach((candidate) => {
        row[candidate.id] = item.getScore(candidate);
      });

      return row;
    });
  }, [topCandidates]);

  // --------------------------------------------------
  // PAGE UI
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      <Sidebar activePath="/results" />

      <main className="min-h-screen lg:ml-64">
        <header className="border-b border-slate-200 bg-white px-6 py-6 md:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <p className="mb-1 text-sm text-slate-400">
                Workspace / Results
              </p>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Results & Comparison
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Compare actual candidate scores and review AI screening results.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => window.print()}
                className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Download size={17} />
                Export / Print
              </button>

              <button
                onClick={() => void initialize()}
                disabled={loading || resultsLoading}
                className="flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>
          </div>
        </header>

        <div className="space-y-7 p-6 md:p-8">
          {/* JOB SELECTOR */}

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="font-bold text-slate-900">
                  Select a screening
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Choose a job to view its processed candidate results.
                </p>
              </div>

              <div className="w-full md:max-w-md">
                <select
                  value={selectedJobId}
                  onChange={(event) =>
                    handleJobChange(event.target.value)
                  }
                  disabled={loading || jobs.length === 0}
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50"
                >
                  <option value="">
                    Select a job
                  </option>

                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* ERROR MESSAGE */}

          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0 text-red-600"
              />

              <div>
                <p className="text-sm font-semibold text-red-900">
                  Unable to load screening results
                </p>

                <p className="mt-1 text-sm text-red-700">
                  {error}
                </p>
              </div>
            </div>
          )}

          {/* LOADING */}

          {(loading || resultsLoading) && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <RefreshCw
                size={25}
                className="mx-auto animate-spin text-emerald-700"
              />

              <p className="mt-3 text-sm font-medium text-slate-600">
                {loading
                  ? "Loading jobs..."
                  : "Loading candidate results..."}
              </p>
            </div>
          )}

          {!loading && !resultsLoading && !error && jobs.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <Users
                size={30}
                className="mx-auto text-slate-400"
              />

              <h2 className="mt-3 font-bold text-slate-900">
                No screening results available
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Create a job and upload resumes from the Screenings page to see
                results here.
              </p>
            </div>
          )}

          {!loading && !resultsLoading && jobs.length > 0 && (
            <>
              {/* KPI CARDS */}

              <section>
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-slate-900">
                    Screening Overview
                  </h2>

                  <p className="text-sm text-slate-500">
                    {selectedJob?.title || "Selected screening"} — actual backend
                    evaluation metrics.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                      <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                        <Users size={21} />
                      </div>

                      <span className="text-xs font-medium text-slate-400">
                        Total
                      </span>
                    </div>

                    <p className="mt-4 text-3xl font-bold text-slate-900">
                      {candidates.length}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      Evaluation Records
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                      <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-700">
                        <TrendingUp size={21} />
                      </div>

                      <span className="text-xs font-medium text-emerald-600">
                        Average
                      </span>
                    </div>

                    <p className="mt-4 text-3xl font-bold text-slate-900">
                      {averageScore}%
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      Average Overall Score
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                      <div className="rounded-lg bg-teal-50 p-2.5 text-teal-700">
                        <ShieldCheck size={21} />
                      </div>

                      <span className="text-xs font-medium text-teal-600">
                        Average
                      </span>
                    </div>

                    <p className="mt-4 text-3xl font-bold text-slate-900">
                      {averageTechnicalScore}%
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      Technical Skills Score
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                      <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
                        <Clock size={21} />
                      </div>

                      <span className="text-xs font-medium text-amber-600">
                        Action required
                      </span>
                    </div>

                    <p className="mt-4 text-3xl font-bold text-slate-900">
                      {reviewRequired}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      Require Human Review
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  {candidatesWithoutReviewFlag} records have no human-review
                  flag. This does not mean they have been approved by a recruiter.
                </p>
              </section>

              {/* CANDIDATE COMPARISON */}

              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Candidate Comparison
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Compare actual evaluation scores and review requirements.
                    </p>
                  </div>

                  <div className="relative w-full md:w-72">
                    <Search
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="text"
                      placeholder="Search reference or filename..."
                      value={searchTerm}
                      onChange={(event) =>
                        setSearchTerm(event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1050px] text-left">
                    <thead className="bg-slate-50">
                      <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <th className="px-5 py-4">Candidate reference</th>
                        <th className="px-5 py-4">Resume file</th>
                        <th className="px-5 py-4">Overall score</th>
                        <th className="px-5 py-4">Technical</th>
                        <th className="px-5 py-4">Review status</th>
                        <th className="px-5 py-4">Details</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {filteredCandidates.map((candidate) => (
                        <tr
                          key={candidate.id}
                          className="transition hover:bg-slate-50"
                        >
                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-slate-900">
                              {candidate.candidate_reference}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              Added {formatDate(candidate.created_at)}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <p className="max-w-[230px] truncate text-sm text-slate-700">
                              {candidate.file_name}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">
                                {candidate.overall_score.toFixed(1)}%
                              </span>

                              <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className="h-full rounded-full bg-emerald-600"
                                  style={{
                                    width: `${Math.max(
                                      0,
                                      Math.min(100, candidate.overall_score)
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <ScoreBar
                              score={candidate.technical_skills_score}
                            />
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge status={candidate.reviewStatus} />
                          </td>

                          <td className="px-5 py-4">
                            <button
                              onClick={() =>
                                setSelectedCandidate(candidate)
                              }
                              className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-900"
                            >
                              <Eye size={16} />
                              View
                            </button>
                          </td>
                        </tr>
                      ))}

                      {filteredCandidates.length === 0 && (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-5 py-10 text-center text-sm text-slate-500"
                          >
                            {candidates.length === 0
                              ? "No evaluation records are available for this screening yet."
                              : "No candidates match your search."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-slate-100 px-5 py-3">
                  <p className="text-xs text-slate-400">
                    Showing {filteredCandidates.length} of {candidates.length}{" "}
                    evaluation records. The API request is limited to 200
                    records.
                  </p>
                </div>
              </section>

              {/* PERFORMANCE CHARTS */}

              {candidates.length > 0 && (
                <section>
                  <div className="mb-4">
                    <h2 className="text-lg font-bold text-slate-900">
                      Performance Analytics
                    </h2>

                    <p className="text-sm text-slate-500">
                      Charts are generated from actual backend evaluation scores.
                    </p>
                  </div>

                  <div className="grid gap-5 xl:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <div className="mb-5 flex items-center gap-2">
                        <BarChart3
                          size={19}
                          className="text-emerald-700"
                        />

                        <div>
                          <h3 className="font-bold text-slate-900">
                            Candidate Score Comparison
                          </h3>

                          <p className="text-xs text-slate-500">
                            First six candidates returned by the API.
                          </p>
                        </div>
                      </div>

                      <div className="h-[320px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={barChartData}
                            margin={{
                              top: 10,
                              right: 10,
                              left: -18,
                              bottom: 5,
                            }}
                          >
                            <CartesianGrid
                              strokeDasharray="3 3"
                              vertical={false}
                            />

                            <XAxis
                              dataKey="category"
                              tick={{ fontSize: 10 }}
                              axisLine={false}
                              tickLine={false}
                            />

                            <YAxis
                              domain={[0, 100]}
                              tick={{ fontSize: 11 }}
                              axisLine={false}
                              tickLine={false}
                            />

                            <Tooltip />
                            <Legend
                              wrapperStyle={{ fontSize: "10px" }}
                            />

                            {comparisonCandidates.map((candidate, index) => (
                              <Bar
                                key={candidate.id}
                                dataKey={candidate.id}
                                name={candidate.candidate_reference}
                                fill={
                                  [
                                    "#059669",
                                    "#3b82f6",
                                    "#f59e0b",
                                    "#8b5cf6",
                                    "#0d9488",
                                    "#e11d48",
                                  ][index]
                                }
                                radius={[4, 4, 0, 0]}
                              />
                            ))}
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <div className="mb-5">
                        <h3 className="font-bold text-slate-900">
                          Top Candidate Score Analysis
                        </h3>

                        <p className="text-xs text-slate-500">
                          Two highest overall scores in this screening.
                        </p>
                      </div>

                      {topCandidates.length > 0 ? (
                        <div className="h-[320px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <RadarChart data={radarChartData}>
                              <PolarGrid />

                              <PolarAngleAxis
                                dataKey="category"
                                tick={{ fontSize: 10 }}
                              />

                              <PolarRadiusAxis
                                angle={30}
                                domain={[0, 100]}
                                tick={{ fontSize: 9 }}
                              />

                              {topCandidates.map((candidate, index) => (
                                <Radar
                                  key={candidate.id}
                                  name={candidate.candidate_reference}
                                  dataKey={candidate.id}
                                  stroke={
                                    index === 0 ? "#059669" : "#3b82f6"
                                  }
                                  fill={
                                    index === 0 ? "#059669" : "#3b82f6"
                                  }
                                  fillOpacity={0.2}
                                />
                              ))}

                              <Legend
                                wrapperStyle={{ fontSize: "11px" }}
                              />

                              <Tooltip />
                            </RadarChart>
                          </ResponsiveContainer>
                        </div>
                      ) : (
                        <p className="py-16 text-center text-sm text-slate-500">
                          No score data available.
                        </p>
                      )}
                    </div>
                  </div>
                </section>
              )}

              {/* REVIEW SUMMARY */}

              <section className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-lg font-bold text-slate-900">
                  Evidence & Review Summary
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Processing flags and warnings returned by the screening service.
                </p>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div className="rounded-lg bg-emerald-50 p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <CheckCircle2
                        size={19}
                        className="text-emerald-700"
                      />

                      <h3 className="text-sm font-bold text-emerald-900">
                        No review flag
                      </h3>
                    </div>

                    <p className="text-2xl font-bold text-emerald-900">
                      {candidatesWithoutReviewFlag}
                    </p>

                    <p className="mt-1 text-xs text-emerald-800">
                      Records where human_review_required is false.
                    </p>
                  </div>

                  <div className="rounded-lg bg-amber-50 p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <AlertCircle
                        size={19}
                        className="text-amber-700"
                      />

                      <h3 className="text-sm font-bold text-amber-900">
                        Human review required
                      </h3>
                    </div>

                    <p className="text-2xl font-bold text-amber-900">
                      {reviewRequired}
                    </p>

                    <p className="mt-1 text-xs text-amber-800">
                      Records flagged for additional human review.
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-5 text-slate-400">
                  AI-generated scores are decision-support information, not
                  final hiring decisions. Recruiters should review the
                  available evaluation information before making decisions.
                </p>
              </section>
            </>
          )}
        </div>
      </main>

      {/* CANDIDATE DETAILS MODAL */}

      {selectedCandidate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setSelectedCandidate(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Candidate screening details
                </p>

                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {selectedCandidate.candidate_reference}
                </h2>

                <p className="mt-1 break-all text-sm text-slate-500">
                  {selectedCandidate.file_name}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Job: {selectedCandidate.jobTitle}
                </p>
              </div>

              <button
                onClick={() => setSelectedCandidate(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-6 rounded-xl bg-emerald-50 p-5">
              <p className="text-sm font-medium text-emerald-800">
                Overall screening score
              </p>

              <p className="mt-1 text-4xl font-bold text-emerald-900">
                {selectedCandidate.overall_score.toFixed(1)}%
              </p>
            </div>

            <div className="mt-6">
              <h3 className="mb-4 font-bold text-slate-900">
                Score Breakdown
              </h3>

              <div className="space-y-4">
                {getScoreItems(selectedCandidate).map((item) => (
                  <div key={item.label}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-slate-600">
                        {item.label}
                      </span>

                      <span className="font-semibold text-slate-900">
                        {item.score.toFixed(1)}%
                      </span>
                    </div>

                    <ScoreBar score={item.score} />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <h3 className="mb-3 text-sm font-bold text-amber-800">
                  Security flags
                </h3>

                {selectedCandidate.security_flags.length > 0 ? (
                  <ul className="space-y-2">
                    {selectedCandidate.security_flags.map((item, index) => (
                      <li
                        key={`${item}-${index}`}
                        className="flex items-start gap-2 text-sm text-slate-600"
                      >
                        <AlertCircle
                          size={16}
                          className="mt-0.5 shrink-0 text-amber-600"
                        />

                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500">
                    No security flags returned.
                  </p>
                )}
              </div>

              <div>
                <h3 className="mb-3 text-sm font-bold text-amber-800">
                  Processing warnings
                </h3>

                {(selectedCandidate.processing_warnings || []).length > 0 ? (
                  <ul className="space-y-2">
                    {selectedCandidate.processing_warnings?.map(
                      (item, index) => (
                        <li
                          key={`${item}-${index}`}
                          className="flex items-start gap-2 text-sm text-slate-600"
                        >
                          <AlertCircle
                            size={16}
                            className="mt-0.5 shrink-0 text-amber-600"
                          />

                          {item}
                        </li>
                      )
                    )}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500">
                    No processing warnings returned.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6">
              <h3 className="mb-2 text-sm font-bold text-slate-900">
                Evaluation data
              </h3>

              <pre className="max-h-64 overflow-auto rounded-lg bg-slate-50 p-4 text-xs leading-5 text-slate-700">
                {JSON.stringify(
                  selectedCandidate.evaluation_data,
                  null,
                  2
                )}
              </pre>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <div>
                <p className="mb-1 text-xs text-slate-400">
                  Human review
                </p>

                <StatusBadge status={selectedCandidate.reviewStatus} />
              </div>

              <button
                onClick={() => setSelectedCandidate(null)}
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
