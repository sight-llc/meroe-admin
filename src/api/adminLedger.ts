import { adminRequest } from "./adminClient";

export interface AdminLedgerVerifyResult {
  ok: boolean;
  operationsChecked: number;
  transactionsChecked: number;
  firstBreak: {
    scope: string;
    lane: string;
    seq: number;
    reason: string;
  } | null;
}

export interface AdminLedgerDriftEntry {
  accountAlias: string;
  environment: string;
  storedBalance: string;
  computedBalance: string;
  drift: string;
}

export async function verifyAdminLedger(environment?: string): Promise<AdminLedgerVerifyResult> {
  const params = environment ? `?environment=${encodeURIComponent(environment)}` : "";
  return adminRequest<AdminLedgerVerifyResult>(`/v1/admin/ledger/verify${params}`);
}

export async function getAdminLedgerDriftReport(environment?: string): Promise<AdminLedgerDriftEntry[]> {
  const params = environment ? `?environment=${encodeURIComponent(environment)}` : "";
  return adminRequest<AdminLedgerDriftEntry[]>(`/v1/admin/ledger/drift-report${params}`);
}
