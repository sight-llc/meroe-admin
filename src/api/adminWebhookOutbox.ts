import { adminRequest } from "./adminClient";

export interface AdminWebhookOutboxEntry {
  id: string;
  subscriptionId: string;
  eventType: string;
  status: "PENDING" | "SENDING" | "DELIVERED" | "DEAD";
  attemptCount: number;
  nextRetryAt: string;
  createdAt: string;
}

export interface AdminWebhookReplayResult {
  requeued: number;
}

export async function listAdminDeadWebhookOutbox(limit = 100): Promise<AdminWebhookOutboxEntry[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  return adminRequest<AdminWebhookOutboxEntry[]>(`/v1/admin/webhook-outbox/dead?${params.toString()}`);
}

export async function replayAllAdminWebhookOutbox(): Promise<AdminWebhookReplayResult> {
  return adminRequest<AdminWebhookReplayResult>("/v1/admin/webhook-outbox/replay-all", {
    method: "POST",
  });
}
