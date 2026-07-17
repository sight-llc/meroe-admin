import { useEffect, useState } from "react";
import { Table, Tag, Input, Typography, Select, Space, Alert } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { listAdminCustomers, type AdminCustomer } from "../../api/adminCustomers";

const { Title, Text } = Typography;

function formatNGN(val: number) {
  return `₦${val.toLocaleString()}`;
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "success",
  SUSPENDED: "error",
  CLOSING: "warning",
  CLOSED: "default",
};

const KYC_COLORS: Record<string, string> = {
  TIER_0: "default",
  TIER_1: "blue",
  TIER_2: "geekblue",
};

type CustomerRow = AdminCustomer & {
  developerName: string;
  accountStatus: string;
  balance: number;
  nuban: string;
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [kycFilter, setKycFilter] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listAdminCustomers({ limit: 200 })
      .then((items) => {
        if (!active) return;
        const mapped = items.map((item) => ({
          ...item,
          developerName: item.appId,
          accountStatus: item.status,
          balance: 0,
          nuban: item.bvnMasked || "—",
        })) as CustomerRow[];
        setCustomers(mapped);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load customers.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = customers.filter((c) => {
    const matchSearch =
      !search ||
      c.fullName.toLowerCase().includes(search.toLowerCase()) ||
      c.nuban.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.developerName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || c.accountStatus === statusFilter;
    const matchKyc = !kycFilter || c.kycTier === kycFilter;
    return matchSearch && matchStatus && matchKyc;
  });

  const columns = [
    {
      title: "Customer",
      dataIndex: "fullName",
      key: "fullName",
      render: (name: string, r: CustomerRow) => (
        <div>
          <div style={{ color: "#fff", fontWeight: 600 }}>{name}</div>
          <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>{r.email}</div>
        </div>
      ),
    },
    {
      title: "Developer",
      dataIndex: "developerName",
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
      title: "NUBAN",
      dataIndex: "nuban",
      render: (v: string) => <span style={{ fontFamily: "monospace", color: "rgba(255,255,255,0.65)", fontSize: 13 }}>{v}</span>,
    },
    {
      title: "KYC Tier",
      dataIndex: "kycTier",
      render: (v: string) => (
        <Tag color={KYC_COLORS[v] || "default"} style={{ borderRadius: 6, fontWeight: 500 }}>{v.replace("_", " ")}</Tag>
      ),
    },
    {
      title: "Account Status",
      dataIndex: "accountStatus",
      render: (v: string) => (
        <Tag color={STATUS_COLORS[v] || "default"} style={{ borderRadius: 6 }}>{v}</Tag>
      ),
    },
    {
      title: "Balance",
      dataIndex: "balance",
      render: (v: number) => (
        <span style={{ color: v > 0 ? "#73d13d" : "rgba(255,255,255,0.35)", fontWeight: v > 0 ? 600 : 400 }}>
          {v > 0 ? formatNGN(v) : "₦0"}
        </span>
      ),
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      render: (v: string) => <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>{new Date(v).toLocaleDateString()}</span>,
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0, color: "#fff" }}>
          Global Customer View
        </Title>
        <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>
          Cross-developer customer search and account inspection
        </Text>
      </div>

      {error ? <Alert type="error" message={error} style={{ marginBottom: 16 }} /> : null}

      <Space style={{ marginBottom: 16, flexWrap: "wrap" }}>
        <Input
          prefix={<SearchOutlined style={{ color: "rgba(255,255,255,0.3)" }} />}
          placeholder="Search by name, NUBAN, email, or developer..."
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
          onChange={setKycFilter}
          style={{ width: 140, borderRadius: 8 }}
          options={["TIER_0", "TIER_1", "TIER_2"].map((s) => ({ label: s.replace("_", " "), value: s }))}
        />
        <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 13 }}>{filtered.length} result{filtered.length !== 1 ? "s" : ""}</Text>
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
    </div>
  );
}
