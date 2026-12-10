"use client";
// Site header + nav. Lab 10: useAuth() context; Lab 11: conditional rendering (Admin link only for admins).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
export default function Frame({ children }) {
  const path = usePathname();
  const { user, logout } = useAuth(); // read from AuthContext, no prop drilling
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
            <Link key={url} aria-current={path === url ? "page" : undefined} href={url}>
              {title}
            </Link>
          ))}
        </nav>
        {user ? (
          <button className="quiet" onClick={logout}>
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
