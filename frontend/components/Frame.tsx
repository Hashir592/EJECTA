"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
export default function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [user, setUser] = useState<{ role: string } | null>(null);
  useEffect(() => {
    fetch("/api/service/me", { cache: "no-store" })
      .then(async (r) => (r.ok ? await r.json() : null))
      .then(setUser)
      .catch(() => setUser(null));
  }, [path]);
  const links = [
    ["/", "Exhibition"],
    ["/atlas", "Atlas"],
    ["/studio", "Lab"],
    ["/notebook", "Notebook"],
    ["/metrics", "Metrics"],
    ["/methods", "Methods"],
  ];
  if (user?.role === "admin") links.push(["/admin", "Admin"]);
  return (
    <div className="paper">
      <a className="jump" href="#content">
        Skip to content
      </a>
      <header className="museum-header">
        <Link className="brand" href="/">
          EJECTA
        </Link>
        <nav>
          {links.map(([url, title]) => (
            <Link
              key={url}
              aria-current={path === url ? "page" : undefined}
              href={url}
            >
              {title}
            </Link>
          ))}
        </nav>
        {user ? (
          <button
            className="quiet"
            onClick={async () => {
              await fetch("/api/service/logout", { method: "POST" });
              location.assign("/");
            }}
          >
            Sign out
          </button>
        ) : (
          <Link className="quiet" href="/login">
            Sign in ↗
          </Link>
        )}
      </header>
      <main id="content" className="paper-main">
        {children}
      </main>
    </div>
  );
}
