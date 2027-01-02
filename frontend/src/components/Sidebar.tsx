
import Link from "next/link";
import {
  BriefcaseBusiness,
  FileCheck2,
  FileText,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  ChevronDown,
  BarChart3,
} from "lucide-react";

interface SidebarProps {
  activePath: string;
}

const navigation = [
  { label: "Overview", icon: LayoutDashboard, href: "/" },
  { label: "Job openings", icon: BriefcaseBusiness, href: "/jobs" },
  { label: "Screenings", icon: FileCheck2, href: "/screenings" },
  { label: "Candidates", icon: Users, href: "/candidates" },
  { label: "Results & Comparison", icon: BarChart3, href: "/results" },
  { label: "Reports", icon: FileText, href: "/reports" },
];

export default function Sidebar({ activePath }: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
      {/* BRAND */}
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

      {/* NAVIGATION */}
      <div className="px-5 pt-8">
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          Workspace
        </p>

        <nav className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = activePath === item.href;

            return (
              <Link
                href={item.href}
                key={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon size={19} />
                {item.label}

                {isActive && (
                  <span className="ml-auto h-5 w-1 rounded-full bg-emerald-700" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* BOTTOM SECTION */}
      <div className="mt-auto space-y-4 p-5">
        <div className="rounded-xl bg-slate-50 p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck size={17} className="text-emerald-700" />
            Secure workspace
          </div>

          <p className="text-xs leading-5 text-slate-500">
            Candidate information should only be accessed by authorized recruiters.
          </p>
        </div>

        {/* SETTINGS LINK */}
        <Link
          href="/settings"
          aria-current={activePath === "/settings" ? "page" : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
            activePath === "/settings"
              ? "bg-emerald-50 text-emerald-800"
              : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <Settings size={18} />
          Settings

          {activePath === "/settings" && (
            <span className="ml-auto h-5 w-1 rounded-full bg-emerald-700" />
          )}
        </Link>

        {/* USER PROFILE */}
        <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
            HR
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800">
              HR Administrator
            </p>
            <p className="text-xs text-slate-400">
              Recruitment team
            </p>
          </div>

          <ChevronDown size={16} className="text-slate-400" />
        </div>
      </div>
    </aside>
  );
}
