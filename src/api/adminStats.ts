import { adminRequest } from "./adminClient";

export interface AdminOverviewStats {
  developers: number;
  customers: number;
  virtualAccounts: number;
  inboundCount: number;
  inboundVolume: number;
  payoutCount: number;
  payoutVolume: number;
}

export interface AdminVolumePoint {
  date: string;
  inboundCount: number;
  inboundVolume: number;
  payoutCount: number;
  payoutVolume: number;
}

export interface AdminReconciliationStats {
  MATCHED: number;
  UNMATCHED: number;
  MISDIRECTED: number;
}

export interface AdminWebhookStats {
  pending: number;
  sending: number;
  delivered: number;
  dead: number;
  total: number;
}

export async function getAdminStatsOverview(environment?: string): Promise<AdminOverviewStats> {
  const params = environment ? `?environment=${encodeURIComponent(environment)}` : "";
  return adminRequest<AdminOverviewStats>(`/v1/admin/stats/overview${params}`);
}

export async function getAdminStatsVolume(days = 30, environment?: string): Promise<AdminVolumePoint[]> {
  const params = new URLSearchParams({ days: String(days) });
  if (environment) params.set("environment", environment);
  return adminRequest<AdminVolumePoint[]>(`/v1/admin/stats/volume?${params.toString()}`);
}

export async function getAdminStatsReconciliation(environment?: string): Promise<AdminReconciliationStats> {
  const params = environment ? `?environment=${encodeURIComponent(environment)}` : "";
  return adminRequest<AdminReconciliationStats>(`/v1/admin/stats/reconciliation${params}`);
}

export async function getAdminStatsWebhooks(): Promise<AdminWebhookStats> {
  return adminRequest<AdminWebhookStats>("/v1/admin/stats/webhooks");
}
