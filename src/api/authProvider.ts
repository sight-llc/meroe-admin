import type { AuthProvider } from "@refinedev/core";
import { loginAdmin, logoutAdmin } from "./adminAuth";
import { ADMIN_ACCESS_TOKEN_KEY, ADMIN_EMAIL_KEY, ADMIN_ROLE_KEY } from "./adminClient";

export const authProvider: AuthProvider = {
  login: async ({ email, password }) => {
    try {
      await loginAdmin(email, password);
      return { success: true, redirectTo: "/" };
    } catch (error) {
      return {
        success: false,
        error: {
          name: "Login failed",
          message: error instanceof Error ? error.message : "Invalid email or password",
        },
      };
    }
  },

  logout: async () => {
    await logoutAdmin();
    return { success: true, redirectTo: "/login" };
  },

  check: async () => {
    const token = localStorage.getItem(ADMIN_ACCESS_TOKEN_KEY);
    if (token) return { authenticated: true };
    return { authenticated: false, redirectTo: "/login" };
  },

  onError: async (error) => {
    if (error?.status === 401) {
      return { logout: true, redirectTo: "/login" };
    }
    return { error };
  },

  getIdentity: async () => {
    const email = localStorage.getItem(ADMIN_EMAIL_KEY);
    const role = localStorage.getItem(ADMIN_ROLE_KEY);
    if (!email) return null;
    return { id: "admin", name: "Platform Admin", email, avatar: undefined, role };
  },
};
