// Iisang lugar para sa lahat ng tawag sa backend.
const BASE_URL = import.meta.env.VITE_API_URL || "/api";

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details; // { field: ["mensahe"] } mula sa Zod ng backend
  }
}

const request = async (method, path, body) => {
  const isForm = body instanceof FormData;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    credentials: "include", // ipadala ang httpOnly cookie (tg_token)
    headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
    // Sa FormData, HUWAG maglagay ng Content-Type: ang browser ang maglalagay ng boundary
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data.message || "Something went wrong. Please try again.",
      res.status,
      data.details,
    );
  }
  return data;
};

export const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  patch: (path, body) => request("PATCH", path, body),
  put: (path, body) => request("PUT", path, body),
  delete: (path) => request("DELETE", path),
};

// { q: "mint", page: 2, status: "" } → "?q=mint&page=2"
export const toQuery = (params = {}) => {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && v !== "",
  );
  return entries.length ? `?${new URLSearchParams(entries)}` : "";
};

// Unang error ng isang field, para sa ilalim ng input
export const fieldError = (error, field) => error?.details?.[field]?.[0];
