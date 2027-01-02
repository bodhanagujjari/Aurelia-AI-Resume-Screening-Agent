
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  BrainCircuit,
  CheckCircle2,
  Globe,
  LockKeyhole,
  Save,
  ShieldCheck,
  UserRound,
  AlertCircle,
} from "lucide-react";
import Sidebar from "@/components/Sidebar";
import { getAccessToken, getCurrentUser } from "@/lib/auth";

interface ToggleProps {
  label: string;
  description: string;
  enabled: boolean;
  onChange: (value: boolean) => void;
}

interface Preferences {
  timezone: string;
  threshold: number;
  newApplications: boolean;
  screeningUpdates: boolean;
  weeklySummary: boolean;
  autoScreening: boolean;
  highlightMissingFields: boolean;
}

const STORAGE_KEY = "aurelia_user_preferences";

const defaultPreferences: Preferences = {
  timezone: "Asia/Kolkata",
  threshold: 70,
  newApplications: true,
  screeningUpdates: true,
  weeklySummary: false,
  autoScreening: true,
  highlightMissingFields: true,
};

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
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [accountActive, setAccountActive] = useState<boolean | null>(null);

  const [preferences, setPreferences] =
    useState<Preferences>(defaultPreferences);

  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      const token = getAccessToken();

      if (!token) {
        router.push("/login");
        return;
      }

      const user = getCurrentUser();

      if (!user) {
        router.push("/login");
        return;
      }

      setEmail(user.email);
      setRole(user.role);
      setAccountActive(user.is_active);

      try {
        const stored = localStorage.getItem(STORAGE_KEY);

        if (stored) {
          const parsed = JSON.parse(stored) as Partial<Preferences>;

          setPreferences({
            ...defaultPreferences,
            ...parsed,
          });
        }
      } catch {
        setError("Could not load saved browser preferences.");
      }

      setLoading(false);
    }, 0);

    return () => clearTimeout(timer);
  }, [router]);

  const updatePreference = useCallback(
    <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
      setPreferences((current) => ({
        ...current,
        [key]: value,
      }));

      setSaved(false);
      setError("");
    },
    []
  );

  const handleSave = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(preferences)
      );

      setSaved(true);
      setError("");
    } catch {
      setSaved(false);
      setError("Unable to save preferences in this browser.");
    }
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
              View your account information and manage personal preferences.
            </p>
          </div>

          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-sm text-slate-500">
                Loading account settings...
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* PROFILE */}

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-6 flex items-center gap-3">
                  <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                    <UserRound size={21} />
                  </div>

                  <div>
                    <h2 className="font-semibold text-slate-900">
                      Account information
                    </h2>

                    <p className="text-xs text-slate-500">
                      Information returned by the authentication service.
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-700">
                      Email address
                    </p>

                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                      {email || "Not available"}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-700">
                      Account role
                    </p>

                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm capitalize text-slate-700">
                      {role || "Not available"}
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 text-xs">
                  {accountActive ? (
                    <>
                      <CheckCircle2
                        size={16}
                        className="text-emerald-600"
                      />
                      <span className="font-medium text-emerald-700">
                        Account active
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertCircle
                        size={16}
                        className="text-amber-600"
                      />
                      <span className="font-medium text-amber-700">
                        Account inactive
                      </span>
                    </>
                  )}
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
                      Configure your personal display preferences.
                    </p>
                  </div>
                </div>

                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Time zone
                </label>

                <select
                  value={preferences.timezone}
                  onChange={(event) =>
                    updatePreference("timezone", event.target.value)
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-600 sm:max-w-md"
                >
                  <option value="Asia/Kolkata">
                    India Standard Time (IST)
                  </option>
                  <option value="UTC">
                    Coordinated Universal Time (UTC)
                  </option>
                  <option value="Europe/London">
                    London
                  </option>
                  <option value="America/New_York">
                    New York
                  </option>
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
                      Notification preferences
                    </h2>

                    <p className="text-xs text-slate-500">
                      Personal notification preferences.
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  <SettingToggle
                    label="New applications"
                    description="Preference for updates about new applications."
                    enabled={preferences.newApplications}
                    onChange={(value) =>
                      updatePreference("newApplications", value)
                    }
                  />

                  <SettingToggle
                    label="Screening updates"
                    description="Preference for updates when screening is completed."
                    enabled={preferences.screeningUpdates}
                    onChange={(value) =>
                      updatePreference("screeningUpdates", value)
                    }
                  />

                  <SettingToggle
                    label="Weekly summary"
                    description="Preference for a weekly recruitment summary."
                    enabled={preferences.weeklySummary}
                    onChange={(value) =>
                      updatePreference("weeklySummary", value)
                    }
                  />
                </div>
              </section>

              {/* AI PREFERENCES */}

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
                      Personal preferences for your workspace.
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  <SettingToggle
                    label="Automatic resume screening"
                    description="Personal preference for automatic resume processing."
                    enabled={preferences.autoScreening}
                    onChange={(value) =>
                      updatePreference("autoScreening", value)
                    }
                  />

                  <SettingToggle
                    label="Highlight missing information"
                    description="Preference for highlighting missing candidate information."
                    enabled={preferences.highlightMissingFields}
                    onChange={(value) =>
                      updatePreference("highlightMissingFields", value)
                    }
                  />
                </div>

                <div className="mt-5 border-t border-slate-100 pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <label className="text-sm font-semibold text-slate-800">
                      Preferred candidate match threshold
                    </label>

                    <span className="rounded-lg bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-800">
                      {preferences.threshold}%
                    </span>
                  </div>

                  <input
                    type="range"
                    min="40"
                    max="95"
                    step="5"
                    value={preferences.threshold}
                    onChange={(event) =>
                      updatePreference(
                        "threshold",
                        Number(event.target.value)
                      )
                    }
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
                      Candidate information is sensitive. Restrict access
                      to authorized recruitment team members and follow
                      your organization&apos;s data protection policies.
                    </p>

                    <div className="mt-4 flex items-center gap-2 text-xs font-medium text-emerald-700">
                      <ShieldCheck size={16} />
                      Secure workspace information
                    </div>
                  </div>
                </div>
              </section>

              {/* SAVE */}

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div
                  aria-live="polite"
                  className="flex items-center gap-2 text-sm text-emerald-700"
                >
                  {saved && (
                    <>
                      <CheckCircle2 size={17} />
                      Preferences saved in this browser.
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
                >
                  <Save size={17} />
                  Save preferences
                </button>
              </div>

              <p className="text-xs leading-5 text-slate-400">
                Account information comes from the backend authentication
                session. Personal preferences are stored locally in this
                browser and are not synchronized with the backend or other
                users. Notification and AI preferences do not change server
                processing behavior.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
