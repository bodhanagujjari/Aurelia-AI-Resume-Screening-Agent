
"use client";

import { useState } from "react";
import {
  Bell,
  BrainCircuit,
  CheckCircle2,
  Globe,
  LockKeyhole,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";

interface ToggleProps {
  label: string;
  description: string;
  enabled: boolean;
  onChange: (value: boolean) => void;
}

function SettingToggle({
  label,
  description,
  enabled,
  onChange,
}: ToggleProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div>
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={label}
        onClick={() => onChange(!enabled)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          enabled ? "bg-emerald-700" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
            enabled ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const [name, setName] = useState("HR Administrator");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Recruitment Administrator");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [threshold, setThreshold] = useState(70);

  const [newApplications, setNewApplications] = useState(true);
  const [screeningUpdates, setScreeningUpdates] = useState(true);
  const [weeklySummary, setWeeklySummary] = useState(false);
  const [autoScreening, setAutoScreening] = useState(true);
  const [highlightMissingFields, setHighlightMissingFields] = useState(true);

  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar activePath="/settings" />

      <main className="min-h-screen lg:ml-64">
        <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">

          {/* PAGE HEADER */}
          <div className="mb-8">
            <p className="text-sm font-medium text-emerald-700">
              Workspace preferences
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Settings
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage your profile, notifications and AI screening preferences.
            </p>
          </div>

          <div className="space-y-6">

            {/* PROFILE */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                  <UserRound size={21} />
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900">
                    Profile information
                  </h2>
                  <p className="text-xs text-slate-500">
                    Manage your account details.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Full name
                  </label>

                  <input
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      setSaved(false);
                    }}
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                    placeholder="Enter your name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Email address
                  </label>

                  <input
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setSaved(false);
                    }}
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                    placeholder="name@company.com"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Role
                  </label>

                  <select
                    value={role}
                    onChange={(event) => {
                      setRole(event.target.value);
                      setSaved(false);
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-600"
                  >
                    <option>Recruitment Administrator</option>
                    <option>Recruiter</option>
                    <option>Hiring Manager</option>
                  </select>
                </div>
              </div>
            </section>

            {/* GENERAL PREFERENCES */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                  <Globe size={21} />
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900">
                    General preferences
                  </h2>
                  <p className="text-xs text-slate-500">
                    Configure your workspace preferences.
                  </p>
                </div>
              </div>

              <label className="mb-2 block text-sm font-medium text-slate-700">
                Time zone
              </label>

              <select
                value={timezone}
                onChange={(event) => {
                  setTimezone(event.target.value);
                  setSaved(false);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-600 sm:max-w-md"
              >
                <option value="Asia/Kolkata">India Standard Time (IST)</option>
                <option value="UTC">Coordinated Universal Time (UTC)</option>
                <option value="Europe/London">London</option>
                <option value="America/New_York">New York</option>
              </select>
            </section>

            {/* NOTIFICATIONS */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-2 flex items-center gap-3">
                <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                  <Bell size={21} />
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900">
                    Notifications
                  </h2>
                  <p className="text-xs text-slate-500">
                    Choose which updates you would like to receive.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                <SettingToggle
                  label="New applications"
                  description="Get notified when candidates apply for a job."
                  enabled={newApplications}
                  onChange={(value) => {
                    setNewApplications(value);
                    setSaved(false);
                  }}
                />

                <SettingToggle
                  label="Screening updates"
                  description="Get notified when resume screening is completed."
                  enabled={screeningUpdates}
                  onChange={(value) => {
                    setScreeningUpdates(value);
                    setSaved(false);
                  }}
                />

                <SettingToggle
                  label="Weekly summary"
                  description="Receive a summary of recruitment activity."
                  enabled={weeklySummary}
                  onChange={(value) => {
                    setWeeklySummary(value);
                    setSaved(false);
                  }}
                />
              </div>
            </section>

            {/* AI SCREENING */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-2 flex items-center gap-3">
                <div className="rounded-xl bg-purple-50 p-3 text-purple-700">
                  <BrainCircuit size={21} />
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900">
                    AI screening preferences
                  </h2>
                  <p className="text-xs text-slate-500">
                    Configure the screening preferences for your workspace.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                <SettingToggle
                  label="Automatic resume screening"
                  description="Allow uploaded resumes to be processed automatically."
                  enabled={autoScreening}
                  onChange={(value) => {
                    setAutoScreening(value);
                    setSaved(false);
                  }}
                />

                <SettingToggle
                  label="Highlight missing information"
                  description="Highlight missing skills and incomplete candidate details."
                  enabled={highlightMissingFields}
                  onChange={(value) => {
                    setHighlightMissingFields(value);
                    setSaved(false);
                  }}
                />
              </div>

              <div className="mt-5 border-t border-slate-100 pt-5">
                <div className="mb-3 flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-800">
                    Candidate match threshold
                  </label>

                  <span className="rounded-lg bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-800">
                    {threshold}%
                  </span>
                </div>

                <input
                  type="range"
                  min="40"
                  max="95"
                  step="5"
                  value={threshold}
                  onChange={(event) => {
                    setThreshold(Number(event.target.value));
                    setSaved(false);
                  }}
                  className="w-full accent-emerald-700"
                />

                <div className="mt-2 flex justify-between text-xs text-slate-400">
                  <span>40% - Lower match</span>
                  <span>95% - Higher match</span>
                </div>
              </div>
            </section>

            {/* SECURITY */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                  <LockKeyhole size={21} />
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900">
                    Security and privacy
                  </h2>

                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Candidate information is sensitive. Restrict access to
                    authorized recruitment team members and follow your
                    organization&apos;s data protection policies.
                  </p>

                  <div className="mt-4 flex items-center gap-2 text-xs font-medium text-emerald-700">
                    <ShieldCheck size={16} />
                    Secure workspace information
                  </div>
                </div>
              </div>
            </section>

            {/* SAVE BUTTON */}
            <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div
                aria-live="polite"
                className="flex items-center gap-2 text-sm text-emerald-700"
              >
                {saved && (
                  <>
                    <CheckCircle2 size={17} />
                    Demo preferences marked as saved.
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                <Save size={17} />
                Save changes
              </button>
            </div>

            <p className="text-xs leading-5 text-slate-400">
              Demo mode: these preferences are held in page state only. They
              will reset when the page is refreshed until backend storage is
              connected.
            </p>

          </div>
        </div>
      </main>
    </div>
  );
}
