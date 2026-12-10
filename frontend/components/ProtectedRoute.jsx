"use client";
// Lab 10 (TaskFlow): ProtectedRoute. Redirects to /login when there is no user, shows 403 for the wrong role.
// TaskFlow extension: a protected route. Not signed in -> redirect to /login.
// role="admin" also blocks normal users (the backend returns 403 to them anyway).
import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  if (loading || !user) return <p className="lead">Checking your access…</p>;
  if (role && user.role !== role) return <p role="alert">403 — this page is for {role}s only.</p>;
  return children;
}
