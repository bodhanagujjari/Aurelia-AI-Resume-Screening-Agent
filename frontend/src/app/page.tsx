
import {
  Activity,
  Bell,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  Clock3,
  FileCheck2,
  FileText,
  LayoutDashboard,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  UploadCloud,
} from "lucide-react";

const stats = [
  {
    title: "Active job openings",
    value: "12",
    change: "+2 this month",
    icon: BriefcaseBusiness,
    color: "blue",
  },
  {
    title: "Resumes received",
    value: "284",
    change: "+18.4% this week",
    icon: Users,
    color: "violet",
  },
  {
    title: "Screening sessions",
    value: "18",
    change: "Across 12 roles",
    icon: Activity,
    color: "green",
  },
  {
    title: "Awaiting review",
    value: "09",
    change: "Requires HR attention",
    icon: Clock3,
    color: "amber",
  },
];

const screenings = [
  {
    id: "SCR-024",
    role: "Junior Data Analyst",
    candidates: 42,
    date: "Today, 10:42 AM",
    status: "Review needed",
    color: "amber",
  },
  {
    id: "SCR-023",
    role: "Python Developer",
    candidates: 36,
    date: "Today, 09:15 AM",
    status: "Completed",
    color: "green",
  },
  {
    id: "SCR-022",
    role: "Frontend Developer",
    candidates: 28,
    date: "Yesterday",
    status: "Completed",
    color: "green",
  },
  {
    id: "SCR-021",
    role: "Business Analyst",
    candidates: 19,
    date: "Yesterday",
    status: "In progress",
    color: "blue",
  },
];

const navigation = [
  { label: "Overview", icon: LayoutDashboard, href: "#overview", active: true },
  { label: "Job openings", icon: BriefcaseBusiness, href: "#jobs" },
  { label: "Screenings", icon: FileCheck2, href: "#screenings" },
  { label: "Candidates", icon: Users, href: "#candidates" },
  { label: "Reports", icon: FileText, href: "#reports" },
];

function StatusBadge({ status, color }: {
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
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${styles[color]}`}
    >
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-800">
      {/* SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-7">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <Sparkles size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Aurelia
            </h1>
            <p className="text-[11px] tracking-wide text-slate-400">
              AI RESUME SCREENING
            </p>
          </div>
        </div>

        <div className="px-5 pt-8">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <a
                  href={item.href}
                  key={item.label}
                  className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                    item.active
                      ? "bg-emerald-50 text-emerald-800"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <Icon size={19} />
                  {item.label}
                  {item.active && (
                    <span className="ml-auto h-5 w-1 rounded-full bg-emerald-700" />
                  )}
                </a>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto space-y-4 p-5">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck size={17} className="text-emerald-700" />
              Secure workspace
            </div>
            <p className="text-xs leading-5 text-slate-500">
              Candidate information should only be accessed by authorized
              recruiters.
            </p>
          </div>

          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-50">
            <Settings size={18} />
            Settings
          </button>

          <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
              HR
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">
                HR Administrator
              </p>
              <p className="text-xs text-slate-400">Recruitment team</p>
            </div>
            <ChevronDown size={16} className="text-slate-400" />
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="lg:pl-64">
        {/* TOPBAR */}
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur sm:px-8">
          <div>
            <p className="text-xs text-slate-400">Workspace / Overview</p>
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

        <main id="overview" className="mx-auto max-w-7xl space-y-8 p-5 sm:p-8">
          {/* PAGE HEADING */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="mb-2 text-sm text-slate-500">
                Wednesday, December 23, 2026
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Welcome back, HR Team
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Here&apos;s an overview of your recruitment activity.
              </p>
            </div>

            <a
              href="#jobs"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
            >
              <Plus size={18} />
              Create new job
            </a>
          </section>

          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Demo dashboard: all statistics and screening records shown here are
            sample data, not live candidate information.
          </div>

          {/* STATISTICS */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              const iconColors: Record<string, string> = {
                blue: "bg-blue-50 text-blue-700",
                violet: "bg-violet-50 text-violet-700",
                green: "bg-emerald-50 text-emerald-700",
                amber: "bg-amber-50 text-amber-700",
              };

              return (
                <div
                  key={stat.title}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <p className="text-sm font-medium text-slate-500">
                      {stat.title}
                    </p>
                    <div className={`rounded-lg p-2.5 ${iconColors[stat.color]}`}>
                      <Icon size={20} />
                    </div>
                  </div>

                  <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
                    {stat.value}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">{stat.change}</p>
                </div>
              );
            })}
          </section>

          {/* SCREENINGS AND ACTIONS */}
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
                    Overview of your latest screening sessions
                  </p>
                </div>
                <a
                  href="#screenings"
                  className="flex items-center gap-1 text-xs font-semibold text-emerald-700"
                >
                  View all <ChevronRight size={15} />
                </a>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Screening</th>
                      <th className="px-5 py-3 font-semibold">Resumes</th>
                      <th className="px-5 py-3 font-semibold">Updated</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {screenings.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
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
                          <button aria-label={`More options for ${item.id}`}>
                            <MoreHorizontal size={19} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* QUICK ACTIONS */}
            <div id="jobs" className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold text-slate-900">Quick actions</h3>
                <p className="mt-1 text-xs text-slate-400">
                  Manage your recruitment workflow
                </p>

                <a
                  href="#jobs"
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
                </a>

                <a
                  href="#upload-preview"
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
                      Prepare a screening batch
                    </span>
                  </span>
                  <ChevronRight size={17} className="text-slate-400" />
                </a>
              </div>

              <div
                id="upload-preview"
                className="rounded-xl bg-emerald-800 p-5 text-white shadow-sm"
              >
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

          {/* LOWER SECTION */}
          <section
            id="candidates"
            className="grid gap-6 md:grid-cols-2"
          >
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    Hiring pipeline
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Sample candidate distribution
                  </p>
                </div>
                <ChartNoAxesCombined size={20} className="text-emerald-700" />
              </div>

              <div className="mt-6 space-y-5">
                {[
                  { label: "Received", count: 284, width: "100%", color: "bg-slate-400" },
                  { label: "Screened", count: 196, width: "69%", color: "bg-blue-500" },
                  { label: "Shortlisted", count: 64, width: "23%", color: "bg-emerald-600" },
                  { label: "Awaiting review", count: 24, width: "9%", color: "bg-amber-500" },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="mb-2 flex justify-between text-xs">
                      <span className="text-slate-500">{item.label}</span>
                      <span className="font-semibold text-slate-800">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: item.width }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div id="reports" className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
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
                    <p className="text-sm font-medium">Screening reports</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Detailed candidate assessments
                    </p>
                  </div>
                  <FileCheck2 size={20} className="text-emerald-700" />
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-sm font-medium">Candidate comparison</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Compare skills and supporting evidence
                    </p>
                  </div>
                  <Users size={20} className="text-blue-700" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Export centre</p>
                    <p className="mt-1 text-xs text-slate-400">
                      PDF, DOCX, CSV and JSON
                    </p>
                  </div>
                  <ChevronRight size={18} className="text-slate-400" />
                </div>
              </div>
            </div>
          </section>

          <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
            Aurelia AI Resume Screening Agent · Recruiter workspace · Demo
            interface
          </footer>
        </main>
      </div>
    </div>
  );
}
