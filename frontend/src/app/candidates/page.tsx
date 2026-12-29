
"use client";

import Sidebar from "../../components/Sidebar";
import { useMemo, useState } from "react";
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Eye,
  FileCheck2,
  GraduationCap,
  Mail,
  MapPin,
  Search,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";

type CandidateStatus =
  | "Shortlisted"
  | "Under review"
  | "Not selected";

type StatusFilter = "All" | CandidateStatus;

interface Candidate {
  id: string;
  name: string;
  email: string;
  role: string;
  experience: string;
  location: string;
  education: string;
  skills: string[];
  matchScore: number;
  appliedDate: string;
  status: CandidateStatus;
}

const initialCandidates: Candidate[] = [
  {
    id: "CAN-001",
    name: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    role: "Python Developer",
    experience: "2 years",
    location: "Hyderabad",
    education: "B.Tech - Computer Science",
    skills: ["Python", "Django", "SQL", "REST API"],
    matchScore: 94,
    appliedDate: "Dec 24, 2026",
    status: "Shortlisted",
  },
  {
    id: "CAN-002",
    name: "Priya Reddy",
    email: "priya.reddy@example.com",
    role: "Junior Data Analyst",
    experience: "1 year",
    location: "Bengaluru",
    education: "B.Sc - Statistics",
    skills: ["Python", "SQL", "Power BI", "Excel"],
    matchScore: 89,
    appliedDate: "Dec 23, 2026",
    status: "Shortlisted",
  },
  {
    id: "CAN-003",
    name: "Rahul Verma",
    email: "rahul.verma@example.com",
    role: "Frontend Developer",
    experience: "2.5 years",
    location: "Hyderabad",
    education: "B.Tech - Information Technology",
    skills: ["React", "JavaScript", "HTML", "CSS"],
    matchScore: 86,
    appliedDate: "Dec 22, 2026",
    status: "Under review",
  },
  {
    id: "CAN-004",
    name: "Sneha Kumar",
    email: "sneha.kumar@example.com",
    role: "Machine Learning Intern",
    experience: "Fresher",
    location: "Chennai",
    education: "B.Tech - Artificial Intelligence",
    skills: ["Python", "Machine Learning", "TensorFlow", "Pandas"],
    matchScore: 92,
    appliedDate: "Dec 21, 2026",
    status: "Shortlisted",
  },
  {
    id: "CAN-005",
    name: "Arjun Patel",
    email: "arjun.patel@example.com",
    role: "Business Analyst",
    experience: "3 years",
    location: "Pune",
    education: "MBA - Business Analytics",
    skills: ["SQL", "Excel", "Power BI", "Communication"],
    matchScore: 71,
    appliedDate: "Dec 20, 2026",
    status: "Under review",
  },
  {
    id: "CAN-006",
    name: "Meera Nair",
    email: "meera.nair@example.com",
    role: "Python Developer",
    experience: "Fresher",
    location: "Kochi",
    education: "B.Tech - Computer Science",
    skills: ["Python", "Flask", "MySQL", "Git"],
    matchScore: 58,
    appliedDate: "Dec 19, 2026",
    status: "Not selected",
  },
  {
    id: "CAN-007",
    name: "Vikram Singh",
    email: "vikram.singh@example.com",
    role: "Frontend Developer",
    experience: "3 years",
    location: "Remote",
    education: "BCA - Computer Applications",
    skills: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
    matchScore: 96,
    appliedDate: "Dec 18, 2026",
    status: "Shortlisted",
  },
  {
    id: "CAN-008",
    name: "Ananya Rao",
    email: "ananya.rao@example.com",
    role: "Junior Data Analyst",
    experience: "1.5 years",
    location: "Hyderabad",
    education: "M.Sc - Data Science",
    skills: ["Python", "SQL", "Tableau", "Statistics"],
    matchScore: 78,
    appliedDate: "Dec 17, 2026",
    status: "Under review",
  },
];

const statusStyles: Record<CandidateStatus, string> = {
  Shortlisted: "bg-emerald-50 text-emerald-700",
  "Under review": "bg-amber-50 text-amber-700",
  "Not selected": "bg-rose-50 text-rose-700",
};

function MatchScore({ score }: { score: number }) {
  const color =
    score >= 85
      ? "bg-emerald-600"
      : score >= 70
        ? "bg-amber-500"
        : "bg-rose-500";

  const textColor =
    score >= 85
      ? "text-emerald-700"
      : score >= 70
        ? "text-amber-700"
        : "text-rose-700";

  return (
    <div className="min-w-[110px]">
      <div className={`mb-2 text-sm font-bold ${textColor}`}>
        {score}% match
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

export default function CandidatesPage() {
  const [candidates] = useState<Candidate[]>(initialCandidates);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("All");
  const [selectedCandidate, setSelectedCandidate] =
    useState<Candidate | null>(null);

  // SEARCH AND FILTER
  const filteredCandidates = useMemo(() => {
    return candidates.filter((candidate) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        candidate.name.toLowerCase().includes(search) ||
        candidate.email.toLowerCase().includes(search) ||
        candidate.role.toLowerCase().includes(search) ||
        candidate.skills.some((skill) =>
          skill.toLowerCase().includes(search)
        );

      const matchesStatus =
        statusFilter === "All" ||
        candidate.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [candidates, searchTerm, statusFilter]);

  // SUMMARY COUNTS
  const shortlisted = candidates.filter(
    (candidate) => candidate.status === "Shortlisted"
  ).length;

  const underReview = candidates.filter(
    (candidate) => candidate.status === "Under review"
  ).length;

  const averageScore = Math.round(
    candidates.reduce(
      (total, candidate) => total + candidate.matchScore,
      0
    ) / candidates.length
  );

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-800">

      {/* SHARED SIDEBAR */}
      <Sidebar activePath="/candidates" />

      {/* MAIN CONTENT */}
      <div className="lg:pl-64">

        {/* TOPBAR */}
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

          {/* PAGE HEADING */}
          <section>
            <p className="mb-2 text-sm text-slate-500">
              Recruitment workspace
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Candidates
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Review candidate profiles, skills and AI-powered match scores.
            </p>
          </section>

          {/* DEMO NOTICE */}
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Demo page: candidate profiles and AI match scores are sample
            data. No backend or live AI analysis is connected yet.
          </div>

          {/* SUMMARY CARDS */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Total candidates",
                value: candidates.length,
                note: "All candidate profiles",
                icon: Users,
                color: "bg-blue-50 text-blue-700",
              },
              {
                label: "Shortlisted",
                value: shortlisted,
                note: "Candidates selected for review",
                icon: Star,
                color: "bg-emerald-50 text-emerald-700",
              },
              {
                label: "Under review",
                value: underReview,
                note: "Awaiting recruiter decision",
                icon: FileCheck2,
                color: "bg-amber-50 text-amber-700",
              },
              {
                label: "Average AI match",
                value: `${averageScore}%`,
                note: "Across sample profiles",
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

          {/* CANDIDATE TABLE */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    All candidates
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Search and review candidate applications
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
                    onChange={(event) =>
                      setSearchTerm(event.target.value)
                    }
                    placeholder="Search name, role or skill..."
                    className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              {/* STATUS FILTERS */}
              <div className="mt-5 flex flex-wrap gap-2">
                {(
                  [
                    "All",
                    "Shortlisted",
                    "Under review",
                    "Not selected",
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

            {/* TABLE */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-5 py-4 font-semibold">
                      Candidate
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Applied role
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Experience
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      AI match score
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
                  {filteredCandidates.map((candidate) => (
                    <tr
                      key={candidate.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-800">
                            {candidate.name
                              .split(" ")
                              .map((part) => part[0])
                              .join("")}
                          </div>

                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              {candidate.name}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {candidate.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-700">
                          {candidate.role}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {candidate.id}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {candidate.experience}
                      </td>

                      <td className="px-5 py-4">
                        <MatchScore score={candidate.matchScore} />
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${statusStyles[candidate.status]}`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {candidate.status}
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
                          View profile
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredCandidates.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center">
                        <Users
                          size={30}
                          className="mx-auto text-slate-300"
                        />

                        <p className="mt-3 text-sm font-semibold text-slate-700">
                          No candidates found
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Try another name, skill, role or status.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-100 px-5 py-4">
              <p className="text-xs text-slate-400">
                Showing {filteredCandidates.length} of{" "}
                {candidates.length} sample candidates
              </p>
            </div>
          </section>

          {/* AI INFORMATION CARD */}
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
                  Skills and experience matching
                </p>
              </div>
            </div>

            <p className="mt-5 max-w-2xl text-sm leading-6 text-emerald-100">
              Candidate match scores are intended to help recruiters
              compare job requirements with candidate skills and
              experience. Always review the supporting evidence before
              making hiring decisions.
            </p>
          </section>

          <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
            Aurelia AI Resume Screening Agent · Recruiter workspace · Demo
            interface
          </footer>
        </main>
      </div>

      {/* CANDIDATE PROFILE MODAL */}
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
                  {selectedCandidate.id}
                </p>

                <h2
                  id="candidate-profile-title"
                  className="mt-2 text-xl font-bold text-slate-900"
                >
                  Candidate profile
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCandidate(null)}
                aria-label="Close profile"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            {/* PROFILE HEADER */}
            <div className="mt-6 flex items-center gap-4 rounded-xl bg-slate-50 p-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-800">
                {selectedCandidate.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")}
              </div>

              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-slate-900">
                  {selectedCandidate.name}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {selectedCandidate.role}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  {selectedCandidate.id}
                </p>
              </div>
            </div>

            {/* CONTACT AND EXPERIENCE */}
            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <Mail size={17} className="text-slate-400" />
                <div>
                  <p className="text-xs text-slate-400">
                    Email address
                  </p>

                  <p className="mt-1 text-sm font-medium text-slate-700">
                    {selectedCandidate.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <MapPin size={17} className="text-slate-400" />
                <div>
                  <p className="text-xs text-slate-400">Location</p>

                  <p className="mt-1 text-sm font-medium text-slate-700">
                    {selectedCandidate.location}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <BriefcaseBusiness
                  size={17}
                  className="text-slate-400"
                />
                <div>
                  <p className="text-xs text-slate-400">Experience</p>

                  <p className="mt-1 text-sm font-medium text-slate-700">
                    {selectedCandidate.experience}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <GraduationCap
                  size={17}
                  className="text-slate-400"
                />
                <div>
                  <p className="text-xs text-slate-400">Education</p>

                  <p className="mt-1 text-sm font-medium text-slate-700">
                    {selectedCandidate.education}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <CalendarDays
                  size={17}
                  className="text-slate-400"
                />
                <div>
                  <p className="text-xs text-slate-400">Applied date</p>

                  <p className="mt-1 text-sm font-medium text-slate-700">
                    {selectedCandidate.appliedDate}
                  </p>
                </div>
              </div>
            </div>

            {/* SKILLS */}
            <div className="mt-6">
              <h3 className="mb-3 text-sm font-semibold text-slate-800">
                Skills
              </h3>

              <div className="flex flex-wrap gap-2">
                {selectedCandidate.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* MATCH SCORE */}
            <div className="mt-6 rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles size={17} className="text-emerald-700" />

                  <p className="text-sm font-semibold text-slate-800">
                    AI match score
                  </p>
                </div>

                <p className="text-lg font-bold text-emerald-700">
                  {selectedCandidate.matchScore}%
                </p>
              </div>

              <MatchScore score={selectedCandidate.matchScore} />

              <p className="mt-3 text-xs leading-5 text-slate-400">
                Sample score for demonstration only. It is not a live
                AI-generated assessment.
              </p>
            </div>

            {/* STATUS */}
            <div className="mt-5 flex items-center justify-between">
              <span className="text-sm text-slate-500">
                Application status
              </span>

              <span
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${statusStyles[selectedCandidate.status]}`}
              >
                {selectedCandidate.status}
              </span>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCandidate(null)}
                className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                Close profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
