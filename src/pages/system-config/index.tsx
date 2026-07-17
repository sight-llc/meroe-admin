import { useEffect, useState } from "react";
import { Table, Tag, Button, Typography, Card, Badge, message, Space, Tooltip, Collapse, Alert, Modal } from "antd";
import { PlayCircleOutlined, ReloadOutlined, ExclamationCircleOutlined } from "@ant-design/icons";
import { listAdminJobsStatus, triggerAdminJob, type AdminJobStatus } from "../../api/adminJobs";
import { listAdminDeadWebhookOutbox, replayAllAdminWebhookOutbox, type AdminWebhookOutboxEntry } from "../../api/adminWebhookOutbox";
import { getStoredAdminRole, hasAdminRole } from "../../api/adminClient";

const { Title, Text } = Typography;

const CARD_STYLE = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
  marginBottom: 24,
};

const ALLOWED_JOB_NAMES = [
  "poll-recovery",
  "outbox",
  "payout-recon",
  "sandbox-retention",
];

export default function SystemConfigPage() {
  const [jobs, setJobs] = useState<AdminJobStatus[]>([]);
  const [deadLetters, setDeadLetters] = useState<AdminWebhookOutboxEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState<string | null>(null);
  const [replaying, setReplaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState<{ type: "trigger" | "replay"; id?: string; name?: string } | null>(null);

  const role = getStoredAdminRole();
  const isSuperAdmin = hasAdminRole("SUPER_ADMIN", role);

  useEffect(() => {
    let active = true;
    Promise.all([listAdminJobsStatus(), listAdminDeadWebhookOutbox(100)])
      .then(([jobStatuses, webhooks]) => {
        if (!active) return;
        setJobs(jobStatuses);
        setDeadLetters(webhooks);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load system configuration.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const handleTrigger = async (jobName: string) => {
    setTriggering(jobName);
    try {
      const result = await triggerAdminJob(jobName);
      message.success(`${jobName} triggered successfully`);
      // Refresh job statuses
      const updated = await listAdminJobsStatus();
      setJobs(updated);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Trigger failed");
    } finally {
      setTriggering(null);
    }
  };

  const handleReplayAll = async () => {
    setReplaying(true);
    try {
      const result = await replayAllAdminWebhookOutbox();
      message.success(`${result.requeued} dead webhooks re-queued for delivery`);
      const updated = await listAdminDeadWebhookOutbox(100);
      setDeadLetters(updated);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Replay failed");
    } finally {
      setReplaying(false);
    }
  };

  const handleConfirmAction = () => {
    if (!confirmModal) return;
    if (confirmModal.type === "trigger" && confirmModal.name) {
      handleTrigger(confirmModal.name);
    } else if (confirmModal.type === "replay") {
      handleReplayAll();
    }
    setConfirmModal(null);
  };

  const jobColumns = [
    {
      title: "Job Name",
      dataIndex: "name",
      render: (v: string) => <span style={{ fontFamily: "monospace", color: "#00d4ff", fontSize: 13 }}>{v}</span>,
    },
    {
      title: "Interval",
      dataIndex: "intervalMs",
      render: (v: number) => (
        <span style={{ color: "rgba(255,255,255,0.55)", fontSize: 13 }}>
          {v >= 60000 ? `${(v / 60000).toFixed(0)} min` : `${(v / 1000).toFixed(0)} sec`}
        </span>
      ),
    },
    {
      title: "Trigger",
      render: (_: unknown, r: AdminJobStatus) => {
        const isAllowed = ALLOWED_JOB_NAMES.includes(r.name);
        return (
          <Tooltip
            title={
              !isSuperAdmin
                ? "SUPER_ADMIN role required"
                : !isAllowed
                  ? `Job "${r.name}" is not in the allowed trigger list`
                  : "Run this job now, outside its schedule"
            }
          >
            <Button
              size="small"
              icon={<PlayCircleOutlined />}
              loading={triggering === r.name}
              disabled={!isSuperAdmin || !isAllowed}
              onClick={() => setConfirmModal({ type: "trigger", id: r.name, name: r.name })}
              style={{
                background: "rgba(0,212,255,0.08)",
                borderColor: "rgba(0,212,255,0.3)",
                color: "#00d4ff",
                borderRadius: 6,
              }}
            >
              Run now
            </Button>
          </Tooltip>
        );
      },
    },
  ];

  const dlqColumns = [
    {
      title: "Event",
      dataIndex: "eventType",
      render: (v: string) => <Tag color="red" style={{ borderRadius: 6, fontFamily: "monospace", fontSize: 11 }}>{v}</Tag>,
    },
    {
      title: "Subscription",
      dataIndex: "subscriptionId",
      render: (v: string) => <span style={{ color: "rgba(255,255,255,0.55)", fontFamily: "monospace", fontSize: 12 }}>{v}</span>,
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (v: string) => (
        <Tag color={v === "DEAD" ? "error" : v === "DELIVERED" ? "success" : "warning"} style={{ borderRadius: 6 }}>
          {v}
        </Tag>
      ),
    },
    {
      title: "Attempts",
      dataIndex: "attemptCount",
      render: (v: number) => <Tag color="orange" style={{ borderRadius: 6, fontWeight: 600 }}>{v} attempts</Tag>,
    },
    {
      title: "Next Retry",
      dataIndex: "nextRetryAt",
      render: (v: string) => (
        <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>
          {v ? new Date(v).toLocaleString() : "—"}
        </span>
      ),
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      render: (v: string) => (
        <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>
          {new Date(v).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0, color: "#fff" }}>System Configuration</Title>
        <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>
          Background job management and webhook delivery control
        </Text>
      </div>

      {error ? <Alert type="error" message={error} style={{ marginBottom: 16 }} /> : null}

      <Card
        style={CARD_STYLE}
        title={<span style={{ color: "#fff", fontWeight: 600 }}>Background Jobs</span>}
        extra={
          <Space>
            <Tag color="blue" style={{ borderRadius: 6 }}>{jobs.length} jobs</Tag>
            {!isSuperAdmin && (
              <Tag color="orange" style={{ borderRadius: 6, fontSize: 11 }}>
                SUPER_ADMIN required to trigger
              </Tag>
            )}
          </Space>
        }
      >
        <Table
          dataSource={jobs}
          columns={jobColumns}
          rowKey="name"
          loading={loading}
          pagination={false}
          locale={{ emptyText: <span style={{ color: "rgba(255,255,255,0.35)" }}>No jobs found</span> }}
        />
      </Card>

      <Card
        style={CARD_STYLE}
        title={
          <Space>
            <span style={{ color: "#fff", fontWeight: 600 }}>Dead Webhook Outbox</span>
            {deadLetters.length > 0 && <Badge count={deadLetters.length} style={{ backgroundColor: "#ff4d4f" }} />}
          </Space>
        }
        extra={
          <Tooltip title={isSuperAdmin ? "Re-queue all DEAD deliveries back to PENDING" : "SUPER_ADMIN role required"}>
            <Button
              size="small"
              icon={<ReloadOutlined />}
              loading={replaying}
              disabled={!isSuperAdmin || deadLetters.length === 0}
              onClick={() => setConfirmModal({ type: "replay" })}
              style={{ borderRadius: 6 }}
            >
              Replay all
            </Button>
          </Tooltip>
        }
      >
        <Table
          dataSource={deadLetters}
          columns={dlqColumns}
          rowKey="id"
          loading={loading}
          pagination={false}
          locale={{ emptyText: <span style={{ color: "rgba(255,255,255,0.35)" }}>Dead letter queue is empty</span> }}
        />
      </Card>

      {/* Confirmation Modal */}
      <Modal
        open={!!confirmModal}
        onCancel={() => setConfirmModal(null)}
        title={
          <span style={{ color: "#ff4d4f" }}>
            <ExclamationCircleOutlined style={{ marginRight: 8 }} />
            Confirm {confirmModal?.type === "trigger" ? "Job Trigger" : "Replay All"}
          </span>
        }
        footer={
          <Space>
            <Button onClick={() => setConfirmModal(null)} style={{ borderRadius: 8 }}>Cancel</Button>
            <Button
              danger
              type="primary"
              loading={triggering !== null || replaying}
              onClick={handleConfirmAction}
              style={{ borderRadius: 8 }}
            >
              {confirmModal?.type === "trigger" ? `Trigger ${confirmModal.name}` : "Replay All Dead Webhooks"}
            </Button>
          </Space>
        }
        styles={{
          header: { background: "#0d1a3a", borderBottom: "1px solid rgba(255,255,255,0.07)" },
          body: { background: "#0d1a3a" },
        }}
      >
        <div style={{ paddingTop: 8 }}>
          {confirmModal?.type === "trigger" ? (
            <Text style={{ color: "rgba(255,255,255,0.65)" }}>
              Are you sure you want to manually trigger <strong style={{ color: "#fff" }}>{confirmModal.name}</strong>?
              This will run the job outside its normal schedule.
            </Text>
          ) : (
            <Text style={{ color: "rgba(255,255,255,0.65)" }}>
              Are you sure you want to re-queue all <strong style={{ color: "#fff" }}>{deadLetters.length}</strong> dead webhook deliveries?
              They will be moved back to <Tag color="warning" style={{ borderRadius: 4 }}>PENDING</Tag> status for retry.
            </Text>
          )}
        </div>
      </Modal>
    </div>
  );
}