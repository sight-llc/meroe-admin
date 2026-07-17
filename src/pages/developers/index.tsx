import { useEffect, useState } from "react";
import { Table, Tag, Button, Space, Typography, Tabs, Badge, Tooltip, Alert, Input, Select, Row, Col, Card } from "antd";
import { ClockCircleOutlined, FileSearchOutlined, SearchOutlined } from "@ant-design/icons";
import { listAdminDevelopers, getAdminDeveloperStats, type AdminDeveloperListItem, type AdminDeveloperStats } from "../../api/adminDevelopers";
import { getStoredAdminRole, hasAdminRole } from "../../api/adminClient";
import DeveloperDrawer from "../../components/DeveloperDrawer";

const { Title, Text } = Typography;

function formatNGN(val: number) {
  if (val >= 1_000_000_000) return `₦${(val / 1_000_000_000).toFixed(1)}B`;
  if (val >= 1_000_000) return `₦${(val / 1_000_000).toFixed(1)}M`;
  return val === 0 ? "—" : `₦${val.toLocaleString()}`;
}

type DeveloperRow = AdminDeveloperListItem & {
  businessName: string;
  kycStatus: "PENDING" | "APPROVED" | "REJECTED";
  status: "ACTIVE" | "SUSPENDED";
  totalCustomers: number;
  totalVolume: number;
};

export default function DevelopersPage() {
  const [devs, setDevs] = useState<DeveloperRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDev, setSelectedDev] = useState<DeveloperRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [verificationFilter, setVerificationFilter] = useState<string | undefined>();
  const [envFilter, setEnvFilter] = useState<string | undefined>();
  const [statsCache, setStatsCache] = useState<Record<string, AdminDeveloperStats>>({});

  const role = getStoredAdminRole();
  const canReview = hasAdminRole("APPROVER", role);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const query: Record<string, string | number | undefined> = {};
    if (search) query.q = search;
    if (statusFilter) query.status = statusFilter;
    if (verificationFilter) query.verificationStatus = verificationFilter;
    if (envFilter) query.environment = envFilter;

    listAdminDevelopers(query)
      .then((items) => {
        if (!active) return;
        const mapped = items.map((item) => ({
          ...item,
          businessName: item.company || item.name,
          kycStatus: item.verificationStatus === "APPROVED" ? "APPROVED" : item.verificationStatus === "REJECTED" ? "REJECTED" : "PENDING",
          status: item.status === "ACTIVE" ? "ACTIVE" : "SUSPENDED",
          totalCustomers: 0,
          totalVolume: 0,
        })) as DeveloperRow[];
        setDevs(mapped);
        setError(null);

        // Fetch stats for each developer in parallel
        items.forEach((item) => {
          getAdminDeveloperStats(item.id).then((stats) => {
            if (!active) return;
            setStatsCache((prev) => ({ ...prev, [item.id]: stats }));
            setDevs((prev) => prev.map((d) =>
              d.id === item.id
                ? { ...d, totalCustomers: stats.customers, totalVolume: stats.inboundVolume + stats.payoutVolume }
                : d
            ));
          }).catch(() => {});
        });
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load developers.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [search, statusFilter, verificationFilter, envFilter]);

  const kycQueue = devs.filter((d) => d.kycStatus === "PENDING");

  const handleUpdate = (updated: any) => {
    setDevs((prev) => prev.map((d) => d.id === updated.id ? { ...d, ...updated } : d));
  };

  const columns = [
    {
      title: "Business",
      dataIndex: "businessName",
      key: "businessName",
      render: (name: string, r: DeveloperRow) => (
        <div>
          <div style={{ color: "#fff", fontWeight: 600 }}>{name}</div>
          <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>{r.email}</div>
        </div>
      ),
    },
    {
      title: "KYC",
      dataIndex: "kycStatus",
      key: "kycStatus",
      render: (s: string) => (
        <Tag
          color={s === "APPROVED" ? "success" : s === "REJECTED" ? "error" : "warning"}
          icon={s === "PENDING" ? <ClockCircleOutlined /> : undefined}
          style={{ borderRadius: 6, fontWeight: 500 }}
        >
          {s}
        </Tag>
      ),
    },
    {
      title: "Environment",
      dataIndex: "environment",
      render: (e: string, r: DeveloperRow) => (
        <Space>
          <Tag color={e === "LIVE" ? "geekblue" : "default"} style={{ borderRadius: 6 }}>{e}</Tag>
          {r.liveEnabled && <Tag color="success" style={{ borderRadius: 6, fontSize: 10 }}>LIVE OK</Tag>}
          {r.frozen && <Tag color="error" style={{ borderRadius: 6, fontSize: 10 }}>FROZEN</Tag>}
        </Space>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (s: string) => (
        <Badge
          status={s === "ACTIVE" ? "success" : "error"}
          text={<span style={{ color: "rgba(255,255,255,0.65)", fontSize: 13 }}>{s}</span>}
        />
      ),
    },
    {
      title: "Customers",
      dataIndex: "totalCustomers",
      render: (v: number) => <span style={{ color: "rgba(255,255,255,0.65)" }}>{v.toLocaleString()}</span>,
    },
    {
      title: "Volume",
      dataIndex: "totalVolume",
      render: (v: number) => <span style={{ color: "#73d13d", fontWeight: 500 }}>{formatNGN(v)}</span>,
    },
    {
      title: "Actions",
      key: "actions",
      render: (_: unknown, r: DeveloperRow) => (
        <Space>
          <Tooltip title={r.kycStatus === "PENDING" ? "Review KYC status" : "View developer details"}>
            <Button
              size="small"
              icon={<FileSearchOutlined />}
              disabled={!canReview}
              onClick={(e) => { e.stopPropagation(); setSelectedDev(r); }}
              style={{
                borderRadius: 6,
                background: r.kycStatus === "PENDING" ? "rgba(250,140,22,0.1)" : "rgba(255,255,255,0.05)",
                borderColor: r.kycStatus === "PENDING" ? "rgba(250,140,22,0.4)" : "rgba(255,255,255,0.12)",
                color: r.kycStatus === "PENDING" ? "#fa8c16" : "rgba(255,255,255,0.5)",
                fontWeight: r.kycStatus === "PENDING" ? 600 : 400,
              }}
            >
              {r.kycStatus === "PENDING" ? "Review Docs" : "View"}
            </Button>
          </Tooltip>
        </Space>
      ),
    },
  ];

  const tableProps = {
    columns,
    rowKey: "id",
    loading,
    pagination: { pageSize: 10 },
    style: { borderRadius: 12, overflow: "hidden" },
    onRow: (r: DeveloperRow) => ({
      onClick: () => setSelectedDev(r),
      style: { cursor: "pointer" },
    }),
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0, color: "#fff" }}>Developer Management</Title>
        <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>
          Review developers, approve or reject KYC, and enable live mode where permitted
        </Text>
      </div>

      {error ? <Alert type="error" message={error} style={{ marginBottom: 16 }} /> : null}

      <Space style={{ marginBottom: 16, flexWrap: "wrap" }}>
        <Input
          prefix={<SearchOutlined style={{ color: "rgba(255,255,255,0.3)" }} />}
          placeholder="Search by name, email, or company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 280, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", borderRadius: 8 }}
          allowClear
        />
        <Select
          placeholder="Status"
          allowClear
          onChange={setStatusFilter}
          style={{ width: 140, borderRadius: 8 }}
          options={["ACTIVE", "SUSPENDED"].map((s) => ({ label: s, value: s }))}
        />
        <Select
          placeholder="Verification"
          allowClear
          onChange={setVerificationFilter}
          style={{ width: 160, borderRadius: 8 }}
          options={["PENDING", "APPROVED", "REJECTED"].map((s) => ({ label: s, value: s }))}
        />
        <Select
          placeholder="Environment"
          allowClear
          onChange={setEnvFilter}
          style={{ width: 150, borderRadius: 8 }}
          options={["SANDBOX", "LIVE"].map((s) => ({ label: s, value: s }))}
        />
        <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 13 }}>
          {devs.length} result{devs.length !== 1 ? "s" : ""}
        </Text>
      </Space>

      <Tabs
        defaultActiveKey="kyc"
        items={[
          {
            key: "kyc",
            label: (
              <span>
                KYC Queue
                {kycQueue.length > 0 && (
                  <Badge count={kycQueue.length} style={{ marginLeft: 8, backgroundColor: "#fa8c16" }} />
                )}
              </span>
            ),
            children: (
              <Table
                {...tableProps}
                dataSource={kycQueue}
                locale={{ emptyText: <span style={{ color: "rgba(255,255,255,0.35)" }}>No pending KYC applications</span> }}
              />
            ),
          },
          {
            key: "all",
            label: `All Developers (${devs.length})`,
            children: <Table {...tableProps} dataSource={devs} />,
          },
        ]}
      />

      <DeveloperDrawer
        developer={selectedDev}
        open={!!selectedDev}
        onClose={() => setSelectedDev(null)}
        onUpdate={handleUpdate}
      />
    </div>
  );
}