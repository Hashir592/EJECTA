import { NextRequest, NextResponse } from "next/server";
const root = process.env.API_URL || "http://127.0.0.1:8000";
type Context = { params: Promise<{ path: string[] }> };
async function relay(req: NextRequest, ctx: Context) {
  const parts = (await ctx.params).path;
  if (!parts.every((p) => /^[\w-]+$/.test(p)))
    return NextResponse.json({ detail: "Unknown route" }, { status: 404 });
  const endpoint = parts.join("/");
  const mutate = req.method !== "GET";
  const origin = req.headers.get("origin");
  if (mutate && origin && new URL(origin).host !== req.headers.get("host"))
    return NextResponse.json(
      { detail: "Invalid request origin" },
      { status: 403 },
    );
  if (endpoint === "logout" && req.method === "POST") {
    const res = NextResponse.json({ ok: true });
    res.cookies.delete("ejecta_session");
    return res;
  }
  if (
    ![
      "register",
      "token",
      "me",
      "predict",
      "metrics",
      "history",
      "notes",
      "admin",
    ].includes(parts[0])
  )
    return NextResponse.json({ detail: "Unknown route" }, { status: 404 });
  const token = req.cookies.get("ejecta_session")?.value;
  const headers = new Headers();
  if (token) headers.set("authorization", "Bearer " + token);
  headers.set(
    "content-type",
    req.headers.get("content-type") || "application/json",
  );
  try {
    const api = await fetch(root + "/" + endpoint + req.nextUrl.search, {
      method: req.method,
      headers,
      cache: "no-store",
      body: mutate ? await req.text() : undefined,
      signal: AbortSignal.timeout(20000),
    });
    if (endpoint === "token" && api.ok) {
      const data = await api.json();
      const response = NextResponse.json({
        email: data.email,
        role: data.role,
      });
      response.cookies.set("ejecta_session", data.access_token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure:
          req.nextUrl.protocol === "https:" ||
          req.headers.get("x-forwarded-proto") === "https",
        maxAge: 1800,
      });
      return response;
    }
    const response = new NextResponse(
      api.status === 204 ? null : await api.text(),
      {
        status: api.status,
        headers: {
          "content-type": "application/json",
          "cache-control": "no-store",
        },
      },
    );
    if (api.status === 401) response.cookies.delete("ejecta_session");
    return response;
  } catch {
    return NextResponse.json(
      { detail: "The laboratory service is unavailable. Please retry." },
      { status: 503 },
    );
  }
}
export { relay as GET, relay as POST, relay as PUT, relay as DELETE };
