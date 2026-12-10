export async function api(path, init = {}) {
  const response = await fetch("/api/service/" + path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    if (response.status === 401 && !["register", "token"].includes(path)) {
      location.assign(
        "/login?next=" +
          encodeURIComponent(location.pathname + location.search),
      );
    }
    throw new Error(
      typeof payload.detail === "string"
        ? payload.detail
        : Array.isArray(payload.detail)
          ? payload.detail.map((x) => x.msg).join(". ")
          : "Request failed. Please retry.",
    );
  }
  return response.status === 204 ? undefined : response.json();
}
export const classes = [
  "Altered material",
  "Free-crystal",
  "Juvenile",
  "Lithic",
];
