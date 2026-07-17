import { adminRequest } from "./adminClient";

export interface AdminAuditEntry {
  id: string;
  actorAdminId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdminAuditQuery {
  actorAdminId?: string;
  action?: string;
  targetType?: string;
  limit?: number;
}

export async function listAdminAuditLog(query: AdminAuditQuery = {}): Promise<AdminAuditEntry[]> {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, String(value));
    }
  });
  const suffix = params.toString() ? `?${params.toString()}` : "";
  return adminRequest<AdminAuditEntry[]>(`/v1/admin/audit-log${suffix}`);
}
