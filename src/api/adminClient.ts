export type AdminRole = "VIEWER" | "OPERATOR" | "APPROVER" | "SUPER_ADMIN";

export const ADMIN_ACCESS_TOKEN_KEY = "nv_admin_access_token";
export const ADMIN_REFRESH_TOKEN_KEY = "nv_admin_refresh_token";
export const ADMIN_ROLE_KEY = "nv_admin_role";
export const ADMIN_EMAIL_KEY = "nv_admin_email";

const ROLE_HIERARCHY: AdminRole[] = ["VIEWER", "OPERATOR", "APPROVER", "SUPER_ADMIN"];

const DEFAULT_BASE_URL = "https://meroe.ddns.net";

/**
 * In development, use an empty string so requests go through
 * Vite's dev proxy (bypassing CORS entirely). The proxy is
 * configured in vite.config.ts to forward /v1/* to the real backend.
 *
 * In production, VITE_ADMIN_API_BASE_URL can be set at build time,
 * otherwise falls back to DEFAULT_BASE_URL.
 */
export const ADMIN_API_BASE_URL = import.meta.env.DEV
  ? ""
  : import.meta.env.VITE_ADMIN_API_BASE_URL || DEFAULT_BASE_URL;

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function setStoredAdminSession(payload: {
  accessToken: string;
  refreshToken: string;
  role: AdminRole;
  email: string;
}) {
  localStorage.setItem(ADMIN_ACCESS_TOKEN_KEY, payload.accessToken);
  localStorage.setItem(ADMIN_REFRESH_TOKEN_KEY, payload.refreshToken);
  localStorage.setItem(ADMIN_ROLE_KEY, payload.role);
  localStorage.setItem(ADMIN_EMAIL_KEY, payload.email);
}

export function clearAdminSession() {
  localStorage.removeItem(ADMIN_ACCESS_TOKEN_KEY);
  localStorage.removeItem(ADMIN_REFRESH_TOKEN_KEY);
  localStorage.removeItem(ADMIN_ROLE_KEY);
  localStorage.removeItem(ADMIN_EMAIL_KEY);
  window.dispatchEvent(new Event("nv-admin-auth-changed"));
}

export function getStoredAdminRole(): AdminRole | null {
  return (localStorage.getItem(ADMIN_ROLE_KEY) as AdminRole | null) ?? null;
}

export function getStoredAdminEmail(): string | null {
  return localStorage.getItem(ADMIN_EMAIL_KEY);
}

export function hasAdminRole(requiredRole: AdminRole, role?: AdminRole | null): boolean {
  if (!role) return false;
  const currentIndex = ROLE_HIERARCHY.indexOf(role);
  const requiredIndex = ROLE_HIERARCHY.indexOf(requiredRole);
  return currentIndex >= requiredIndex;
}

async function parseResponseBody(response: Response) {
  const contentType = response.headers.get("content-type") || "";
  const text = await response.text();
  if (!text) return null;
  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return text;
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem(ADMIN_REFRESH_TOKEN_KEY);
  if (!refreshToken) return null;

  try {
    const response = await fetch(`${ADMIN_API_BASE_URL}/v1/admin/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      throw new Error("Refresh failed");
    }

    const payload = (await response.json()) as {
      accessToken: string;
      refreshToken: string;
      role: AdminRole;
      tokenType: string;
      expiresInSeconds: number;
    };

    setStoredAdminSession({
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
      role: payload.role,
      email: getStoredAdminEmail() || "admin",
    });
    return payload.accessToken;
  } catch {
    clearAdminSession();
    return null;
  }
}

export async function adminRequest<T = unknown>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers || {});
  if (!headers.has("Authorization")) {
    const accessToken = localStorage.getItem(ADMIN_ACCESS_TOKEN_KEY);
    if (accessToken) {
      headers.set("Authorization", `Bearer ${accessToken}`);
    }
  }
  if (headers.has("X-App-Id")) {
    headers.delete("X-App-Id");
  }
  if (!headers.has("Content-Type") && init.body && typeof init.body === "string" && !init.body.startsWith("@")) {
    headers.set("Content-Type", "application/json");
  }

  const requestInit: RequestInit = {
    ...init,
    headers,
  };

  let response = await fetch(`${ADMIN_API_BASE_URL}${path}`, requestInit);

  if (response.status === 401 && retry) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      headers.set("Authorization", `Bearer ${refreshedToken}`);
      response = await fetch(`${ADMIN_API_BASE_URL}${path}`, { ...requestInit, headers });
    }
  }

  if (!response.ok) {
    const details = await parseResponseBody(response);
    throw new ApiError(response.statusText || "Request failed", response.status, details);
  }

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json") || contentType.includes("text/plain")) {
    const payload = await parseResponseBody(response);
    return payload as T;
  }
  if (contentType.includes("application/octet-stream") || contentType.includes("image/") || contentType.includes("application/pdf")) {
    return response.blob() as T;
  }

  return (await response.text()) as T;
}
