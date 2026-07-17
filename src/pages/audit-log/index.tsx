import { useEffect, useState } from "react";
import { Table, Tag, Typography, Input, Collapse, Alert } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { listAdminAuditLog, type AdminAuditEntry } from "../../api/adminAudit";

const { Title, Text } = Typography;

const ACTION_COLORS: Record<string, string> = {
  APPROVE_KYC: "success",
  REJECT_KYC: "error",
  SUSPEND_DEVELOPER: "error",
  ENABLE_LIVE: "geekblue",
  TRIGGER_JOB: "blue",
  REPLAY_DEAD_LETTER: "warning",
  VERIFY_LEDGER: "purple",
  INITIATE_REFUND: "orange",
};

type AuditLogEntry = AdminAuditEntry & { adminEmail: string; targetType: string; targetId: string; payload: Record<string, unknown>; ipAddress: string };

export default function AuditLogPage() {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listAdminAuditLog({ limit: 200 })
      .then((items) => {
        if (!active) return;
        setEntries(items.map((entry) => ({
          ...entry,
          adminEmail: entry.actorEmail,
          targetType: entry.targetType,
          targetId: entry.targetId,
          payload: entry.metadata,
          ipAddress: "unknown",
        })));
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load audit log.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = entries.filter((e) =>
    !search ||
    e.action.toLowerCase().includes(search.toLowerCase()) ||
    e.adminEmail.toLowerCase().includes(search.toLowerCase()) ||
    e.targetId.toLowerCase().includes(search.toLowerCase()) ||
    e.targetType.toLowerCase().includes(search.toLowerCase())
  );

  const columns = [
    {
      title: "Time",
      dataIndex: "createdAt",
      render: (v: string) => (
        <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 12, fontFamily: "monospace" }}>
          {new Date(v).toLocaleString()}
        </span>
      ),
    },
    {
      title: "Admin",
      dataIndex: "adminEmail",
      render: (v: string) => <span style={{ color: "#00d4ff", fontSize: 13 }}>{v}</span>,
    },
    {
      title: "Action",
      dataIndex: "action",
      render: (v: string) => (
        <Tag color={ACTION_COLORS[v] || "default"} style={{ borderRadius: 6, fontFamily: "monospace", fontSize: 11, fontWeight: 600 }}>
          {v}
        </Tag>
      ),
    },
    {
      title: "Target",
      render: (_: unknown, r: AuditLogEntry) => (
        <div>
          <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 12 }}>{r.targetType} / </span>
          <span style={{ fontFamily: "monospace", color: "rgba(255,255,255,0.65)", fontSize: 12 }}>{r.targetId}</span>
        </div>
      ),
    },
    {
      title: "IP Address",
      dataIndex: "ipAddress",
      render: (v: string) => <span style={{ fontFamily: "monospace", color: "rgba(255,255,255,0.3)", fontSize: 12 }}>{v}</span>,
    },
    {
      title: "Payload",
      dataIndex: "payload",
      render: (v: Record<string, unknown>) => (
        Object.keys(v).length === 0 ? (
          <span style={{ color: "rgba(255,255,255,0.2)", fontSize: 12 }}>—</span>
        ) : (
          <Collapse
            ghost
            items={[{ key: "1", label: <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 12 }}>View</span>, children: <pre style={{ color: "#73d13d", fontSize: 11, margin: 0, background: "rgba(115,209,61,0.05)", padding: 8, borderRadius: 4 }}>{JSON.stringify(v, null, 2)}</pre> }]}
          />
        )
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0, color: "#fff" }}>Audit Log</Title>
        <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>
          Immutable record of all admin actions on the platform
        </Text>
      </div>

      {error ? <Alert type="error" message={error} style={{ marginBottom: 16 }} /> : null}

      <Input
        prefix={<SearchOutlined style={{ color: "rgba(255,255,255,0.3)" }} />}
        placeholder="Search by action, admin, target type, or target ID..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        allowClear
        style={{
          width: 380,
          marginBottom: 16,
          background: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(255,255,255,0.1)",
          color: "#fff",
          borderRadius: 8,
        }}
      />

      <Table
        dataSource={filtered}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 15 }}
        locale={{ emptyText: <span style={{ color: "rgba(255,255,255,0.35)" }}>No audit entries found</span> }}
        style={{ borderRadius: 12, overflow: "hidden" }}
      />
    </div>
  );
}
