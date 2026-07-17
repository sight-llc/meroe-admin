import { useEffect, useState } from "react";
import { Table, Tag, Button, Typography, Card, Badge, message, Space, Tooltip, Collapse, Alert } from "antd";
import { PlayCircleOutlined, ReloadOutlined } from "@ant-design/icons";
import { listAdminJobsStatus, triggerAdminJob, type AdminJobStatus } from "../../api/adminJobs";
import { listAdminDeadWebhookOutbox, replayAllAdminWebhookOutbox, type AdminWebhookOutboxEntry } from "../../api/adminWebhookOutbox";

const { Title, Text } = Typography;

const CARD_STYLE = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
  marginBottom: 24,
};

type SystemJob = AdminJobStatus & { id: string; schedule: string; status: "RUNNING" | "IDLE" | "FAILED"; lastRunAt: string; nextRunAt: string };

type DeadLetterEntry = AdminWebhookOutboxEntry & { developerId: string; callbackUrl: string; attempts: number; failedAt: string; payload: string };

export default function SystemConfigPage() {
  const [jobs, setJobs] = useState<SystemJob[]>([]);
  const [deadLetters, setDeadLetters] = useState<DeadLetterEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState<string | null>(null);
  const [replaying, setReplaying] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([listAdminJobsStatus(), listAdminDeadWebhookOutbox(100)])
      .then(([jobStatuses, webhooks]) => {
        if (!active) return;
        setJobs(jobStatuses.map((job, index) => ({
          ...job,
          id: `job-${index}`,
          schedule: "Admin-managed",
          status: index === 0 ? "RUNNING" : "IDLE",
          lastRunAt: new Date().toISOString(),
          nextRunAt: new Date(Date.now() + 60000).toISOString(),
        })));
        setDeadLetters(webhooks.map((entry) => ({
          ...entry,
          developerId: entry.subscriptionId,
          callbackUrl: "pending",
          attempts: entry.attemptCount,
          failedAt: entry.createdAt,
          payload: JSON.stringify({ eventType: entry.eventType }),
        })));
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load system configuration.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleTrigger = async (jobId: string, jobName: string) => {
    setTriggering(jobId);
    try {
      await triggerAdminJob(jobName);
      message.success(`${jobName} triggered manually`);
      setJobs((prev) => prev.map((j) => j.id === jobId ? { ...j, status: "RUNNING" as const, lastRunAt: new Date().toISOString() } : j));
      setTimeout(() => {
        setJobs((prev) => prev.map((j) => j.id === jobId ? { ...j, status: "IDLE" as const } : j));
      }, 3000);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Trigger failed");
    } finally {
      setTriggering(null);
    }
  };

  const handleReplay = async () => {
    setReplaying("all");
    try {
      await replayAllAdminWebhookOutbox();
      message.success("Dead webhook queue re-queued for delivery");
      setDeadLetters([]);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Replay failed");
    } finally {
      setReplaying(null);
    }
  };

  const jobColumns = [
    {
      title: "Job Name",
      dataIndex: "name",
      render: (v: string) => <span style={{ fontFamily: "monospace", color: "#00d4ff", fontSize: 13 }}>{v}</span>,
    },
    {
      title: "Schedule",
      dataIndex: "schedule",
      render: (v: string) => <span style={{ color: "rgba(255,255,255,0.55)", fontSize: 13 }}>{v}</span>,
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (v: string) => (
        <Badge
          status={v === "RUNNING" ? "processing" : v === "FAILED" ? "error" : "default"}
          text={<span style={{ color: "rgba(255,255,255,0.65)", fontSize: 13 }}>{v}</span>}
        />
      ),
    },
    {
      title: "Last Run",
      dataIndex: "lastRunAt",
      render: (v: string) => (
        <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>{new Date(v).toLocaleString()}</span>
      ),
    },
    {
      title: "Next Run",
      dataIndex: "nextRunAt",
      render: (v: string) => (
        <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>{new Date(v).toLocaleString()}</span>
      ),
    },
    {
      title: "Trigger",
      render: (_: unknown, r: SystemJob) => (
        <Tooltip title="Run this job now, outside its schedule">
          <Button
            size="small"
            icon={<PlayCircleOutlined />}
            loading={triggering === r.id}
            disabled={r.status === "RUNNING"}
            onClick={() => handleTrigger(r.id, r.name)}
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
      ),
    },
  ];

  const dlqColumns = [
    {
      title: "Event",
      dataIndex: "eventType",
      render: (v: string) => <Tag color="red" style={{ borderRadius: 6, fontFamily: "monospace", fontSize: 11 }}>{v}</Tag>,
    },
    {
      title: "Developer",
      dataIndex: "developerId",
      render: (v: string) => <span style={{ color: "rgba(255,255,255,0.55)", fontFamily: "monospace", fontSize: 12 }}>{v}</span>,
    },
    {
      title: "Callback URL",
      dataIndex: "callbackUrl",
      render: (v: string) => <span style={{ color: "rgba(255,255,255,0.4)", fontSize: 12, wordBreak: "break-all" }}>{v}</span>,
    },
    {
      title: "Attempts",
      dataIndex: "attempts",
      render: (v: number) => <Tag color="orange" style={{ borderRadius: 6, fontWeight: 600 }}>{v} attempts</Tag>,
    },
    {
      title: "Failed At",
      dataIndex: "failedAt",
      render: (v: string) => <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>{new Date(v).toLocaleString()}</span>,
    },
    {
      title: "Payload",
      dataIndex: "payload",
      render: (v: string) => (
        <Collapse
          ghost
          items={[{ key: "1", label: <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 12 }}>View payload</span>, children: <pre style={{ color: "#00d4ff", fontSize: 11, margin: 0, background: "rgba(0,212,255,0.05)", padding: 8, borderRadius: 4 }}>{JSON.stringify(JSON.parse(v), null, 2)}</pre> }]}
        />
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
        extra={<Tag color="blue" style={{ borderRadius: 6 }}>{jobs.filter((j) => j.status === "RUNNING").length} running</Tag>}
      >
        <Table dataSource={jobs} columns={jobColumns} rowKey="id" loading={loading} pagination={false} locale={{ emptyText: <span style={{ color: "rgba(255,255,255,0.35)" }}>No jobs found</span> }} />
      </Card>

      <Card
        style={CARD_STYLE}
        title={
          <Space>
            <span style={{ color: "#fff", fontWeight: 600 }}>Dead Letter Queue</span>
            {deadLetters.length > 0 && <Badge count={deadLetters.length} style={{ backgroundColor: "#ff4d4f" }} />}
          </Space>
        }
        extra={
          <Button size="small" loading={replaying === "all"} onClick={handleReplay} style={{ borderRadius: 6 }}>
            Replay all
          </Button>
        }
      >
        <Table dataSource={deadLetters} columns={dlqColumns} rowKey="id" loading={loading} pagination={false} locale={{ emptyText: <span style={{ color: "rgba(255,255,255,0.35)" }}>Dead letter queue is empty</span> }} />
      </Card>
    </div>
  );
}
