import { useEffect, useState } from "react";
import { Table, Tag, Input, Typography, Select, Space, Alert, Button, Modal, message, Tooltip } from "antd";
import { SearchOutlined, CheckCircleOutlined, CloseCircleOutlined, EyeOutlined } from "@ant-design/icons";
import { listAdminCustomers, reviewAdminCustomerKyc, listAdminPendingKycCustomers, type AdminCustomer } from "../../api/adminCustomers";
import { getStoredAdminRole, hasAdminRole } from "../../api/adminClient";

const { Title, Text } = Typography;
const { TextArea } = Input;

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "success",
  SUSPENDED: "error",
  CLOSING: "warning",
  CLOSED: "default",
};

const KYC_TIER_COLORS: Record<string, string> = {
  TIER_0: "default",
  TIER_1: "blue",
  TIER_2: "geekblue",
};

const KYC_REVIEW_COLORS: Record<string, string> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "error",
  NOT_SUBMITTED: "default",
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [kycTierFilter, setKycTierFilter] = useState<string | undefined>();
  const [kycReviewFilter, setKycReviewFilter] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("all");
  const [kycModalOpen, setKycModalOpen] = useState(false);
  const [kycCustomer, setKycCustomer] = useState<AdminCustomer | null>(null);
  const [kycAction, setKycAction] = useState<"approve" | "reject" | null>(null);
  const [kycTier, setKycTier] = useState<string>("TIER_1");
  const [kycReason, setKycReason] = useState("");
  const [kycSubmitting, setKycSubmitting] = useState(false);

  const role = getStoredAdminRole();
  const canReview = hasAdminRole("APPROVER", role);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const fetcher = activeTab === "kyc"
      ? listAdminPendingKycCustomers()
      : listAdminCustomers({ limit: 200 });

    fetcher
      .then((items) => {
        if (!active) return;
        setCustomers(items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load customers.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [activeTab]);

  const filtered = customers.filter((c) => {
    const matchSearch =
      !search ||
      c.fullName.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.externalRef.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || c.status === statusFilter;
    const matchKycTier = !kycTierFilter || c.kycTier === kycTierFilter;
    const matchKycReview = !kycReviewFilter || c.kycReviewStatus === kycReviewFilter;
    return matchSearch && matchStatus && matchKycTier && matchKycReview;
  });

  const handleOpenKycModal = (customer: AdminCustomer, action: "approve" | "reject") => {
    setKycCustomer(customer);
    setKycAction(action);
    setKycTier("TIER_1");
    setKycReason("");
    setKycModalOpen(true);
  };

  const handleSubmitKyc = async () => {
    if (!kycCustomer) return;
    setKycSubmitting(true);
    try {
      await reviewAdminCustomerKyc(kycCustomer.id, {
        approve: kycAction === "approve",
        tier: kycAction === "approve" ? kycTier : undefined,
        reason: kycAction === "reject" ? kycReason : undefined,
      });
      message.success(`KYC ${kycAction === "approve" ? "approved" : "rejected"} for ${kycCustomer.fullName}`);
      setCustomers((prev) => prev.map((c) =>
        c.id === kycCustomer.id
          ? { ...c, kycReviewStatus: kycAction === "approve" ? "APPROVED" : "REJECTED", kycTier: kycAction === "approve" ? kycTier : c.kycTier }
          : c
      ));
      setKycModalOpen(false);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "KYC review failed");
    } finally {
      setKycSubmitting(false);
    }
  };

  const columns = [
    {
      title: "Customer",
      dataIndex: "fullName",
      key: "fullName",
      render: (name: string, r: AdminCustomer) => (
        <div>
          <div style={{ color: "#fff", fontWeight: 600 }}>{name}</div>
          <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>{r.email}</div>
        </div>
      ),
    },
    {
      title: "Developer",
      dataIndex: "appId",
      render: (v: string) => (
        <span style={{
          background: "rgba(0,212,255,0.08)",
          border: "1px solid rgba(0,212,255,0.2)",
          borderRadius: 6,
          padding: "2px 8px",
          fontSize: 12,
          color: "#00d4ff",
        }}>{v}</span>
      ),
    },
    {
      title: "External Ref",
      dataIndex: "externalRef",
      render: (v: string) => (
        <span style={{ fontFamily: "monospace", color: "rgba(255,255,255,0.45)", fontSize: 12 }}>
          {v || "—"}
        </span>
      ),
    },
    {
      title: "KYC Tier",
      dataIndex: "kycTier",
      render: (v: string) => (
        <Tag color={KYC_TIER_COLORS[v] || "default"} style={{ borderRadius: 6, fontWeight: 500 }}>
          {v.replace("_", " ")}
        </Tag>
      ),
    },
    {
      title: "KYC Status",
      dataIndex: "kycReviewStatus",
      render: (v: string) => (
        <Tag color={KYC_REVIEW_COLORS[v] || "default"} style={{ borderRadius: 6 }}>
          {v ? v.replace("_", " ") : "N/A"}
        </Tag>
      ),
    },
    {
      title: "Account Status",
      dataIndex: "status",
      render: (v: string) => (
        <Tag color={STATUS_COLORS[v] || "default"} style={{ borderRadius: 6 }}>{v}</Tag>
      ),
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      render: (v: string) => (
        <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>
          {new Date(v).toLocaleDateString()}
        </span>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_: unknown, r: AdminCustomer) =>
        r.kycReviewStatus === "PENDING" && canReview ? (
          <Space>
            <Tooltip title="Approve KYC">
              <Button
                size="small"
                icon={<CheckCircleOutlined />}
                onClick={() => handleOpenKycModal(r, "approve")}
                style={{ borderRadius: 6, color: "#52c41a", borderColor: "#52c41a" }}
              />
            </Tooltip>
            <Tooltip title="Reject KYC">
              <Button
                size="small"
                icon={<CloseCircleOutlined />}
                onClick={() => handleOpenKycModal(r, "reject")}
                style={{ borderRadius: 6, color: "#ff4d4f", borderColor: "#ff4d4f" }}
              />
            </Tooltip>
          </Space>
        ) : (
          <span style={{ color: "rgba(255,255,255,0.2)", fontSize: 12 }}>—</span>
        ),
    },
  ];

  const pendingKycCount = customers.filter((c) => c.kycReviewStatus === "PENDING").length;

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0, color: "#fff" }}>
          Global Customer View
        </Title>
        <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>
          Cross-developer customer search, KYC review, and account inspection
        </Text>
      </div>

      {error ? <Alert type="error" message={error} style={{ marginBottom: 16 }} /> : null}

      <div style={{ marginBottom: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Button
          type={activeTab === "all" ? "primary" : "default"}
          onClick={() => setActiveTab("all")}
          style={{ borderRadius: 6 }}
        >
          All Customers
        </Button>
        <Button
          type={activeTab === "kyc" ? "primary" : "default"}
          onClick={() => setActiveTab("kyc")}
          style={{ borderRadius: 6 }}
          danger={activeTab === "kyc"}
        >
          Pending KYC {pendingKycCount > 0 ? `(${pendingKycCount})` : ""}
        </Button>
      </div>

      <Space style={{ marginBottom: 16, flexWrap: "wrap" }}>
        <Input
          prefix={<SearchOutlined style={{ color: "rgba(255,255,255,0.3)" }} />}
          placeholder="Search by name, email, or external ref..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 320, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", borderRadius: 8 }}
          allowClear
        />
        <Select
          placeholder="Account status"
          allowClear
          onChange={setStatusFilter}
          style={{ width: 160, borderRadius: 8 }}
          options={["ACTIVE", "SUSPENDED", "CLOSING", "CLOSED"].map((s) => ({ label: s, value: s }))}
        />
        <Select
          placeholder="KYC tier"
          allowClear
          onChange={setKycTierFilter}
          style={{ width: 140, borderRadius: 8 }}
          options={["TIER_0", "TIER_1", "TIER_2"].map((s) => ({ label: s.replace("_", " "), value: s }))}
        />
        <Select
          placeholder="KYC review status"
          allowClear
          onChange={setKycReviewFilter}
          style={{ width: 180, borderRadius: 8 }}
          options={["PENDING", "APPROVED", "REJECTED", "NOT_SUBMITTED"].map((s) => ({ label: s.replace("_", " "), value: s }))}
        />
        <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 13 }}>
          {filtered.length} result{filtered.length !== 1 ? "s" : ""}
        </Text>
      </Space>

      <Table
        dataSource={filtered}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 10 }}
        locale={{ emptyText: <span style={{ color: "rgba(255,255,255,0.35)" }}>No customers found</span> }}
        style={{ borderRadius: 12, overflow: "hidden" }}
      />

      {/* KYC Review Modal */}
      <Modal
        open={kycModalOpen}
        onCancel={() => setKycModalOpen(false)}
        title={
          <span style={{ color: kycAction === "approve" ? "#52c41a" : "#ff4d4f" }}>
            {kycAction === "approve" ? "✓ Approve KYC" : "✕ Reject KYC"} — {kycCustomer?.fullName}
          </span>
        }
        footer={
          <Space>
            <Button onClick={() => setKycModalOpen(false)} style={{ borderRadius: 8 }}>Cancel</Button>
            <Button
              type="primary"
              danger={kycAction === "reject"}
              loading={kycSubmitting}
              disabled={kycAction === "reject" && !kycReason.trim()}
              onClick={handleSubmitKyc}
              style={{
                borderRadius: 8,
                background: kycAction === "approve" ? "linear-gradient(135deg, #52c41a, #389e0d)" : undefined,
                border: "none",
              }}
            >
              {kycAction === "approve" ? "Approve KYC" : "Reject KYC"}
            </Button>
          </Space>
        }
        styles={{
          header: { background: "#0d1a3a", borderBottom: "1px solid rgba(255,255,255,0.07)" },
          body: { background: "#0d1a3a" },
        }}
      >
        <div style={{ paddingTop: 8 }}>
          {kycAction === "approve" ? (
            <div style={{ marginBottom: 16 }}>
              <Text style={{ color: "rgba(255,255,255,0.55)", display: "block", marginBottom: 8, fontSize: 13 }}>
                Select the KYC tier to assign:
              </Text>
              <Select
                value={kycTier}
                onChange={setKycTier}
                style={{ width: "100%" }}
                options={[
                  { label: "Tier 1 — Basic", value: "TIER_1" },
                  { label: "Tier 2 — Enhanced (BVN required)", value: "TIER_2" },
                ]}
              />
            </div>
          ) : (
            <div style={{ marginBottom: 16 }}>
              <Text style={{ color: "rgba(255,255,255,0.55)", display: "block", marginBottom: 8, fontSize: 13 }}>
                Provide a reason for rejection:
              </Text>
              <TextArea
                rows={3}
                placeholder="e.g. Invalid identification document"
                value={kycReason}
                onChange={(e) => setKycReason(e.target.value)}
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
    </div>
  );
}