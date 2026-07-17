import { adminRequest } from "./adminClient";

export interface AdminAccountEvent {
  id: string;
  customerId: string;
  accountId: string;
  eventType: string;
  payload: Record<string, unknown>;
  actor: string | null;
  reason: string | null;
  environment: string;
  createdAt: string;
}

export interface AdminAccountReconstruction {
  customerId: string;
  fullName: string;
  status: string;
  accountAlias: string;
  environment: string;
  storedBalance: string;
  computedBalance: string;
  operationCount: number;
  balanced: boolean;
  events: AdminAccountEvent[];
}

export async function listAdminAccountEvents(customerId: string): Promise<AdminAccountEvent[]> {
  return adminRequest<AdminAccountEvent[]>(`/v1/admin/accounts/${customerId}/events`);
}

export async function reconstructAdminAccount(customerId: string): Promise<AdminAccountReconstruction> {
  return adminRequest<AdminAccountReconstruction>(`/v1/admin/accounts/${customerId}/reconstruct`, {
    method: "POST",
  });
}
