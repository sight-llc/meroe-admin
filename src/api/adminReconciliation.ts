import { adminRequest } from "./adminClient";

export interface AdminReconciliationUnmatchedEntry {
  reconResultId: string;
  inboundPaymentId: string;
  customerId: string;
  outcome: string;
  notes: string | null;
  amount: number;
  senderName: string;
  senderAccount: string;
  senderBank: string;
  occurredAt: string;
  developerId: string;
  environment: string;
}

export interface AdminMisdirectedPayment {
  id: string;
  inboundPaymentId: string;
  receivedByCustomerId: string;
  receivedByAccountId: string;
  flagReason: string;
  confidenceScore: number;
  resolutionStatus: string;
  notes: string | null;
  amount: number;
  senderName: string;
  senderAccount: string;
  senderBank: string;
  occurredAt: string;
  environment: string;
}

export interface AdminResolveMisdirectedPayload {
  customerId?: string;
}

export interface AdminResolveMisdirectedResult {
  misdirectedPaymentId: string;
  result: string;
}

export async function listAdminReconciliationUnmatched(environment: string, limit = 100): Promise<AdminReconciliationUnmatchedEntry[]> {
  const params = new URLSearchParams({ environment, limit: String(limit) });
  return adminRequest<AdminReconciliationUnmatchedEntry[]>(`/v1/admin/reconciliation/unmatched?${params.toString()}`);
}

export async function listAdminReconciliationMisdirected(environment: string, status?: string, limit = 100): Promise<AdminMisdirectedPayment[]> {
  const params = new URLSearchParams({ environment, limit: String(limit) });
  if (status) params.set("status", status);
  return adminRequest<AdminMisdirectedPayment[]>(`/v1/admin/reconciliation/misdirected?${params.toString()}`);
}

export async function resolveAdminMisdirectedPayment(id: string, payload: AdminResolveMisdirectedPayload = {}): Promise<AdminResolveMisdirectedResult> {
  return adminRequest<AdminResolveMisdirectedResult>(`/v1/admin/reconciliation/${id}/resolve`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
