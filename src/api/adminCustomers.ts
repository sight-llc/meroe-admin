import { adminRequest } from "./adminClient";

export interface AdminCustomer {
  id: string;
  appId: string;
  externalRef: string;
  fullName: string;
  email: string;
  phone: string;
  bvnMasked: string;
  kycTier: string;
  kycReviewStatus: string;
  status: string;
  createdAt: string;
  virtualAccount: Record<string, unknown>;
}

export interface AdminCustomersQuery {
  developerId?: string;
  kycReviewStatus?: string;
  status?: string;
  environment?: string;
  q?: string;
  limit?: number;
}

export async function listAdminCustomers(query: AdminCustomersQuery = {}): Promise<AdminCustomer[]> {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, String(value));
    }
  });

  const suffix = params.toString() ? `?${params.toString()}` : "";
  return adminRequest<AdminCustomer[]>(`/v1/admin/customers${suffix}`);
}

export async function getAdminCustomer(id: string): Promise<AdminCustomer> {
  return adminRequest<AdminCustomer>(`/v1/admin/customers/${id}`);
}

export async function listAdminPendingKycCustomers(): Promise<AdminCustomer[]> {
  return adminRequest<AdminCustomer[]>("/v1/admin/customers/kyc-reviews");
}

export async function reviewAdminCustomerKyc(id: string, payload: { approve: boolean; tier?: string; reason?: string }): Promise<AdminCustomer> {
  return adminRequest<AdminCustomer>(`/v1/admin/customers/${id}/kyc-review`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
