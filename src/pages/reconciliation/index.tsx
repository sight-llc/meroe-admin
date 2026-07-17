import { useEffect, useState } from "react";
import { Table, Tag, Button, Typography, Tabs, Badge, message, Space, Tooltip, Alert, Modal, Input, Select } from "antd";
import { RollbackOutlined, PlusOutlined, DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { listAdminReconciliationMisdirected, listAdminReconciliationUnmatched, resolveAdminMisdirectedPayment, type AdminMisdirectedPayment, type AdminReconciliationUnmatchedEntry } from "../../api/adminReconciliation";
import { listAdminReconciliationRules, createAdminReconciliationRule, updateAdminReconciliationRule, deleteAdminReconciliationRule, type AdminReconciliationRule, type AdminReconciliationRulePayload } from "../../api/adminReconciliationRules";
import { getStoredAdminRole, hasAdminRole } from "../../api/adminClient";

const { Title, Text } = Typography;
const { TextArea } = Input;

function formatNGN(val: number) {
  return `₦${val.toLocaleString()}`;
}

const STATUS_CONFIG: Record<string, { color: string; label: string }> = {
  MATCHED: { color: "success", label: "Matched" },
  UNMATCHED: { color: "warning", label: "Unmatched" },
  MISDIRECTED: { color: "error", label: "Misdirected" },
  DUPLICATE: { color: "orange", label: "Duplicate" },
};

export default function ReconciliationPage() {
  const [entries, setEntries] = useState<AdminReconciliationUnmatchedEntry[]>([]);
  const [misdirected, setMisdirected] = useState<AdminMisdirectedPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Rules state
  const [rules, setRules] = useState<AdminReconciliationRule[]>([]);
  const [rulesLoading, setRulesLoading] = useState(false);
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AdminReconciliationRule | null>(null);
  const [ruleForm, setRuleForm] = useState<AdminReconciliationRulePayload>({
    name: "",
    priority: 1,
    matchCriteria: { maxAmount: 100000, senderMismatchOnly: true },
    action: "FLAG",
    enabled: true,
  });
  const [ruleSubmitting, setRuleSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const role = getStoredAdminRole();
  const canResolve = hasAdminRole("APPROVER", role);
  const isSuperAdmin = hasAdminRole("SUPER_ADMIN", role);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      listAdminReconciliationUnmatched("SANDBOX", 100),
      listAdminReconciliationMisdirected("SANDBOX", undefined, 100),
    ])
      .then(([unmatched, mis]) => {
        if (!active) return;
        setEntries(unmatched);
        setMisdirected(mis);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load reconciliation queue.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  // Load rules when the rules tab is selected
  useEffect(() => {
    loadRules();
  }, []);

  const loadRules = async () => {
    setRulesLoading(true);
    try {
      const data = await listAdminReconciliationRules();
      setRules(data);
    } catch {
      // silent
    } finally {
      setRulesLoading(false);
    }
  };

  const handleResolve = async (id: string) => {
    setResolving(id);
    try {
      await resolveAdminMisdirectedPayment(id);
      message.success("Resolution submitted — misdirected payment resolved");
      setMisdirected((prev) => prev.map((e) => e.id === id ? { ...e, resolutionStatus: "RESOLVED" } : e));
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Resolution failed");
    } finally {
      setResolving(null);
    }
  };

  const handleOpenRuleModal = (rule?: AdminReconciliationRule) => {
    if (rule) {
      setEditingRule(rule);
      setRuleForm({
        name: rule.name,
        priority: rule.priority,
        matchCriteria: rule.matchCriteria,
        action: rule.action,
        enabled: rule.enabled,
      });
    } else {
      setEditingRule(null);
      setRuleForm({
        name: "",
        priority: 1,
        matchCriteria: { maxAmount: 100000, senderMismatchOnly: true },
        action: "FLAG",
        enabled: true,
      });
    }
    setRuleModalOpen(true);
  };

  const handleSaveRule = async () => {
    setRuleSubmitting(true);
    try {
      if (editingRule) {
        await updateAdminReconciliationRule(editingRule.id, ruleForm);
        message.success("Rule updated");
      } else {
        await createAdminReconciliationRule(ruleForm);
        message.success("Rule created");
      }
      setRuleModalOpen(false);
      await loadRules();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to save rule");
    } finally {
      setRuleSubmitting(false);
    }
  };

  const handleDeleteRule = async (id: string) => {
    setDeleteConfirm(id);
    try {
      await deleteAdminReconciliationRule(id);
      message.success("Rule deleted");
      setRules((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to delete rule");
    } finally {
      setDeleteConfirm(null);
    }
  };

  const allMapped = [
    ...entries.map((entry) => ({
      id: entry.reconResultId,
      customerName: entry.customerId,
      amount: entry.amount,
      status: entry.outcome,
      senderName: entry.senderName,
      senderBank: entry.senderBank,
      flagReason: entry.notes,
      createdAt: entry.occurredAt,
      resolvedAt: null as string | null,
    })),
    ...misdirected.map((entry) => ({
      id: entry.id,
      customerName: entry.receivedByCustomerId,
      amount: entry.amount,
      status: "MISDIRECTED" as const,
      senderName: entry.senderName,
      senderBank: entry.senderBank,
      flagReason: entry.flagReason || null,
      createdAt: entry.occurredAt,
      resolvedAt: entry.resolutionStatus === "RESOLVED" ? new Date().toISOString() : null,
    })),
  ];

  const pending = allMapped.filter((e) => e.resolvedAt === null);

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
      render: (_: unknown, r: typeof allMapped[0]) => (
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
      render: (_: unknown, r: typeof allMapped[0]) =>
        r.status === "MISDIRECTED" && !r.resolvedAt ? (
          <Tooltip title={canResolve ? "Resolve the misdirected payment" : "You need APPROVER role or higher"}>
            <Button
              size="small"
              icon={<RollbackOutlined />}
              loading={resolving === r.id}
              disabled={!canResolve}
              onClick={() => handleResolve(r.id)}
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

  const ruleColumns = [
    {
      title: "Name",
      dataIndex: "name",
      render: (v: string) => <span style={{ color: "#fff", fontWeight: 600 }}>{v}</span>,
    },
    {
      title: "Priority",
      dataIndex: "priority",
      render: (v: number) => <Tag color="blue" style={{ borderRadius: 6 }}>{v}</Tag>,
    },
    {
      title: "Action",
      dataIndex: "action",
      render: (v: string) => <Tag color="geekblue" style={{ borderRadius: 6, fontFamily: "monospace" }}>{v}</Tag>,
    },
    {
      title: "Enabled",
      dataIndex: "enabled",
      render: (v: boolean) => (
        <Tag color={v ? "success" : "default"} style={{ borderRadius: 6 }}>
          {v ? "Yes" : "No"}
        </Tag>
      ),
    },
    {
      title: "Created By",
      dataIndex: "createdBy",
      render: (v: string) => <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 12 }}>{v}</span>,
    },
    {
      title: "Actions",
      key: "actions",
      render: (_: unknown, r: AdminReconciliationRule) => (
        <Space>
          <Tooltip title={isSuperAdmin ? "Edit rule" : "SUPER_ADMIN role required"}>
            <Button
              size="small"
              icon={<EditOutlined />}
              disabled={!isSuperAdmin}
              onClick={() => handleOpenRuleModal(r)}
              style={{ borderRadius: 6 }}
            />
          </Tooltip>
          <Tooltip title={isSuperAdmin ? "Delete rule" : "SUPER_ADMIN role required"}>
            <Button
              size="small"
              danger
              icon={<DeleteOutlined />}
              loading={deleteConfirm === r.id}
              disabled={!isSuperAdmin}
              onClick={() => handleDeleteRule(r.id)}
              style={{ borderRadius: 6 }}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0, color: "#fff" }}>Reconciliation</Title>
        <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>
          System-wide payment matching queue, misdirected payment resolution, and reconciliation rules
        </Text>
      </div>

      {error ? <Alert type="error" message={error} style={{ marginBottom: 16 }} /> : null}

      <Space style={{ marginBottom: 20 }}>
        {Object.entries(STATUS_CONFIG).map(([status, cfg]) => {
          const count = allMapped.filter((e) => e.status === status).length;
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
            label: `All Today (${allMapped.length})`,
            children: (
              <Table
                dataSource={allMapped}
                columns={columns}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 10 }}
                style={{ borderRadius: 12, overflow: "hidden" }}
              />
            ),
          },
          {
            key: "rules",
            label: `Reconciliation Rules (${rules.length})`,
            children: (
              <div>
                <div style={{ marginBottom: 16, display: "flex", justifyContent: "flex-end" }}>
                  <Tooltip title={isSuperAdmin ? "Create a new reconciliation rule" : "SUPER_ADMIN role required"}>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      disabled={!isSuperAdmin}
                      onClick={() => handleOpenRuleModal()}
                      style={{ borderRadius: 8 }}
                    >
                      Add Rule
                    </Button>
                  </Tooltip>
                </div>
                <Table
                  dataSource={rules}
                  columns={ruleColumns}
                  rowKey="id"
                  loading={rulesLoading}
                  pagination={false}
                  locale={{ emptyText: <span style={{ color: "rgba(255,255,255,0.35)" }}>No reconciliation rules configured</span> }}
                  style={{ borderRadius: 12, overflow: "hidden" }}
                />
              </div>
            ),
          },
        ]}
      />

      {/* Rule Create/Edit Modal */}
      <Modal
        open={ruleModalOpen}
        onCancel={() => setRuleModalOpen(false)}
        title={<span style={{ color: "#fff" }}>{editingRule ? "Edit Rule" : "Create Rule"}</span>}
        footer={
          <Space>
            <Button onClick={() => setRuleModalOpen(false)} style={{ borderRadius: 8 }}>Cancel</Button>
            <Button
              type="primary"
              loading={ruleSubmitting}
              disabled={!ruleForm.name.trim()}
              onClick={handleSaveRule}
              style={{ borderRadius: 8 }}
            >
              {editingRule ? "Update" : "Create"}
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
            <Text style={{ color: "rgba(255,255,255,0.55)", display: "block", marginBottom: 6, fontSize: 13 }}>Name</Text>
            <Input
              value={ruleForm.name}
              onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
              placeholder="e.g. High-value sender mismatch"
              style={{ borderRadius: 8 }}
            />
          </div>
          <div style={{ marginBottom: 16 }}>
            <Text style={{ color: "rgba(255,255,255,0.55)", display: "block", marginBottom: 6, fontSize: 13 }}>Priority (lower = higher priority)</Text>
            <Input
              type="number"
              value={ruleForm.priority}
              onChange={(e) => setRuleForm({ ...ruleForm, priority: parseInt(e.target.value) || 1 })}
              style={{ borderRadius: 8, width: 120 }}
            />
          </div>
          <div style={{ marginBottom: 16 }}>
            <Text style={{ color: "rgba(255,255,255,0.55)", display: "block", marginBottom: 6, fontSize: 13 }}>Action</Text>
            <Select
              value={ruleForm.action}
              onChange={(v) => setRuleForm({ ...ruleForm, action: v })}
              style={{ width: "100%" }}
              options={[
                { label: "FLAG — Flag for review", value: "FLAG" },
                { label: "AUTO_RESOLVE — Auto-resolve", value: "AUTO_RESOLVE" },
                { label: "REJECT — Reject payment", value: "REJECT" },
              ]}
            />
          </div>
          <div style={{ marginBottom: 16 }}>
            <Text style={{ color: "rgba(255,255,255,0.55)", display: "block", marginBottom: 6, fontSize: 13 }}>Max Amount (NGN)</Text>
            <Input
              type="number"
              value={(ruleForm.matchCriteria as any).maxAmount || 100000}
              onChange={(e) => setRuleForm({
                ...ruleForm,
                matchCriteria: { ...ruleForm.matchCriteria, maxAmount: parseInt(e.target.value) || 0 },
              })}
              style={{ borderRadius: 8, width: 200 }}
            />
          </div>
          <div style={{ marginBottom: 16 }}>
            <Select
              value={ruleForm.enabled ? "enabled" : "disabled"}
              onChange={(v) => setRuleForm({ ...ruleForm, enabled: v === "enabled" })}
              style={{ width: "100%" }}
              options={[
                { label: "Enabled", value: "enabled" },
                { label: "Disabled", value: "disabled" },
              ]}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}