import { adminRequest, clearAdminSession, setStoredAdminSession, type AdminRole } from "./adminClient";

export interface AdminAuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresInSeconds: number;
  role: AdminRole;
}

export async function loginAdmin(email: string, password: string): Promise<AdminAuthResponse> {
  const payload = await adminRequest<AdminAuthResponse>("/v1/admin/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  }, false);
  setStoredAdminSession({
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
    role: payload.role,
    email,
  });
  return payload;
}

export async function refreshAdminSession(): Promise<AdminAuthResponse> {
  const payload = await adminRequest<AdminAuthResponse>("/v1/admin/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken: localStorage.getItem("nv_admin_refresh_token") }),
  }, false);
  setStoredAdminSession({
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
    role: payload.role,
    email: localStorage.getItem("nv_admin_email") || "admin",
  });
  return payload;
}

export async function logoutAdmin(): Promise<void> {
  try {
    const refreshToken = localStorage.getItem("nv_admin_refresh_token");
    if (refreshToken) {
      await adminRequest("/v1/admin/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      }, false);
    }
  } catch {
    // Authentication errors are ignored because logout is idempotent.
  } finally {
    clearAdminSession();
  }
}
