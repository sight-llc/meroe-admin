import { useEffect, useState } from "react";
import { Table, Tag, Button, Space, Typography, Tabs, Badge, Tooltip, Alert } from "antd";
import { ClockCircleOutlined, FileSearchOutlined } from "@ant-design/icons";
import { listAdminDevelopers, type AdminDeveloperListItem } from "../../api/adminDevelopers";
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
  const role = getStoredAdminRole();
  const canReview = hasAdminRole("APPROVER", role);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listAdminDevelopers()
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
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load developers.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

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
      render: (e: string) => (
        <Tag color={e === "LIVE" ? "geekblue" : "default"} style={{ borderRadius: 6 }}>{e}</Tag>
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
