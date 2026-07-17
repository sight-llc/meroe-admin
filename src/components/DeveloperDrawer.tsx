import { useEffect, useState, useCallback } from "react";
import {
  Drawer, Tag, Typography, Button, Space, Divider, Spin, Badge,
  Select, Input, Modal, Tooltip, message, Row, Col, Alert, Table,
} from "antd";
import {
  FilePdfOutlined, FileImageOutlined, EyeOutlined, FlagOutlined,
  CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined,
  ExclamationCircleOutlined, ClearOutlined, RocketOutlined,
  TeamOutlined, KeyOutlined, ApiOutlined, LinkOutlined,
  ArrowUpOutlined, ArrowDownOutlined, SearchOutlined,
  VerifiedOutlined,
} from "@ant-design/icons";
import {
  getDeveloperDocuments, flagDocument, clearDocumentFlag,
  type KycDocument, type DocStatus,
} from "../api/mockData";
import {
  approveAdminDeveloperKyc,
  enableAdminDeveloperLive,
  getAdminDeveloper,
  getAdminDeveloperStats,
  getAdminDeveloperCustomers,
  rejectAdminDeveloperKyc,
  verifyAdminDeveloper,
  type AdminDeveloperDetail,
  type AdminDeveloperStats,
} from "../api/adminDevelopers";
import { type AdminCustomer } from "../api/adminCustomers";
import { getStoredAdminRole, hasAdminRole } from "../api/adminClient";

const { Text } = Typography;
const { TextArea } = Input;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const DOC_TYPE_LABELS: Record<string, string> = {
  CAC_CERTIFICATE: "CAC Certificate",
  CAC_STATUS_REPORT: "CAC Status Report",
  UTILITY_BILL: "Utility Bill",
  DIRECTOR_ID: "Director ID",
  PROOF_OF_ADDRESS: "Proof of Address",
  BANK_STATEMENT: "Bank Statement",
  MEMORANDUM_OF_ASSOCIATION: "Memorandum of Association",
};

const FLAG_REASONS = [
  { value: "ILLEGIBLE_SCAN", label: "Illegible scan / poor quality" },
  { value: "DOCUMENT_EXPIRED", label: "Document has expired" },
  { value: "NAME_MISMATCH", label: "Name does not match application" },
  { value: "WRONG_DOCUMENT", label: "Wrong document type uploaded" },
  { value: "SUSPECTED_FORGERY", label: "Suspected forgery or tampering" },
  { value: "INCOMPLETE_DOCUMENT", label: "Document is incomplete" },
];

const STATUS_CONFIG: Record<DocStatus, { color: string; icon: React.ReactNode; label: string }> = {
  PENDING_REVIEW: { color: "warning", icon: <ClockCircleOutlined />, label: "Pending Review" },
  VERIFIED:       { color: "success", icon: <CheckCircleOutlined />, label: "Verified" },
  FLAGGED:        { color: "error",   icon: <ExclamationCircleOutlined />, label: "Flagged" },
};

function formatNGN(val: number) {
  if (val >= 1_000_000_000) return `₦${(val / 1_000_000_000).toFixed(1)}B`;
  if (val >= 1_000_000) return `₦${(val / 1_000_000).toFixed(1)}M`;
  return val === 0 ? "—" : `₦${val.toLocaleString()}`;
}

// ─── Document Preview Modal ────────────────────────────────────────────────────

function DocPreviewModal({
  doc, open, onClose,
}: { doc: KycDocument | null; open: boolean; onClose: () => void }) {
  if (!doc) return null;
  const isPdf = doc.mimeType === "application/pdf";

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={860}
      title={
        <Space>
          {isPdf ? <FilePdfOutlined style={{ color: "#ff4d4f" }} /> : <FileImageOutlined style={{ color: "#00d4ff" }} />}
          <span style={{ color: "#fff" }}>{doc.fileName}</span>
          <Tag style={{ borderRadius: 6, fontSize: 11, fontFamily: "monospace" }}>
            {DOC_TYPE_LABELS[doc.type]}
          </Tag>
        </Space>
      }
      styles={{
        header: { background: "#0d1a3a", borderBottom: "1px solid rgba(255,255,255,0.07)", padding: "16px 24px" },
        body: { background: "#0d1a3a", padding: 0 },
      }}
    >
      <div style={{ background: "#060d1f", borderRadius: "0 0 12px 12px", overflow: "hidden", minHeight: 500 }}>
        {isPdf ? (
          <iframe
            src={doc.url}
            style={{ width: "100%", height: 560, border: "none", display: "block" }}
            title={doc.fileName}
          />
        ) : (
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", padding: 24, minHeight: 500 }}>
            <img
              src={doc.url}
              alt={doc.fileName}
              style={{ maxWidth: "100%", maxHeight: 520, borderRadius: 8, objectFit: "contain", boxShadow: "0 4px 32px rgba(0,0,0,0.5)" }}
              onError={(e) => { (e.target as HTMLImageElement).src = "https://placehold.co/600x400/0a0f1e/ffffff?text=Image+unavailable"; }}
            />
          </div>
        )}
      </div>
      <div style={{ padding: "12px 24px 16px", borderTop: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 24 }}>
        <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>
          Uploaded {new Date(doc.uploadedAt).toLocaleString()}
        </Text>
        {doc.reviewedAt && (
          <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>
            Reviewed {new Date(doc.reviewedAt).toLocaleString()}
          </Text>
        )}
      </div>
    </Modal>
  );
}

// ─── Document Card ─────────────────────────────────────────────────────────────

function DocCard({
  doc, onFlag, onClearFlag, onPreview,
}: {
  doc: KycDocument;
  onFlag: (doc: KycDocument, reason: string) => void;
  onClearFlag: (doc: KycDocument) => void;
  onPreview: (doc: KycDocument) => void;
}) {
  const [flagging, setFlagging] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string | undefined>();
  const isPdf = doc.mimeType === "application/pdf";
  const cfg = STATUS_CONFIG[doc.status];

  return (
    <div style={{
      background: "rgba(255,255,255,0.03)",
      border: `1px solid ${doc.status === "FLAGGED" ? "rgba(255,77,79,0.3)" : doc.status === "VERIFIED" ? "rgba(82,196,26,0.2)" : "rgba(255,255,255,0.08)"}`,
      borderRadius: 10,
      padding: "14px 16px",
      marginBottom: 10,
      transition: "border-color 0.2s",
    }}>
      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 8, flexShrink: 0,
            background: isPdf ? "rgba(255,77,79,0.12)" : "rgba(0,212,255,0.1)",
            border: `1px solid ${isPdf ? "rgba(255,77,79,0.25)" : "rgba(0,212,255,0.2)"}`,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            {isPdf
              ? <FilePdfOutlined style={{ color: "#ff4d4f", fontSize: 16 }} />
              : <FileImageOutlined style={{ color: "#00d4ff", fontSize: 16 }} />}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ color: "#fff", fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {DOC_TYPE_LABELS[doc.type]}
            </div>
            <div style={{ color: "rgba(255,255,255,0.3)", fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {doc.fileName}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0, marginLeft: 8 }}>
          <Tag icon={cfg.icon} color={cfg.color} style={{ borderRadius: 6, fontWeight: 500, fontSize: 11 }}>
            {cfg.label}
          </Tag>
          <Tooltip title="Preview document">
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => onPreview(doc)}
              style={{
                background: "rgba(0,212,255,0.08)", borderColor: "rgba(0,212,255,0.25)",
                color: "#00d4ff", borderRadius: 6,
              }}
            />
          </Tooltip>
        </div>
      </div>

      {/* Flag reason badge */}
      {doc.status === "FLAGGED" && doc.flagReason && (
        <div style={{
          background: "rgba(255,77,79,0.08)", border: "1px solid rgba(255,77,79,0.2)",
          borderRadius: 6, padding: "6px 10px", marginBottom: 8,
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <Text style={{ color: "#ff7875", fontSize: 12 }}>
            ⚑ {FLAG_REASONS.find(f => f.value === doc.flagReason)?.label ?? doc.flagReason}
          </Text>
          {doc.status === "FLAGGED" && (
            <Button
              size="small"
              icon={<ClearOutlined />}
              onClick={() => onClearFlag(doc)}
              style={{ background: "transparent", border: "none", color: "rgba(255,255,255,0.35)", fontSize: 11, height: 20, padding: "0 4px" }}
            >
              Clear
            </Button>
          )}
        </div>
      )}

      {/* Flag controls — only on PENDING_REVIEW */}
      {doc.status === "PENDING_REVIEW" && (
        flagging ? (
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <Select
              size="small"
              placeholder="Select flag reason..."
              value={selectedReason}
              onChange={setSelectedReason}
              options={FLAG_REASONS}
              style={{ flex: 1 }}
            />
            <Button
              size="small"
              type="primary"
              danger
              disabled={!selectedReason}
              onClick={() => { if (selectedReason) { onFlag(doc, selectedReason); setFlagging(false); setSelectedReason(undefined); } }}
              style={{ borderRadius: 6 }}
            >
              Flag
            </Button>
            <Button size="small" onClick={() => { setFlagging(false); setSelectedReason(undefined); }} style={{ borderRadius: 6 }}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            size="small"
            icon={<FlagOutlined />}
            onClick={() => setFlagging(true)}
            style={{
              marginTop: 6, background: "rgba(255,77,79,0.06)",
              borderColor: "rgba(255,77,79,0.2)", color: "rgba(255,120,120,0.8)",
              borderRadius: 6, fontSize: 12,
            }}
          >
            Flag this document
          </Button>
        )
      )}
    </div>
  );
}

// ─── Reject Modal ──────────────────────────────────────────────────────────────

function RejectModal({
  open, developer, flaggedDocs, onConfirm, onCancel, loading,
}: {
  open: boolean;
  developer: DeveloperViewModel | null;
  flaggedDocs: KycDocument[];
  onConfirm: (reason: string) => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const [reason, setReason] = useState("");

  return (
    <Modal
      open={open}
      title={<span style={{ color: "#ff4d4f" }}>⚠ Reject KYC Application</span>}
      onCancel={onCancel}
      footer={
        <Space>
          <Button onClick={onCancel} style={{ borderRadius: 8 }}>Cancel</Button>
          <Button
            danger type="primary"
            disabled={!reason.trim()}
            loading={loading}
            onClick={() => { onConfirm(reason); setReason(""); }}
            style={{ borderRadius: 8 }}
          >
            Confirm Rejection
          </Button>
        </Space>
      }
      styles={{
        header: { background: "#0d1a3a", borderBottom: "1px solid rgba(255,255,255,0.07)" },
        body: { background: "#0d1a3a" },
      }}
    >
      <div style={{ paddingTop: 8 }}>
        {flaggedDocs.length > 0 && (
          <Alert
            style={{ marginBottom: 16, borderRadius: 8 }}
            type="warning"
            showIcon
            message={`${flaggedDocs.length} document${flaggedDocs.length > 1 ? "s" : ""} flagged`}
            description={flaggedDocs.map(d => DOC_TYPE_LABELS[d.type]).join(", ")}
          />
        )}
        <Text style={{ color: "rgba(255,255,255,0.55)", display: "block", marginBottom: 8, fontSize: 13 }}>
          Write a rejection reason for <strong style={{ color: "#fff" }}>{developer?.businessName}</strong>. This will be emailed to them.
        </Text>
        <TextArea
          rows={4}
          placeholder="e.g. Your CAC certificate is illegible. Please re-upload a clearer scan. Your director ID appears expired — kindly provide a valid government-issued ID."
          value={reason}
          onChange={e => setReason(e.target.value)}
          style={{
            background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.1)",
            color: "#fff", borderRadius: 8, resize: "none",
          }}
          maxLength={500}
          showCount
        />
      </div>
    </Modal>
  );
}

// ─── Developer Customers Section ────────────────────────────────────────────────

function DeveloperCustomersSection({ developerId }: { developerId: string; canReview: boolean }) {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [kycReviewFilter, setKycReviewFilter] = useState<string | undefined>();

  const loadCustomers = useCallback(() => {
    setLoading(true);
    setError(null);
    getAdminDeveloperCustomers(developerId, {
      q: search || undefined,
      status: statusFilter,
      kycReviewStatus: kycReviewFilter,
      limit: 50,
    })
      .then((items) => {
        setCustomers(items);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load customers");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [developerId, search, statusFilter, kycReviewFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCustomers();
  }, [loadCustomers]);

  const customerColumns = [
    {
      title: "Name",
      dataIndex: "fullName",
      render: (name: string, r: AdminCustomer) => (
        <div>
          <div style={{ color: "#fff", fontWeight: 600, fontSize: 13 }}>{name}</div>
          <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 11 }}>{r.email}</div>
        </div>
      ),
    },
    {
      title: "External Ref",
      dataIndex: "externalRef",
      render: (v: string) => (
        <span style={{ fontFamily: "monospace", color: "rgba(255,255,255,0.45)", fontSize: 11 }}>
          {v || "—"}
        </span>
      ),
    },
    {
      title: "KYC Tier",
      dataIndex: "kycTier",
      render: (v: string) => (
        <Tag color={v === "TIER_2" ? "geekblue" : v === "TIER_1" ? "blue" : "default"} style={{ borderRadius: 4, fontSize: 11 }}>
          {v.replace("_", " ")}
        </Tag>
      ),
    },
    {
      title: "KYC Review",
      dataIndex: "kycReviewStatus",
      render: (v: string) => (
        <Tag color={v === "APPROVED" ? "success" : v === "REJECTED" ? "error" : "warning"} style={{ borderRadius: 4, fontSize: 11 }}>
          {v ? v.replace("_", " ") : "N/A"}
        </Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (v: string) => (
        <Tag color={v === "ACTIVE" ? "success" : "error"} style={{ borderRadius: 4, fontSize: 11 }}>{v}</Tag>
      ),
    },
  ];

  return (
    <div>
      <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.5px", display: "block", marginBottom: 12 }}>
        Customers
      </Text>
      <Space style={{ marginBottom: 12, flexWrap: "wrap" }} size={8}>
        <Input
          prefix={<SearchOutlined style={{ color: "rgba(255,255,255,0.3)" }} />}
          placeholder="Search customers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 200, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", borderRadius: 6, height: 32, fontSize: 12 }}
          allowClear
          size="small"
        />
        <Select
          placeholder="Status"
          allowClear
          onChange={setStatusFilter}
          style={{ width: 120, borderRadius: 6 }}
          size="small"
          options={["ACTIVE", "SUSPENDED", "CLOSING", "CLOSED"].map((s) => ({ label: s, value: s }))}
        />
        <Select
          placeholder="KYC review"
          allowClear
          onChange={setKycReviewFilter}
          style={{ width: 140, borderRadius: 6 }}
          size="small"
          options={["PENDING", "APPROVED", "REJECTED", "NOT_SUBMITTED"].map((s) => ({ label: s.replace("_", " "), value: s }))}
        />
      </Space>
      {error ? (
        <Alert type="error" message={error} style={{ borderRadius: 8, marginBottom: 12 }} />
      ) : (
        <Table
          dataSource={customers}
          columns={customerColumns}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 5, size: "small" }}
          size="small"
          locale={{ emptyText: <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>No customers found</span> }}
          style={{ borderRadius: 8, overflow: "hidden" }}
        />
      )}
    </div>
  );
}

// ─── Verify Modal (generic verify endpoint) ────────────────────────────────────

function VerifyModal({
  open, developer, onConfirm, onCancel, loading,
}: {
  open: boolean;
  developer: DeveloperViewModel | null;
  onConfirm: (approve: boolean, reason: string) => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const [approve, setApprove] = useState(true);
  const [reason, setReason] = useState("");

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      title={
        <span style={{ color: approve ? "#52c41a" : "#ff4d4f" }}>
          <VerifiedOutlined style={{ marginRight: 8 }} />
          {approve ? "Verify Developer" : "Reject Developer"}
        </span>
      }
      footer={
        <Space>
          <Button onClick={onCancel} style={{ borderRadius: 8 }}>Cancel</Button>
          <Button
            type="primary"
            danger={!approve}
            loading={loading}
            disabled={!approve && !reason.trim()}
            onClick={() => { onConfirm(approve, reason); setReason(""); }}
            style={{
              borderRadius: 8,
              background: approve ? "linear-gradient(135deg, #52c41a, #389e0d)" : undefined,
              border: "none",
            }}
          >
            {approve ? "Verify & Approve" : "Reject"}
          </Button>
        </Space>
      }
      styles={{
        header: { background: "#0d1a3a", borderBottom: "1px solid rgba(255,255,255,0.07)" },
        body: { background: "#0d1a3a" },
      }}
    >
      <div style={{ paddingTop: 8 }}>
        <div style={{ marginBottom: 16 }}>
          <Text style={{ color: "rgba(255,255,255,0.55)", display: "block", marginBottom: 8, fontSize: 13 }}>
            Action for <strong style={{ color: "#fff" }}>{developer?.businessName}</strong>
          </Text>
          <Space>
            <Button
              type={approve ? "primary" : "default"}
              onClick={() => { setApprove(true); setReason(""); }}
              style={{ borderRadius: 6, background: approve ? "linear-gradient(135deg, #52c41a, #389e0d)" : undefined, border: "none" }}
            >
              Approve
            </Button>
            <Button
              type={!approve ? "primary" : "default"}
              danger
              onClick={() => setApprove(false)}
              style={{ borderRadius: 6 }}
            >
              Reject
            </Button>
          </Space>
        </div>
        {!approve && (
          <div>
            <Text style={{ color: "rgba(255,255,255,0.55)", display: "block", marginBottom: 8, fontSize: 13 }}>
              Reason for rejection:
            </Text>
            <TextArea
              rows={3}
              placeholder="e.g. Business registration not verifiable"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              style={{
                background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.1)",
                color: "#fff", borderRadius: 8, resize: "none",
              }}
              maxLength={500}
              showCount
            />
          </div>
        )}
      </div>
    </Modal>
  );
}

// ─── Main Drawer ───────────────────────────────────────────────────────────────

interface DeveloperViewModel {
  id: string;
  businessName: string;
  email: string;
  kycStatus: "PENDING" | "APPROVED" | "REJECTED";
  environment: string;
  status: string;
  totalCustomers: number;
  totalVolume: number;
  createdAt: string;
}

interface Props {
  developer: DeveloperViewModel | null;
  open: boolean;
  onClose: () => void;
  onUpdate: (updated: DeveloperViewModel) => void;
}

export default function DeveloperDrawer({ developer, open, onClose, onUpdate }: Props) {
  const [docs, setDocs] = useState<KycDocument[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<KycDocument | null>(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [developerProfile, setDeveloperProfile] = useState<AdminDeveloperDetail | null>(null);
  const [developerStats, setDeveloperStats] = useState<AdminDeveloperStats | null>(null);
  const [liveConfirmOpen, setLiveConfirmOpen] = useState(false);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const role = getStoredAdminRole();
  const canReview = hasAdminRole("APPROVER", role);

  useEffect(() => {
    if (!developer || !open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDocsLoading(true);
    Promise.all([
      getDeveloperDocuments(developer.id),
      getAdminDeveloper(developer.id),
      getAdminDeveloperStats(developer.id),
    ])
      .then(([documents, detail, stats]) => {
        setDocs(documents);
        setDeveloperProfile(detail);
        setDeveloperStats(stats);
      })
      .catch(() => {
        setDocs([]);
        setDeveloperProfile(null);
        setDeveloperStats(null);
      })
      .finally(() => {
        setDocsLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [developer?.id, open]);

  if (!developer) return null;

  const flaggedDocs = docs.filter(d => d.status === "FLAGGED");
  const pendingDocs = docs.filter(d => d.status === "PENDING_REVIEW");
  const allReviewed = docs.length > 0 && pendingDocs.length === 0;
  const hasFlags = flaggedDocs.length > 0;

  const handleFlag = async (doc: KycDocument, reason: string) => {
    await flagDocument(doc.id, reason);
    setDocs(prev => prev.map(d => d.id === doc.id ? { ...d, status: "FLAGGED" as const, flagReason: reason } : d));
    message.warning(`${DOC_TYPE_LABELS[doc.type]} flagged`);
  };

  const handleClearFlag = async (doc: KycDocument) => {
    await clearDocumentFlag(doc.id);
    setDocs(prev => prev.map(d => d.id === doc.id ? { ...d, status: "PENDING_REVIEW" as const, flagReason: null } : d));
    message.success("Flag cleared");
  };

  const handleApprove = async () => {
    setActionLoading("approve");
    try {
      await approveAdminDeveloperKyc(developer.id);
      message.success(`KYC approved for ${developer.businessName}`);
      onUpdate({ ...developer, kycStatus: "APPROVED", environment: "LIVE" });
      onClose();
    } catch (err) { message.error(err instanceof Error ? err.message : "Approval failed"); }
    finally { setActionLoading(null); }
  };

  const handleReject = async (reason: string) => {
    setActionLoading("reject");
    try {
      await rejectAdminDeveloperKyc(developer.id, { reason });
      message.error(`KYC rejected for ${developer.businessName}`);
      onUpdate({ ...developer, kycStatus: "REJECTED" });
      setRejectModalOpen(false);
      onClose();
    } catch (err) { message.error(err instanceof Error ? err.message : "Rejection failed"); }
    finally { setActionLoading(null); }
  };

  const handleEnableLive = async () => {
    setActionLoading("live");
    try {
      await enableAdminDeveloperLive(developer.id);
      message.success("Live environment enabled");
      onUpdate({ ...developer, environment: "LIVE" });
      setLiveConfirmOpen(false);
      onClose();
    } catch (err) { message.error(err instanceof Error ? err.message : "Failed"); }
    finally { setActionLoading(null); }
  };

  const handleVerify = async (approve: boolean, reason: string) => {
    setActionLoading("verify");
    try {
      await verifyAdminDeveloper(developer.id, { approve, reason: reason || undefined });
      message.success(`Developer ${approve ? "verified" : "rejected"}`);
      onUpdate({ ...developer, kycStatus: approve ? "APPROVED" : "REJECTED" });
      setVerifyModalOpen(false);
      onClose();
    } catch (err) { message.error(err instanceof Error ? err.message : "Verification failed"); }
    finally { setActionLoading(null); }
  };

  const docSummary = {
    total: docs.length,
    verified: docs.filter(d => d.status === "VERIFIED").length,
    pending: pendingDocs.length,
    flagged: flaggedDocs.length,
  };

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        width={680}
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8, flexShrink: 0,
              background: "linear-gradient(135deg, rgba(0,212,255,0.2), rgba(0,102,204,0.2))",
              border: "1px solid rgba(0,212,255,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: 800, fontSize: 13, color: "#00d4ff", fontFamily: "monospace",
            }}>
              {developer.businessName[0]}
            </div>
            <div>
              <div style={{ color: "#fff", fontWeight: 700, fontSize: 15 }}>{developer.businessName}</div>
              <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>{developer.email}</div>
            </div>
          </div>
        }
        styles={{
          wrapper: { boxShadow: "-4px 0 24px rgba(0,0,0,0.4)" },
          header: {
            background: "#0d1a3a",
            borderBottom: "1px solid rgba(255,255,255,0.07)",
            padding: "16px 24px",
          },
          body: { background: "#0a0f1e", padding: "20px 24px", overflowY: "auto" },
          footer: {
            background: "#0d1a3a",
            borderTop: "1px solid rgba(255,255,255,0.07)",
            padding: "16px 24px",
          },
        }}
        footer={
          <Space style={{ width: "100%", justifyContent: "flex-end" }} wrap>
            {canReview && (
              <Tooltip title={!canReview ? "APPROVER role required" : "Verify or reject this developer"}>
                <Button
                  icon={<VerifiedOutlined />}
                  loading={actionLoading === "verify"}
                  disabled={!canReview}
                  onClick={() => setVerifyModalOpen(true)}
                  style={{ borderRadius: 8, background: "rgba(82,196,26,0.08)", borderColor: "#52c41a", color: "#52c41a" }}
                >
                  Verify
                </Button>
              </Tooltip>
            )}
            {developer.kycStatus === "APPROVED" && developer.environment === "SANDBOX" && (
              <Tooltip title={!canReview ? "APPROVER role required" : "Enable LIVE mode for this developer"}>
                <Button
                  icon={<RocketOutlined />}
                  loading={actionLoading === "live"}
                  disabled={!canReview}
                  onClick={() => setLiveConfirmOpen(true)}
                  style={{ borderRadius: 8, background: "rgba(0,212,255,0.08)", borderColor: "#00d4ff", color: "#00d4ff" }}
                >
                  Enable Live
                </Button>
              </Tooltip>
            )}
            {developer.kycStatus === "PENDING" && (
              <>
                <Button
                  danger
                  icon={<CloseCircleOutlined />}
                  loading={actionLoading === "reject"}
                  disabled={!canReview}
                  onClick={() => setRejectModalOpen(true)}
                  style={{ borderRadius: 8 }}
                >
                  Reject KYC
                </Button>
                <Button
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  loading={actionLoading === "approve"}
                  disabled={hasFlags || !canReview}
                  onClick={handleApprove}
                  style={{
                    borderRadius: 8,
                    background: hasFlags ? undefined : "linear-gradient(135deg, #52c41a, #389e0d)",
                    border: "none",
                  }}
                >
                  {hasFlags ? "Resolve flags first" : "Approve KYC"}
                </Button>
              </>
            )}
          </Space>
        }
      >
        {/* Business Info */}
        <div style={{ marginBottom: 20 }}>
          <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.5px", display: "block", marginBottom: 12 }}>
            Business Details
          </Text>
          <Row gutter={[12, 12]}>
            {[
              { label: "KYC Status", value: <Tag color={developer.kycStatus === "APPROVED" ? "success" : developer.kycStatus === "REJECTED" ? "error" : "warning"} style={{ borderRadius: 6 }}>{developer.kycStatus}</Tag> },
              { label: "Environment", value: <Tag color={developer.environment === "LIVE" ? "geekblue" : "default"} style={{ borderRadius: 6 }}>{developer.environment}</Tag> },
              { label: "Account Status", value: <Badge status={developer.status === "ACTIVE" ? "success" : "error"} text={<span style={{ color: "rgba(255,255,255,0.65)", fontSize: 13 }}>{developer.status}</span>} /> },
              { label: "Customers", value: <span style={{ color: "#fff", fontWeight: 600 }}>{developer.totalCustomers.toLocaleString()}</span> },
              { label: "Total Volume", value: <span style={{ color: "#73d13d", fontWeight: 600 }}>{formatNGN(developer.totalVolume)}</span> },
              { label: "Joined", value: <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 13 }}>{new Date(developer.createdAt).toLocaleDateString()}</span> },
            ].map(({ label, value }) => (
              <Col span={12} key={label}>
                <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "10px 14px" }}>
                  <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, display: "block", marginBottom: 4 }}>{label}</Text>
                  {value}
                </div>
              </Col>
            ))}
          </Row>
        </div>

        {/* Developer Profile Details — from getAdminDeveloper */}
        {developerProfile && (
          <>
            <Divider style={{ borderColor: "rgba(255,255,255,0.07)", margin: "16px 0" }} />
            <div style={{ marginBottom: 20 }}>
              <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.5px", display: "block", marginBottom: 12 }}>
                Account Details
              </Text>
              <Row gutter={[12, 12]}>
                <Col span={12}>
                  <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "10px 14px" }}>
                    <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, display: "block", marginBottom: 4 }}>Transaction PIN</Text>
                    {developerProfile.hasTransactionPin ? (
                      <Tag color="success" style={{ borderRadius: 6 }}>Configured</Tag>
                    ) : (
                      <Tag color="warning" style={{ borderRadius: 6 }}>Not Set</Tag>
                    )}
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "10px 14px" }}>
                    <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, display: "block", marginBottom: 4 }}>LIVE Enabled</Text>
                    <Tag color={developerProfile.liveEnabled ? "success" : "default"} style={{ borderRadius: 6 }}>
                      {developerProfile.liveEnabled ? "Yes" : "No"}
                    </Tag>
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "10px 14px" }}>
                    <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, display: "block", marginBottom: 4 }}>Single Payout Limit</Text>
                    <span style={{ color: "#fff", fontWeight: 600 }}>{developerProfile.singlePayoutLimit ? formatNGN(developerProfile.singlePayoutLimit) : "—"}</span>
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "10px 14px" }}>
                    <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, display: "block", marginBottom: 4 }}>Daily Payout Limit</Text>
                    <span style={{ color: "#fff", fontWeight: 600 }}>{developerProfile.dailyPayoutLimit ? formatNGN(developerProfile.dailyPayoutLimit) : "—"}</span>
                  </div>
                </Col>
                {developerProfile.verificationNotes && (
                  <Col span={24}>
                    <div style={{ background: "rgba(250,140,22,0.06)", border: "1px solid rgba(250,140,22,0.2)", borderRadius: 8, padding: "10px 14px" }}>
                      <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, display: "block", marginBottom: 4 }}>Verification Notes</Text>
                      <Text style={{ color: "#fa8c16", fontSize: 13 }}>{developerProfile.verificationNotes}</Text>
                    </div>
                  </Col>
                )}
                {developerProfile.subAccountRefOps && (
                  <Col span={12}>
                    <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "10px 14px" }}>
                      <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, display: "block", marginBottom: 4 }}>Ops Sub-Account</Text>
                      <span style={{ color: "#00d4ff", fontFamily: "monospace", fontSize: 12 }}>{developerProfile.subAccountRefOps}</span>
                    </div>
                  </Col>
                )}
                {developerProfile.subAccountRefVault && (
                  <Col span={12}>
                    <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "10px 14px" }}>
                      <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, display: "block", marginBottom: 4 }}>Vault Sub-Account</Text>
                      <span style={{ color: "#00d4ff", fontFamily: "monospace", fontSize: 12 }}>{developerProfile.subAccountRefVault}</span>
                    </div>
                  </Col>
                )}
              </Row>
            </div>
          </>
        )}

        {/* Developer Stats — from getAdminDeveloperStats */}
        {developerStats && (
          <>
            <Divider style={{ borderColor: "rgba(255,255,255,0.07)", margin: "16px 0" }} />
            <div style={{ marginBottom: 20 }}>
              <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.5px", display: "block", marginBottom: 12 }}>
                Statistics
              </Text>
              <Row gutter={[12, 12]}>
                {[
                  { label: "Customers", value: developerStats.customers.toLocaleString(), icon: <TeamOutlined />, color: "#00d4ff" },
                  { label: "Apps", value: developerStats.apps.toLocaleString(), icon: <ApiOutlined />, color: "#36cfc9" },
                  { label: "Active API Keys", value: developerStats.activeApiKeys.toLocaleString(), icon: <KeyOutlined />, color: "#73d13d" },
                  { label: "Webhook Subs", value: developerStats.activeWebhookSubscriptions.toLocaleString(), icon: <LinkOutlined />, color: "#ffa940" },
                  { label: "Inbound TX", value: developerStats.inboundCount.toLocaleString(), icon: <ArrowDownOutlined />, color: "#52c41a" },
                  { label: "Inbound Volume", value: formatNGN(developerStats.inboundVolume), icon: <ArrowDownOutlined />, color: "#52c41a" },
                  { label: "Payout TX", value: developerStats.payoutCount.toLocaleString(), icon: <ArrowUpOutlined />, color: "#ff4d4f" },
                  { label: "Payout Volume", value: formatNGN(developerStats.payoutVolume), icon: <ArrowUpOutlined />, color: "#ff4d4f" },
                ].map(({ label, value, icon, color }) => (
                  <Col span={12} key={label}>
                    <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "10px 14px", display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: `${color}15`, border: `1px solid ${color}30`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        {icon}
                      </div>
                      <div>
                        <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 10, display: "block" }}>{label}</Text>
                        <span style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>{value}</span>
                      </div>
                    </div>
                  </Col>
                ))}
              </Row>
            </div>
          </>
        )}

        {/* Developer Customers — from getAdminDeveloperCustomers */}
        {developer && (
          <>
            <Divider style={{ borderColor: "rgba(255,255,255,0.07)", margin: "16px 0" }} />
            <DeveloperCustomersSection developerId={developer.id} canReview={canReview} />
          </>
        )}

        <Divider style={{ borderColor: "rgba(255,255,255,0.07)", margin: "16px 0" }} />

        {/* Documents Section */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              KYC Documents
            </Text>
            {docs.length > 0 && (
              <Space size={6}>
                {docSummary.verified > 0 && <Tag color="success" style={{ borderRadius: 6, fontSize: 11 }}>{docSummary.verified} verified</Tag>}
                {docSummary.pending > 0 && <Tag color="warning" style={{ borderRadius: 6, fontSize: 11 }}>{docSummary.pending} pending</Tag>}
                {docSummary.flagged > 0 && <Tag color="error" style={{ borderRadius: 6, fontSize: 11 }}>{docSummary.flagged} flagged</Tag>}
              </Space>
            )}
          </div>

          {docsLoading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
              <Spin size="large" />
            </div>
          ) : docs.length === 0 ? (
            <div style={{
              background: "rgba(255,255,255,0.02)",
              border: "1px dashed rgba(255,255,255,0.1)",
              borderRadius: 10,
              padding: "32px 24px",
              textAlign: "center",
            }}>
              <FilePdfOutlined style={{ fontSize: 32, color: "rgba(255,255,255,0.15)", marginBottom: 12 }} />
              <Text style={{ color: "rgba(255,255,255,0.3)", display: "block" }}>
                No documents uploaded yet
              </Text>
            </div>
          ) : (
            <>
              {hasFlags && developer.kycStatus === "PENDING" && (
                <Alert
                  type="warning"
                  showIcon
                  message={`${flaggedDocs.length} document${flaggedDocs.length > 1 ? "s" : ""} flagged — resolve or reject before approving`}
                  style={{ borderRadius: 8, marginBottom: 12 }}
                />
              )}
              {allReviewed && !hasFlags && developer.kycStatus === "PENDING" && (
                <Alert
                  type="success"
                  showIcon
                  message="All documents reviewed — ready to approve"
                  style={{ borderRadius: 8, marginBottom: 12 }}
                />
              )}
              {docs.map(doc => (
                <DocCard
                  key={doc.id}
                  doc={doc}
                  onFlag={handleFlag}
                  onClearFlag={handleClearFlag}
                  onPreview={setPreviewDoc}
                />
              ))}
            </>
          )}
        </div>
      </Drawer>

      {/* Document preview modal */}
      <DocPreviewModal
        doc={previewDoc}
        open={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      {/* Rejection modal */}
      <RejectModal
        open={rejectModalOpen}
        developer={developer}
        flaggedDocs={flaggedDocs}
        onConfirm={handleReject}
        onCancel={() => setRejectModalOpen(false)}
        loading={actionLoading === "reject"}
      />

      {/* Verify Modal */}
      <VerifyModal
        open={verifyModalOpen}
        developer={developer}
        onConfirm={handleVerify}
        onCancel={() => setVerifyModalOpen(false)}
        loading={actionLoading === "verify"}
      />

      {/* Enable Live Confirmation Modal */}
      <Modal
        open={liveConfirmOpen}
        onCancel={() => setLiveConfirmOpen(false)}
        title={
          <span style={{ color: "#00d4ff" }}>
            <RocketOutlined style={{ marginRight: 8 }} />
            Enable LIVE Mode
          </span>
        }
        footer={
          <Space>
            <Button onClick={() => setLiveConfirmOpen(false)} style={{ borderRadius: 8 }}>Cancel</Button>
            <Button
              type="primary"
              loading={actionLoading === "live"}
              onClick={handleEnableLive}
              style={{
                borderRadius: 8,
                background: "linear-gradient(135deg, #00d4ff, #0066cc)",
                border: "none",
              }}
            >
              Confirm Enable LIVE
            </Button>
          </Space>
        }
        styles={{
          header: { background: "#0d1a3a", borderBottom: "1px solid rgba(255,255,255,0.07)" },
          body: { background: "#0d1a3a" },
        }}
      >
        <div style={{ paddingTop: 8 }}>
          <Text style={{ color: "rgba(255,255,255,0.65)" }}>
            Are you sure you want to enable <strong style={{ color: "#fff" }}>LIVE</strong> mode for <strong style={{ color: "#fff" }}>{developer.businessName}</strong>?
          </Text>
          <div style={{ marginTop: 12, padding: "12px 16px", background: "rgba(0,212,255,0.06)", border: "1px solid rgba(0,212,255,0.15)", borderRadius: 8 }}>
            <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 12, display: "block", marginBottom: 4 }}>
              Current LIVE status
            </Text>
            <Tag color={developer.environment === "LIVE" ? "success" : "default"} style={{ borderRadius: 6 }}>
              {developer.environment === "LIVE" ? "Already LIVE" : "Sandbox"}
            </Tag>
            {developerProfile?.liveEnabled && (
              <Tag color="success" style={{ borderRadius: 6, marginLeft: 8 }}>LIVE enabled</Tag>
            )}
          </div>
          <Alert
            style={{ marginTop: 12, borderRadius: 8 }}
            type="warning"
            showIcon
            message="This is an operational action. LIVE mode enables real transaction processing."
          />
        </div>
      </Modal>
    </>
  );
}
