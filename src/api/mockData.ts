/**
 * NombaVault Admin — Mock Data Layer
 * ===================================
 * All mock data lives here. When the real API is ready:
 *   1. Delete the mock return in each function
 *   2. Uncomment the fetch() call
 *   3. Done — no other files change.
 *
 * Base URL when real API is ready: https://api.nombavault.dev/v1/admin
 */

const BASE_URL = "https://api.nombavault.dev/v1/admin";

// ─── Helper ───────────────────────────────────────────────────────────────────
function getAuthHeader() {
  const token = localStorage.getItem("nv_admin_token");
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PlatformStats {
  totalDevelopers: number;
  activeDevelopers: number;
  totalCustomers: number;
  totalVolumeNGN: number;
  reconciledToday: number;
  pendingMisdirected: number;
  ledgerHealthStatus: "HEALTHY" | "DEGRADED" | "CRITICAL";
  volumeChart: { date: string; volume: number; transactions: number }[];
}

export interface Developer {
  id: string;
  email: string;
  businessName: string;
  kycStatus: "PENDING" | "APPROVED" | "REJECTED";
  environment: "SANDBOX" | "LIVE";
  createdAt: string;
  totalCustomers: number;
  totalVolume: number;
  status: "ACTIVE" | "SUSPENDED";
}

export interface Customer {
  id: string;
  developerId: string;
  developerName: string;
  fullName: string;
  email: string;
  kycTier: "TIER_0" | "TIER_1" | "TIER_2";
  accountStatus: "ACTIVE" | "SUSPENDED" | "CLOSED" | "CLOSING";
  nuban: string;
  balance: number;
  createdAt: string;
}

export interface ReconciliationEntry {
  id: string;
  customerId: string;
  customerName: string;
  amount: number;
  status: "MATCHED" | "UNMATCHED" | "MISDIRECTED" | "DUPLICATE";
  senderName: string;
  senderBank: string;
  flagReason: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface LedgerHealth {
  status: "PASS" | "FAIL";
  totalOperations: number;
  verifiedChain: number;
  brokenLinks: number;
  lastVerifiedAt: string;
  driftReport: { accountAlias: string; expectedBalance: number; actualBalance: number; drift: number }[];
}

export interface SystemJob {
  id: string;
  name: string;
  schedule: string;
  lastRunAt: string;
  nextRunAt: string;
  status: "RUNNING" | "IDLE" | "FAILED";
}

export interface DeadLetterEntry {
  id: string;
  eventType: string;
  developerId: string;
  callbackUrl: string;
  attempts: number;
  failedAt: string;
  payload: string;
}

export interface AuditLogEntry {
  id: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  payload: Record<string, unknown>;
  createdAt: string;
  ipAddress: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_PLATFORM_STATS: PlatformStats = {
  totalDevelopers: 48,
  activeDevelopers: 31,
  totalCustomers: 12847,
  totalVolumeNGN: 4_820_000_000,
  reconciledToday: 2341,
  pendingMisdirected: 7,
  ledgerHealthStatus: "HEALTHY",
  volumeChart: [
    { date: "Jun 14", volume: 320_000_000, transactions: 1820 },
    { date: "Jun 15", volume: 480_000_000, transactions: 2341 },
    { date: "Jun 16", volume: 390_000_000, transactions: 1990 },
    { date: "Jun 17", volume: 510_000_000, transactions: 2710 },
    { date: "Jun 18", volume: 620_000_000, transactions: 3100 },
    { date: "Jun 19", volume: 730_000_000, transactions: 3540 },
    { date: "Jun 20", volume: 820_000_000, transactions: 3891 },
  ],
};

const MOCK_DEVELOPERS: Developer[] = [
  { id: "dev_001", email: "cto@payswift.io", businessName: "PaySwift", kycStatus: "APPROVED", environment: "LIVE", createdAt: "2026-05-10T09:00:00Z", totalCustomers: 4200, totalVolume: 2_100_000_000, status: "ACTIVE" },
  { id: "dev_002", email: "eng@kudi.app", businessName: "Kudi Technologies", kycStatus: "APPROVED", environment: "LIVE", createdAt: "2026-05-14T11:30:00Z", totalCustomers: 3100, totalVolume: 1_400_000_000, status: "ACTIVE" },
  { id: "dev_003", email: "dev@neobank.ng", businessName: "NeoBank NG", kycStatus: "PENDING", environment: "SANDBOX", createdAt: "2026-06-01T08:00:00Z", totalCustomers: 0, totalVolume: 0, status: "ACTIVE" },
  { id: "dev_004", email: "api@fluxpay.co", businessName: "FluxPay", kycStatus: "PENDING", environment: "SANDBOX", createdAt: "2026-06-12T14:00:00Z", totalCustomers: 0, totalVolume: 0, status: "ACTIVE" },
  { id: "dev_005", email: "tech@vault9.ng", businessName: "Vault9", kycStatus: "REJECTED", environment: "SANDBOX", createdAt: "2026-05-20T10:00:00Z", totalCustomers: 0, totalVolume: 0, status: "SUSPENDED" },
  { id: "dev_006", email: "hello@remitly.ng", businessName: "Remitly NG", kycStatus: "APPROVED", environment: "LIVE", createdAt: "2026-05-22T09:15:00Z", totalCustomers: 1847, totalVolume: 890_000_000, status: "ACTIVE" },
  { id: "dev_007", email: "build@savingspal.app", businessName: "SavingsPal", kycStatus: "PENDING", environment: "SANDBOX", createdAt: "2026-06-15T16:00:00Z", totalCustomers: 0, totalVolume: 0, status: "ACTIVE" },
  { id: "dev_008", email: "infra@fundly.africa", businessName: "Fundly Africa", kycStatus: "APPROVED", environment: "LIVE", createdAt: "2026-05-28T13:00:00Z", totalCustomers: 3700, totalVolume: 430_000_000, status: "ACTIVE" },
];

const MOCK_CUSTOMERS: Customer[] = [
  { id: "cus_001", developerId: "dev_001", developerName: "PaySwift", fullName: "Amara Okafor", email: "amara@email.com", kycTier: "TIER_2", accountStatus: "ACTIVE", nuban: "0123456789", balance: 850_000, createdAt: "2026-05-15T10:00:00Z" },
  { id: "cus_002", developerId: "dev_001", developerName: "PaySwift", fullName: "Chidi Nwosu", email: "chidi@email.com", kycTier: "TIER_1", accountStatus: "ACTIVE", nuban: "0234567890", balance: 120_000, createdAt: "2026-05-16T11:00:00Z" },
  { id: "cus_003", developerId: "dev_002", developerName: "Kudi Technologies", fullName: "Fatima Abubakar", email: "fatima@email.com", kycTier: "TIER_2", accountStatus: "SUSPENDED", nuban: "0345678901", balance: 50_000, createdAt: "2026-05-17T09:00:00Z" },
  { id: "cus_004", developerId: "dev_002", developerName: "Kudi Technologies", fullName: "Emeka Eze", email: "emeka@email.com", kycTier: "TIER_0", accountStatus: "ACTIVE", nuban: "0456789012", balance: 9_800, createdAt: "2026-05-20T14:00:00Z" },
  { id: "cus_005", developerId: "dev_006", developerName: "Remitly NG", fullName: "Ngozi Adeyemi", email: "ngozi@email.com", kycTier: "TIER_1", accountStatus: "CLOSING", nuban: "0567890123", balance: 0, createdAt: "2026-05-25T08:00:00Z" },
  { id: "cus_006", developerId: "dev_008", developerName: "Fundly Africa", fullName: "Ibrahim Musa", email: "ibrahim@email.com", kycTier: "TIER_2", accountStatus: "ACTIVE", nuban: "0678901234", balance: 2_100_000, createdAt: "2026-06-01T10:00:00Z" },
];

const MOCK_RECONCILIATION: ReconciliationEntry[] = [
  { id: "rec_001", customerId: "cus_001", customerName: "Amara Okafor", amount: 250_000, status: "MATCHED", senderName: "John Doe", senderBank: "GTBank", flagReason: null, createdAt: "2026-06-20T08:12:00Z", resolvedAt: "2026-06-20T08:12:01Z" },
  { id: "rec_002", customerId: "cus_003", customerName: "Fatima Abubakar", amount: 500_000, status: "MISDIRECTED", senderName: "Chukwu Emmanuel", senderBank: "Access Bank", flagReason: "NAME_MISMATCH", createdAt: "2026-06-20T09:30:00Z", resolvedAt: null },
  { id: "rec_003", customerId: "cus_002", customerName: "Chidi Nwosu", amount: 75_000, status: "MATCHED", senderName: "Aisha Bello", senderBank: "First Bank", flagReason: null, createdAt: "2026-06-20T10:05:00Z", resolvedAt: "2026-06-20T10:05:01Z" },
  { id: "rec_004", customerId: "cus_006", customerName: "Ibrahim Musa", amount: 1_200_000, status: "UNMATCHED", senderName: "Tech Corp Ltd", senderBank: "Zenith Bank", flagReason: "ACCOUNT_SUSPENDED", createdAt: "2026-06-20T11:00:00Z", resolvedAt: null },
  { id: "rec_005", customerId: "cus_001", customerName: "Amara Okafor", amount: 100_000, status: "DUPLICATE", senderName: "John Doe", senderBank: "GTBank", flagReason: "DUPLICATE_REFERENCE", createdAt: "2026-06-20T11:45:00Z", resolvedAt: null },
  { id: "rec_006", customerId: "cus_004", customerName: "Emeka Eze", amount: 30_000, status: "MATCHED", senderName: "Grace Obi", senderBank: "UBA", flagReason: null, createdAt: "2026-06-20T12:20:00Z", resolvedAt: "2026-06-20T12:20:01Z" },
];

const MOCK_LEDGER_HEALTH: LedgerHealth = {
  status: "PASS",
  totalOperations: 98_234,
  verifiedChain: 98_234,
  brokenLinks: 0,
  lastVerifiedAt: "2026-06-20T06:00:00Z",
  driftReport: [
    { accountAlias: "@external/NGN", expectedBalance: -48_200_000_000, actualBalance: -48_200_000_000, drift: 0 },
    { accountAlias: "@suspense/NGN", expectedBalance: 1_700_000, actualBalance: 1_700_000, drift: 0 },
    { accountAlias: "@customer:cus_001:NGN", expectedBalance: 850_000, actualBalance: 850_000, drift: 0 },
  ],
};

const MOCK_SYSTEM_JOBS: SystemJob[] = [
  { id: "job_001", name: "NombaPollRecoveryJob", schedule: "Every 15 minutes", lastRunAt: "2026-06-20T15:30:00Z", nextRunAt: "2026-06-20T15:45:00Z", status: "IDLE" },
  { id: "job_002", name: "BalanceSnapshotJob", schedule: "Daily at 00:00 UTC", lastRunAt: "2026-06-20T00:00:00Z", nextRunAt: "2026-06-21T00:00:00Z", status: "IDLE" },
  { id: "job_003", name: "WebhookOutboxWorker", schedule: "Every 60 seconds", lastRunAt: "2026-06-20T15:44:00Z", nextRunAt: "2026-06-20T15:45:00Z", status: "RUNNING" },
  { id: "job_004", name: "ApiLogCleanupJob", schedule: "Daily at 02:00 UTC", lastRunAt: "2026-06-20T02:00:00Z", nextRunAt: "2026-06-21T02:00:00Z", status: "IDLE" },
  { id: "job_005", name: "LedgerHashVerifyJob", schedule: "Daily at 06:00 UTC", lastRunAt: "2026-06-20T06:00:00Z", nextRunAt: "2026-06-21T06:00:00Z", status: "IDLE" },
];

const MOCK_DEAD_LETTERS: DeadLetterEntry[] = [
  { id: "dlq_001", eventType: "payment.reconciled", developerId: "dev_002", callbackUrl: "https://api.kudi.app/webhooks/nombavault", attempts: 4, failedAt: "2026-06-19T14:20:00Z", payload: '{"event":"payment.reconciled","amount":500000}' },
  { id: "dlq_002", eventType: "kyc.limit_breach", developerId: "dev_006", callbackUrl: "https://hooks.remitly.ng/nv", attempts: 4, failedAt: "2026-06-20T09:10:00Z", payload: '{"event":"kyc.limit_breach","customerId":"cus_005"}' },
];

const MOCK_AUDIT_LOG: AuditLogEntry[] = [
  { id: "aud_001", adminEmail: "admin@nombavault.dev", action: "APPROVE_KYC", targetType: "developer", targetId: "dev_008", payload: { previousStatus: "PENDING", newStatus: "APPROVED" }, createdAt: "2026-06-20T10:30:00Z", ipAddress: "102.89.44.12" },
  { id: "aud_002", adminEmail: "admin@nombavault.dev", action: "SUSPEND_DEVELOPER", targetType: "developer", targetId: "dev_005", payload: { reason: "Fraudulent activity reported" }, createdAt: "2026-06-20T11:00:00Z", ipAddress: "102.89.44.12" },
  { id: "aud_003", adminEmail: "admin@nombavault.dev", action: "TRIGGER_JOB", targetType: "job", targetId: "job_001", payload: { manual: true }, createdAt: "2026-06-20T12:15:00Z", ipAddress: "102.89.44.12" },
  { id: "aud_004", adminEmail: "admin@nombavault.dev", action: "REPLAY_DEAD_LETTER", targetType: "webhook_outbox", targetId: "dlq_001", payload: {}, createdAt: "2026-06-20T13:00:00Z", ipAddress: "102.89.44.12" },
  { id: "aud_005", adminEmail: "admin@nombavault.dev", action: "VERIFY_LEDGER", targetType: "ledger", targetId: "system", payload: { result: "PASS", checkedAt: "2026-06-20T13:30:00Z" }, createdAt: "2026-06-20T13:30:00Z", ipAddress: "102.89.44.12" },
];

// ─── API Functions ─────────────────────────────────────────────────────────────
// Each function returns mock data now.
// To connect to real API: delete the `return MOCK_*` line and uncomment the fetch below.

export async function getPlatformStats(): Promise<PlatformStats> {
  // REAL API: const res = await fetch(`${BASE_URL}/stats`, { headers: getAuthHeader() });
  // REAL API: return res.json();
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_PLATFORM_STATS), 400));
}

export async function getDevelopers(): Promise<Developer[]> {
  // REAL API: const res = await fetch(`${BASE_URL}/developers`, { headers: getAuthHeader() });
  // REAL API: return res.json().then(d => d.data);
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_DEVELOPERS), 400));
}

export async function approveDeveloperKyc(id: string): Promise<void> {
  // REAL API: await fetch(`${BASE_URL}/developers/${id}/kyc/approve`, { method: 'POST', headers: getAuthHeader() });
  console.log(`[MOCK] KYC approved for developer ${id}`);
  return new Promise((resolve) => setTimeout(resolve, 300));
}

export async function rejectDeveloperKyc(id: string): Promise<void> {
  // REAL API: await fetch(`${BASE_URL}/developers/${id}/kyc/reject`, { method: 'POST', headers: getAuthHeader() });
  console.log(`[MOCK] KYC rejected for developer ${id}`);
  return new Promise((resolve) => setTimeout(resolve, 300));
}

export async function suspendDeveloper(id: string): Promise<void> {
  // REAL API: await fetch(`${BASE_URL}/developers/${id}/suspend`, { method: 'POST', headers: getAuthHeader() });
  console.log(`[MOCK] Developer ${id} suspended`);
  return new Promise((resolve) => setTimeout(resolve, 300));
}

export async function enableLive(id: string): Promise<void> {
  // REAL API: await fetch(`${BASE_URL}/developers/${id}/enable-live`, { method: 'POST', headers: getAuthHeader() });
  console.log(`[MOCK] Live enabled for developer ${id}`);
  return new Promise((resolve) => setTimeout(resolve, 300));
}

export async function getCustomers(): Promise<Customer[]> {
  // REAL API: const res = await fetch(`${BASE_URL}/customers`, { headers: getAuthHeader() });
  // REAL API: return res.json().then(d => d.data);
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_CUSTOMERS), 400));
}

export async function getReconciliation(): Promise<ReconciliationEntry[]> {
  // REAL API: const res = await fetch(`${BASE_URL}/reconciliation`, { headers: getAuthHeader() });
  // REAL API: return res.json().then(d => d.data);
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_RECONCILIATION), 400));
}

export async function initiateRefund(reconciliationId: string): Promise<void> {
  // REAL API: await fetch(`${BASE_URL}/reconciliation/${reconciliationId}/refund`, { method: 'POST', headers: getAuthHeader() });
  console.log(`[MOCK] Refund initiated for ${reconciliationId}`);
  return new Promise((resolve) => setTimeout(resolve, 300));
}

export async function getLedgerHealth(): Promise<LedgerHealth> {
  // REAL API: const res = await fetch(`${BASE_URL}/ledger/health`, { headers: getAuthHeader() });
  // REAL API: return res.json();
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_LEDGER_HEALTH), 600));
}

export async function triggerLedgerVerify(): Promise<LedgerHealth> {
  // REAL API: const res = await fetch(`${BASE_URL}/ledger/verify`, { method: 'POST', headers: getAuthHeader() });
  // REAL API: return res.json();
  console.log("[MOCK] Ledger verify triggered");
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_LEDGER_HEALTH), 1500));
}

export async function getSystemJobs(): Promise<SystemJob[]> {
  // REAL API: const res = await fetch(`${BASE_URL}/jobs`, { headers: getAuthHeader() });
  // REAL API: return res.json().then(d => d.data);
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_SYSTEM_JOBS), 400));
}

export async function triggerJob(jobId: string): Promise<void> {
  // REAL API: await fetch(`${BASE_URL}/jobs/${jobId}/trigger`, { method: 'POST', headers: getAuthHeader() });
  console.log(`[MOCK] Job ${jobId} triggered manually`);
  return new Promise((resolve) => setTimeout(resolve, 500));
}

export async function getDeadLetters(): Promise<DeadLetterEntry[]> {
  // REAL API: const res = await fetch(`${BASE_URL}/webhooks/dead-letter`, { headers: getAuthHeader() });
  // REAL API: return res.json().then(d => d.data);
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_DEAD_LETTERS), 400));
}

export async function replayDeadLetter(id: string): Promise<void> {
  // REAL API: await fetch(`${BASE_URL}/webhooks/dead-letter/${id}/replay`, { method: 'POST', headers: getAuthHeader() });
  console.log(`[MOCK] Dead letter ${id} replayed`);
  return new Promise((resolve) => setTimeout(resolve, 400));
}

export async function getAuditLog(): Promise<AuditLogEntry[]> {
  // REAL API: const res = await fetch(`${BASE_URL}/audit-log`, { headers: getAuthHeader() });
  // REAL API: return res.json().then(d => d.data);
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_AUDIT_LOG), 400));
}

export async function adminLogin(email: string, password: string): Promise<{ token: string; adminEmail: string }> {
  // REAL API:
  // const res = await fetch(`${BASE_URL.replace('/admin', '')}/admin/auth/login`, {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify({ email, password }),
  //   // For cookies: credentials: 'include' (and remove token handling below)
  // });
  // return res.json();

  if (email === "admin@nombavault.dev" && password === "admin123") {
    return { token: "mock_admin_jwt_token_xyz", adminEmail: email };
  }
  throw new Error("Invalid credentials");
}

// ─── KYC Document Types ───────────────────────────────────────────────────────

export type DocStatus = "PENDING_REVIEW" | "VERIFIED" | "FLAGGED";
export type DocType =
  | "CAC_CERTIFICATE"
  | "CAC_STATUS_REPORT"
  | "UTILITY_BILL"
  | "DIRECTOR_ID"
  | "PROOF_OF_ADDRESS"
  | "BANK_STATEMENT"
  | "MEMORANDUM_OF_ASSOCIATION";

export interface KycDocument {
  id: string;
  developerId: string;
  type: DocType;
  fileName: string;
  mimeType: "application/pdf" | "image/jpeg" | "image/png";
  /** In production: pre-signed S3 URL from GET /v1/admin/developers/:id/documents/:docId/url */
  url: string;
  status: DocStatus;
  flagReason: string | null;
  uploadedAt: string;
  reviewedAt: string | null;
}

const MOCK_DOCUMENTS: Record<string, KycDocument[]> = {
  dev_001: [
    { id: "doc_001a", developerId: "dev_001", type: "CAC_CERTIFICATE", fileName: "PaySwift_CAC_Certificate.pdf", mimeType: "application/pdf", url: "https://pdfobject.com/pdf/sample.pdf", status: "VERIFIED", flagReason: null, uploadedAt: "2026-05-08T10:00:00Z", reviewedAt: "2026-05-10T09:00:00Z" },
    { id: "doc_001b", developerId: "dev_001", type: "CAC_STATUS_REPORT", fileName: "PaySwift_CAC_Status.pdf", mimeType: "application/pdf", url: "https://pdfobject.com/pdf/sample.pdf", status: "VERIFIED", flagReason: null, uploadedAt: "2026-05-08T10:05:00Z", reviewedAt: "2026-05-10T09:00:00Z" },
    { id: "doc_001c", developerId: "dev_001", type: "DIRECTOR_ID", fileName: "Director_NIN_Slip.jpg", mimeType: "image/jpeg", url: "https://picsum.photos/seed/doc001c/800/600", status: "VERIFIED", flagReason: null, uploadedAt: "2026-05-08T10:10:00Z", reviewedAt: "2026-05-10T09:00:00Z" },
    { id: "doc_001d", developerId: "dev_001", type: "UTILITY_BILL", fileName: "PaySwift_Utility_Bill.jpg", mimeType: "image/jpeg", url: "https://picsum.photos/seed/doc001d/800/600", status: "VERIFIED", flagReason: null, uploadedAt: "2026-05-08T10:15:00Z", reviewedAt: "2026-05-10T09:00:00Z" },
  ],
  dev_002: [
    { id: "doc_002a", developerId: "dev_002", type: "CAC_CERTIFICATE", fileName: "Kudi_CAC_Certificate.pdf", mimeType: "application/pdf", url: "https://pdfobject.com/pdf/sample.pdf", status: "VERIFIED", flagReason: null, uploadedAt: "2026-05-12T09:00:00Z", reviewedAt: "2026-05-14T11:30:00Z" },
    { id: "doc_002b", developerId: "dev_002", type: "DIRECTOR_ID", fileName: "Kudi_Director_Passport.jpg", mimeType: "image/jpeg", url: "https://picsum.photos/seed/doc002b/800/600", status: "VERIFIED", flagReason: null, uploadedAt: "2026-05-12T09:10:00Z", reviewedAt: "2026-05-14T11:30:00Z" },
    { id: "doc_002c", developerId: "dev_002", type: "PROOF_OF_ADDRESS", fileName: "Kudi_Office_Lease.pdf", mimeType: "application/pdf", url: "https://pdfobject.com/pdf/sample.pdf", status: "VERIFIED", flagReason: null, uploadedAt: "2026-05-12T09:20:00Z", reviewedAt: "2026-05-14T11:30:00Z" },
  ],
  dev_003: [
    { id: "doc_003a", developerId: "dev_003", type: "CAC_CERTIFICATE", fileName: "NeoBank_CAC.pdf", mimeType: "application/pdf", url: "https://pdfobject.com/pdf/sample.pdf", status: "PENDING_REVIEW", flagReason: null, uploadedAt: "2026-05-30T14:00:00Z", reviewedAt: null },
    { id: "doc_003b", developerId: "dev_003", type: "DIRECTOR_ID", fileName: "NeoBank_Director_ID.jpg", mimeType: "image/jpeg", url: "https://picsum.photos/seed/doc003b/800/600", status: "FLAGGED", flagReason: "ILLEGIBLE_SCAN", uploadedAt: "2026-05-30T14:05:00Z", reviewedAt: null },
    { id: "doc_003c", developerId: "dev_003", type: "UTILITY_BILL", fileName: "NeoBank_Utility_Bill.jpg", mimeType: "image/jpeg", url: "https://picsum.photos/seed/doc003c/800/600", status: "PENDING_REVIEW", flagReason: null, uploadedAt: "2026-05-30T14:10:00Z", reviewedAt: null },
    { id: "doc_003d", developerId: "dev_003", type: "MEMORANDUM_OF_ASSOCIATION", fileName: "NeoBank_MoA.pdf", mimeType: "application/pdf", url: "https://pdfobject.com/pdf/sample.pdf", status: "PENDING_REVIEW", flagReason: null, uploadedAt: "2026-05-30T14:15:00Z", reviewedAt: null },
  ],
  dev_004: [
    { id: "doc_004a", developerId: "dev_004", type: "CAC_CERTIFICATE", fileName: "FluxPay_CAC.pdf", mimeType: "application/pdf", url: "https://pdfobject.com/pdf/sample.pdf", status: "PENDING_REVIEW", flagReason: null, uploadedAt: "2026-06-11T10:00:00Z", reviewedAt: null },
    { id: "doc_004b", developerId: "dev_004", type: "DIRECTOR_ID", fileName: "FluxPay_Director_NIN.jpg", mimeType: "image/jpeg", url: "https://picsum.photos/seed/doc004b/800/600", status: "PENDING_REVIEW", flagReason: null, uploadedAt: "2026-06-11T10:05:00Z", reviewedAt: null },
    { id: "doc_004c", developerId: "dev_004", type: "BANK_STATEMENT", fileName: "FluxPay_Bank_Statement.pdf", mimeType: "application/pdf", url: "https://pdfobject.com/pdf/sample.pdf", status: "FLAGGED", flagReason: "DOCUMENT_EXPIRED", uploadedAt: "2026-06-11T10:10:00Z", reviewedAt: null },
  ],
  dev_007: [
    { id: "doc_007a", developerId: "dev_007", type: "CAC_CERTIFICATE", fileName: "SavingsPal_CAC.pdf", mimeType: "application/pdf", url: "https://pdfobject.com/pdf/sample.pdf", status: "PENDING_REVIEW", flagReason: null, uploadedAt: "2026-06-14T09:00:00Z", reviewedAt: null },
    { id: "doc_007b", developerId: "dev_007", type: "DIRECTOR_ID", fileName: "SavingsPal_Director_Passport.jpg", mimeType: "image/jpeg", url: "https://picsum.photos/seed/doc007b/800/600", status: "PENDING_REVIEW", flagReason: null, uploadedAt: "2026-06-14T09:05:00Z", reviewedAt: null },
  ],
};

export async function getDeveloperDocuments(developerId: string): Promise<KycDocument[]> {
  // REAL API:
  // const res = await fetch(`${BASE_URL}/developers/${developerId}/documents`, { headers: getAuthHeader() });
  // return res.json().then(d => d.data);
  return new Promise((resolve) =>
    setTimeout(() => resolve(MOCK_DOCUMENTS[developerId] ?? []), 500)
  );
}

export async function flagDocument(docId: string, reason: string): Promise<void> {
  // REAL API: await fetch(`${BASE_URL}/documents/${docId}/flag`, { method: 'POST', headers: getAuthHeader(), body: JSON.stringify({ reason }) });
  console.log(`[MOCK] Document ${docId} flagged: ${reason}`);
  return new Promise((resolve) => setTimeout(resolve, 300));
}

export async function clearDocumentFlag(docId: string): Promise<void> {
  // REAL API: await fetch(`${BASE_URL}/documents/${docId}/flag`, { method: 'DELETE', headers: getAuthHeader() });
  console.log(`[MOCK] Flag cleared for document ${docId}`);
  return new Promise((resolve) => setTimeout(resolve, 300));
}

export async function rejectDeveloperKycWithReason(id: string, reason: string, flaggedDocIds: string[]): Promise<void> {
  // REAL API: await fetch(`${BASE_URL}/developers/${id}/kyc/reject`, { method: 'POST', headers: getAuthHeader(), body: JSON.stringify({ reason, flaggedDocIds }) });
  console.log(`[MOCK] KYC rejected for ${id}: ${reason}`, flaggedDocIds);
  return new Promise((resolve) => setTimeout(resolve, 300));
}
