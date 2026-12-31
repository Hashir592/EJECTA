// Lab 11 + Lab 12: the browser calls FastAPI directly with fetch().
// The JWT from /token is kept in localStorage and sent as "Authorization: Bearer <token>".
// FastAPI's CORSMiddleware allows this because our origin (localhost:3000) is in allow_origins.

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const TOKEN_KEY = "ejecta_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Turns FastAPI's error body into one readable sentence.
// 422 errors have detail as an array of { msg }, other errors have detail as a string.
function errorMessage(payload) {
  if (typeof payload.detail === "string") return payload.detail;
  if (Array.isArray(payload.detail)) return payload.detail.map((x) => x.msg).join(". ");
  return "Request failed. Please retry.";
}

export async function api(path, init = {}) {
  const token = getToken();
  const headers = { "Content-Type": "application/json", ...init.headers };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}/${path}`, { ...init, headers });
  } catch {
    throw new Error("The laboratory service is unavailable. Please retry.");
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    // 401 = token missing or expired: forget it and send the user to log in.
    if (response.status === 401 && path !== "token") {
      clearToken();
      location.assign(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
    }
    throw new Error(errorMessage(payload));
  }
  return response.status === 204 ? null : response.json(); // 204 No Content has no body
}

export const classes = ["Altered material", "Free-crystal", "Juvenile", "Lithic"];
