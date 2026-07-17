import { adminRequest } from "./adminClient";

export interface AdminDeveloperListItem {
  id: string;
  name: string;
  email: string;
  company: string;
  environment: string;
  liveEnabled: boolean;
  status: string;
  frozen: boolean;
  verificationStatus: string;
  createdAt: string;
}

export interface AdminDeveloperDetail extends AdminDeveloperListItem {
  hasTransactionPin: boolean;
  verificationNotes: string | null;
  singlePayoutLimit: number | null;
  dailyPayoutLimit: number | null;
  subAccountRefOps: string | null;
  subAccountRefVault: string | null;
  updatedAt: string;
}

export interface AdminDeveloperStats {
  customers: number;
  apps: number;
  activeApiKeys: number;
  activeWebhookSubscriptions: number;
  inboundCount: number;
  inboundVolume: number;
  payoutCount: number;
  payoutVolume: number;
}

export interface AdminDeveloperCustomerQuery {
  status?: string;
  kycReviewStatus?: string;
  q?: string;
  limit?: number;
}

export interface AdminDeveloperReviewPayload {
  approve: boolean;
  reason?: string;
}

export async function listAdminDevelopers(query: Record<string, string | number | undefined> = {}): Promise<AdminDeveloperListItem[]> {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, String(value));
    }
  });
  const suffix = params.toString() ? `?${params.toString()}` : "";
  return adminRequest<AdminDeveloperListItem[]>(`/v1/admin/developers${suffix}`);
}

export async function getAdminDeveloper(id: string): Promise<AdminDeveloperDetail> {
  return adminRequest<AdminDeveloperDetail>(`/v1/admin/developers/${id}`);
}

export async function getAdminDeveloperStats(id: string): Promise<AdminDeveloperStats> {
  return adminRequest<AdminDeveloperStats>(`/v1/admin/developers/${id}/stats`);
}

export async function getAdminDeveloperCustomers(id: string, query: AdminDeveloperCustomerQuery = {}): Promise<AdminDeveloperStats> {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, String(value));
    }
  });
  const suffix = params.toString() ? `?${params.toString()}` : "";
  return adminRequest<AdminDeveloperStats>(`/v1/admin/developers/${id}/customers${suffix}`);
}

export async function verifyAdminDeveloper(id: string, payload: AdminDeveloperReviewPayload): Promise<AdminDeveloperDetail> {
  return adminRequest<AdminDeveloperDetail>(`/v1/admin/developers/${id}/verify`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function approveAdminDeveloperKyc(id: string, payload: AdminDeveloperReviewPayload): Promise<AdminDeveloperDetail> {
  return adminRequest<AdminDeveloperDetail>(`/v1/admin/developers/${id}/approve-kyc`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function rejectAdminDeveloperKyc(id: string, payload: { reason: string }): Promise<AdminDeveloperDetail> {
  return adminRequest<AdminDeveloperDetail>(`/v1/admin/developers/${id}/reject-kyc`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function enableAdminDeveloperLive(id: string): Promise<AdminDeveloperDetail> {
  return adminRequest<AdminDeveloperDetail>(`/v1/admin/developers/${id}/enable-live`, {
    method: "POST",
  });
}

export async function getAdminDeveloperDocumentContent(documentId: string): Promise<Blob> {
  return adminRequest<Blob>(`/v1/admin/developers/kyc-documents/${documentId}/content`, {}, false);
}
