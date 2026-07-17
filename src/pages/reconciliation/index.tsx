import { useEffect, useState } from "react";
import { Table, Tag, Button, Typography, Tabs, Badge, message, Space, Tooltip, Alert } from "antd";
import { RollbackOutlined } from "@ant-design/icons";
import { listAdminReconciliationMisdirected, listAdminReconciliationUnmatched, resolveAdminMisdirectedPayment, type AdminMisdirectedPayment, type AdminReconciliationUnmatchedEntry } from "../../api/adminReconciliation";

const { Title, Text } = Typography;

function formatNGN(val: number) {
  return `₦${val.toLocaleString()}`;
}

const STATUS_CONFIG: Record<string, { color: string; label: string }> = {
  MATCHED: { color: "success", label: "Matched" },
  UNMATCHED: { color: "warning", label: "Unmatched" },
  MISDIRECTED: { color: "error", label: "Misdirected" },
  DUPLICATE: { color: "orange", label: "Duplicate" },
};

type ReconciliationRow = {
  id: string;
  customerName: string;
  amount: number;
  status: string;
  senderName: string;
  senderBank: string;
  flagReason: string | null;
  createdAt: string;
  resolvedAt: string | null;
};

export default function ReconciliationPage() {
  const [entries, setEntries] = useState<ReconciliationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refunding, setRefunding] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([listAdminReconciliationUnmatched("SANDBOX", 100), listAdminReconciliationMisdirected("SANDBOX", undefined, 100)])
      .then(([unmatched, misdirected]) => {
        if (!active) return;
        const mapped = [
          ...unmatched.map((entry: AdminReconciliationUnmatchedEntry) => ({
            id: entry.reconResultId,
            customerName: entry.customerId,
            amount: entry.amount,
            status: entry.outcome,
            senderName: entry.senderName,
            senderBank: entry.senderBank,
            flagReason: entry.notes,
            createdAt: entry.occurredAt,
            resolvedAt: null,
          })),
          ...misdirected.map((entry: AdminMisdirectedPayment) => ({
            id: entry.id,
            customerName: entry.receivedByCustomerId,
            amount: entry.amount,
            status: "MISDIRECTED",
            senderName: entry.senderName,
            senderBank: entry.senderBank,
            flagReason: entry.flagReason || null,
            createdAt: entry.occurredAt,
            resolvedAt: entry.resolutionStatus === "RESOLVED" ? new Date().toISOString() : null,
          })),
        ];
        setEntries(mapped);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load reconciliation queue.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleRefund = async (id: string) => {
    setRefunding(id);
    try {
      await resolveAdminMisdirectedPayment(id);
      message.success("Resolution submitted — misdirected payment moved to the next review step");
      setEntries((prev) => prev.map((e) => e.id === id ? { ...e, resolvedAt: new Date().toISOString() } : e));
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Resolution failed");
    } finally {
      setRefunding(null);
    }
  };

  const pending = entries.filter((e) => e.resolvedAt === null);
  const all = entries;

  const columns = [
    {
      title: "Customer",
      dataIndex: "customerName",
      render: (v: string) => <span style={{ color: "#fff", fontWeight: 600 }}>{v}</span>,
    },
    {
      title: "Amount",
      dataIndex: "amount",
      render: (v: number) => <span style={{ color: "#73d13d", fontWeight: 600 }}>{formatNGN(v)}</span>,
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (v: string) => {
        const cfg = STATUS_CONFIG[v] || { color: "default", label: v };
        return <Tag color={cfg.color} style={{ borderRadius: 6, fontWeight: 500 }}>{cfg.label}</Tag>;
      },
    },
    {
      title: "Sender",
      render: (_: unknown, r: ReconciliationRow) => (
        <div>
          <div style={{ color: "rgba(255,255,255,0.8)", fontSize: 13 }}>{r.senderName}</div>
          <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>{r.senderBank}</div>
        </div>
      ),
    },
    {
      title: "Flag Reason",
      dataIndex: "flagReason",
      render: (v: string | null) =>
        v ? (
          <Tag color="red" style={{ borderRadius: 6, fontFamily: "monospace", fontSize: 11 }}>{v}</Tag>
        ) : (
          <span style={{ color: "rgba(255,255,255,0.2)" }}>—</span>
        ),
    },
    {
      title: "Time",
      dataIndex: "createdAt",
      render: (v: string) => (
        <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>
          {new Date(v).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
      ),
    },
    {
      title: "Action",
      render: (_: unknown, r: ReconciliationRow) =>
        r.status === "MISDIRECTED" && !r.resolvedAt ? (
          <Tooltip title="Resolve the misdirected payment through the admin API">
            <Button
              size="small"
              icon={<RollbackOutlined />}
              loading={refunding === r.id}
              onClick={() => handleRefund(r.id)}
              style={{
                background: "rgba(255,77,79,0.1)",
                borderColor: "#ff4d4f",
                color: "#ff4d4f",
                borderRadius: 6,
              }}
            >
              Resolve
            </Button>
          </Tooltip>
        ) : r.resolvedAt ? (
          <span style={{ color: "#52c41a", fontSize: 12 }}>✓ Resolved</span>
        ) : (
          <span style={{ color: "rgba(255,255,255,0.2)", fontSize: 12 }}>—</span>
        ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0, color: "#fff" }}>Reconciliation</Title>
        <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>
          System-wide payment matching queue and misdirected payment resolution
        </Text>
      </div>

      {error ? <Alert type="error" message={error} style={{ marginBottom: 16 }} /> : null}

      <Space style={{ marginBottom: 20 }}>
        {Object.entries(STATUS_CONFIG).map(([status, cfg]) => {
          const count = entries.filter((e) => e.status === status).length;
          return count > 0 ? (
            <div key={status} style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 8,
              padding: "8px 16px",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}>
              <Tag color={cfg.color} style={{ margin: 0, borderRadius: 4 }}>{cfg.label}</Tag>
              <span style={{ color: "#fff", fontWeight: 700 }}>{count}</span>
            </div>
          ) : null;
        })}
      </Space>

      <Tabs
        defaultActiveKey="pending"
        items={[
          {
            key: "pending",
            label: (
              <span>
                Needs Attention
                {pending.length > 0 && <Badge count={pending.length} style={{ marginLeft: 8, backgroundColor: "#fa8c16" }} />}
              </span>
            ),
            children: (
              <Table
                dataSource={pending}
                columns={columns}
                rowKey="id"
                loading={loading}
                pagination={false}
                locale={{ emptyText: <span style={{ color: "rgba(255,255,255,0.35)" }}>All payments reconciled</span> }}
                style={{ borderRadius: 12, overflow: "hidden" }}
              />
            ),
          },
          {
            key: "all",
            label: `All Today (${all.length})`,
            children: (
              <Table
                dataSource={all}
                columns={columns}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 10 }}
                style={{ borderRadius: 12, overflow: "hidden" }}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
