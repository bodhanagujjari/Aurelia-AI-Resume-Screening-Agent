
"use client";

import Sidebar from "../../components/Sidebar";
import { useMemo, useState, type FormEvent } from "react";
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
} from "lucide-react";

type JobStatus = "Open" | "Paused" | "Closed";
type StatusFilter = "All" | JobStatus;

interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  applicants: number;
  posted: string;
  status: JobStatus;
}

const initialJobs: Job[] = [
  {
    id: "JOB-001",
    title: "Junior Data Analyst",
    department: "Data & Analytics",
    location: "Hyderabad",
    employmentType: "Full-time",
    applicants: 42,
    posted: "Dec 24, 2026",
    status: "Open",
  },
  {
    id: "JOB-002",
    title: "Python Developer",
    department: "Engineering",
    location: "Bengaluru",
    employmentType: "Full-time",
    applicants: 36,
    posted: "Dec 22, 2026",
    status: "Open",
  },
  {
    id: "JOB-003",
    title: "Frontend Developer",
    department: "Engineering",
    location: "Remote",
    employmentType: "Full-time",
    applicants: 28,
    posted: "Dec 20, 2026",
    status: "Open",
  },
  {
    id: "JOB-004",
    title: "Business Analyst",
    department: "Business",
    location: "Hyderabad",
    employmentType: "Contract",
    applicants: 19,
    posted: "Dec 18, 2026",
    status: "Paused",
  },
  {
    id: "JOB-005",
    title: "Machine Learning Intern",
    department: "AI & ML",
    location: "Remote",
    employmentType: "Internship",
    applicants: 54,
    posted: "Dec 15, 2026",
    status: "Closed",
  },
];

const statusStyles: Record<JobStatus, string> = {
  Open: "bg-emerald-50 text-emerald-700",
  Paused: "bg-amber-50 text-amber-700",
  Closed: "bg-slate-100 text-slate-600",
};

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // SEARCH AND FILTER
  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        job.title.toLowerCase().includes(search) ||
        job.department.toLowerCase().includes(search) ||
        job.location.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "All" || job.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [jobs, searchTerm, statusFilter]);

  // SUMMARY COUNTS
  const openJobs = jobs.filter(
    (job) => job.status === "Open"
  ).length;

  const pausedJobs = jobs.filter(
    (job) => job.status === "Paused"
  ).length;

  const totalApplicants = jobs.reduce(
    (total, job) => total + job.applicants,
    0
  );

  // CREATE NEW JOB
  function handleCreateJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    const title = String(formData.get("title") ?? "").trim();
    const department = String(
      formData.get("department") ?? ""
    ).trim();
    const location = String(
      formData.get("location") ?? ""
    ).trim();

    const employmentType = String(
      formData.get("employmentType") ?? "Full-time"
    );

    if (!title || !department || !location) {
      return;
    }

    const newJob: Job = {
      id: `JOB-${String(Date.now()).slice(-5)}`,
      title,
      department,
      location,
      employmentType,
      applicants: 0,
      posted: "Just now",
      status: "Open",
    };

    setJobs((currentJobs) => [newJob, ...currentJobs]);
    setStatusFilter("All");
    setSearchTerm("");
    form.reset();
    setIsModalOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-800">

      {/* SHARED SIDEBAR */}
      <Sidebar activePath="/jobs" />

      {/* MAIN CONTENT */}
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

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
            >
              <Plus size={18} />
              Add new job
            </button>
          </section>

          {/* DEMO NOTICE */}
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Demo page: job records are sample data and new jobs are stored
            temporarily in the browser session. No backend is connected yet.
          </div>

          {/* SUMMARY CARDS */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Total openings",
                value: jobs.length,
                note: "All job records",
                icon: BriefcaseBusiness,
                color: "bg-blue-50 text-blue-700",
              },
              {
                label: "Open positions",
                value: openJobs,
                note: "Accepting applications",
                icon: Users,
                color: "bg-emerald-50 text-emerald-700",
              },
              {
                label: "Total applicants",
                value: totalApplicants,
                note: "Across all job records",
                icon: FileCheck2,
                color: "bg-violet-50 text-violet-700",
              },
              {
                label: "Paused positions",
                value: pausedJobs,
                note: "Temporarily on hold",
                icon: CalendarDays,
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

          {/* JOB LIST */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    All job postings
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    View and manage your available positions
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
                    placeholder="Search jobs, department..."
                    className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              {/* STATUS FILTERS */}
              <div className="mt-5 flex flex-wrap gap-2">
                {(
                  ["All", "Open", "Paused", "Closed"] as StatusFilter[]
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
                    {filter === "All" ? "All jobs" : filter}
                  </button>
                ))}
              </div>
            </div>

            {/* JOB TABLE */}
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
                      Applicants
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Posted
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredJobs.map((job) => (
                    <tr
                      key={job.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-800">
                          {job.title}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {job.id} · {job.department}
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
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                          <Users
                            size={15}
                            className="text-slate-400"
                          />
                          {job.applicants}
                        </div>
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500">
                        {job.posted}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${statusStyles[job.status]}`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {job.status}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {filteredJobs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center">
                        <BriefcaseBusiness
                          size={30}
                          className="mx-auto text-slate-300"
                        />

                        <p className="mt-3 text-sm font-semibold text-slate-700">
                          No jobs found
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Try another search term or status filter.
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
            Aurelia AI Resume Screening Agent · Recruiter workspace · Demo
            interface
          </footer>
        </main>
      </div>

      {/* ADD JOB MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-job-title"
            className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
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
                  Enter the basic details for this opening.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close form"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateJob} className="space-y-4">
              <div>
                <label
                  htmlFor="job-title"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Job title
                </label>

                <input
                  id="job-title"
                  name="title"
                  required
                  placeholder="e.g. Software Engineer"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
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
                  required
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
                    required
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

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
                >
                  <Plus size={17} />
                  Create job
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
