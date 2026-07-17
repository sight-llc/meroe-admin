import { adminRequest } from "./adminClient";

export interface AdminJobStatus {
  name: string;
  intervalMs: number;
}

export interface AdminJobTriggerResult {
  [key: string]: unknown;
}

export async function listAdminJobsStatus(): Promise<AdminJobStatus[]> {
  return adminRequest<AdminJobStatus[]>("/v1/admin/jobs/status");
}

export async function triggerAdminJob(name: string): Promise<AdminJobTriggerResult> {
  return adminRequest<AdminJobTriggerResult>(`/v1/admin/jobs/${name}/trigger`, {
    method: "POST",
  });
}
