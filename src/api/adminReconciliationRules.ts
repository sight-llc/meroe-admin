import { adminRequest } from "./adminClient";

export interface AdminReconciliationRule {
  id: string;
  name: string;
  priority: number;
  matchCriteria: Record<string, unknown>;
  action: string;
  enabled: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminReconciliationRulePayload {
  name: string;
  priority: number;
  matchCriteria: Record<string, unknown>;
  action: string;
  enabled: boolean;
}

export async function listAdminReconciliationRules(): Promise<AdminReconciliationRule[]> {
  return adminRequest<AdminReconciliationRule[]>("/v1/admin/reconciliation/rules");
}

export async function getAdminReconciliationRule(id: string): Promise<AdminReconciliationRule> {
  return adminRequest<AdminReconciliationRule>(`/v1/admin/reconciliation/rules/${id}`);
}

export async function createAdminReconciliationRule(payload: AdminReconciliationRulePayload): Promise<AdminReconciliationRule> {
  return adminRequest<AdminReconciliationRule>("/v1/admin/reconciliation/rules", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminReconciliationRule(id: string, payload: AdminReconciliationRulePayload): Promise<AdminReconciliationRule> {
  return adminRequest<AdminReconciliationRule>(`/v1/admin/reconciliation/rules/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminReconciliationRule(id: string): Promise<void> {
  await adminRequest(`/v1/admin/reconciliation/rules/${id}`, { method: "DELETE" });
}
