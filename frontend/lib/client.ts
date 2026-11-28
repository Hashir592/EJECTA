export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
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
          ? payload.detail.map((x: { msg: string }) => x.msg).join(". ")
          : "Request failed. Please retry.",
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
export type Prediction = {
  id: string;
  specimen_id: string;
  prediction: string;
  expert_label: string;
  references: Record<string,string>;
  probabilities: Record<string, number>;
  model_version: string;
  created_at: string;
  guess?: string;
};
export const classes = [
  "Altered material",
  "Free-crystal",
  "Juvenile",
  "Lithic",
];
