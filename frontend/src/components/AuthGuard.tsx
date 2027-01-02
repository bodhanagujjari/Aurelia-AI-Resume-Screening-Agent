
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getAccessToken } from "../lib/auth";

export default function AuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [authorizedPath, setAuthorizedPath] = useState<string | null>(
    null
  );

  useEffect(() => {
    // Login is a public route.
    if (pathname === "/login") {
      return;
    }

    // Every other route requires an access token.
    const token = getAccessToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    // Defer the state update to avoid synchronous effect updates.
    const timeoutId = window.setTimeout(() => {
      setAuthorizedPath(pathname);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [pathname, router]);

  // Always allow the login page.
  if (pathname === "/login") {
    return <>{children}</>;
  }

  // Hide protected content until authentication is checked.
  if (authorizedPath !== pathname) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm font-medium text-slate-600">
          Checking authentication...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
