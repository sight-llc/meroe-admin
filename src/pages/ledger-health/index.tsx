import { useEffect, useState } from "react";
import { Card, Button, Typography, Tag, Table, Row, Col, Spin, message, Alert } from "antd";
import { SafetyCertificateOutlined, SyncOutlined, CheckCircleFilled, CloseCircleFilled } from "@ant-design/icons";
import { getAdminLedgerDriftReport, verifyAdminLedger, type AdminLedgerDriftEntry, type AdminLedgerVerifyResult } from "../../api/adminLedger";

const { Title, Text } = Typography;

const CARD_STYLE = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
};

type LedgerHealth = {
  status: "PASS" | "FAIL";
  totalOperations: number;
  verifiedChain: number;
  brokenLinks: number;
  lastVerifiedAt: string;
  driftReport: { accountAlias: string; expectedBalance: number; actualBalance: number; drift: number }[];
};

export default function LedgerHealthPage() {
  const [health, setHealth] = useState<LedgerHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadHealth();
  }, []);

  const loadHealth = async () => {
    setLoading(true);
    try {
      const [verifyResult, driftEntries] = await Promise.all([verifyAdminLedger(), getAdminLedgerDriftReport()]);
      setHealth(mapHealth(verifyResult, driftEntries));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load ledger health.");
    } finally {
      setLoading(false);
    }
  };

  const runVerify = async () => {
    setVerifying(true);
    message.loading({ content: "Running ledger verification...", key: "verify" });
    try {
      const result = await verifyAdminLedger();
      const driftEntries = await getAdminLedgerDriftReport();
      const nextHealth = mapHealth(result, driftEntries);
      setHealth(nextHealth);
      message.success({ content: `Ledger verify: ${nextHealth.status}`, key: "verify", duration: 3 });
    } catch (err) {
      message.error({ content: err instanceof Error ? err.message : "Verification failed", key: "verify" });
    } finally {
      setVerifying(false);
    }
  };

  if (loading || !health) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: 300 }}>
        <Spin size="large" />
      </div>
    );
  }

  const driftColumns = [
    {
      title: "Account Alias",
      dataIndex: "accountAlias",
      render: (v: string) => (
        <span style={{ fontFamily: "monospace", color: "#00d4ff", fontSize: 13 }}>{v}</span>
      ),
    },
    {
      title: "Expected Balance",
      dataIndex: "expectedBalance",
      render: (v: number) => (
        <span style={{ color: "rgba(255,255,255,0.65)" }}>₦{Math.abs(v).toLocaleString()}</span>
      ),
    },
    {
      title: "Actual Balance",
      dataIndex: "actualBalance",
      render: (v: number) => (
        <span style={{ color: "rgba(255,255,255,0.65)" }}>₦{Math.abs(v).toLocaleString()}</span>
      ),
    },
    {
      title: "Drift",
      dataIndex: "drift",
      render: (v: number) => (
        <Tag color={v === 0 ? "success" : "error"} style={{ borderRadius: 6, fontWeight: 600 }}>
          {v === 0 ? "✓ Zero drift" : `₦${v.toLocaleString()}`}
        </Tag>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: "#fff" }}>Ledger Health</Title>
          <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>
            Ledger verification and balance drift report from the admin API
          </Text>
        </div>
        <Button
          type="primary"
          icon={<SyncOutlined spin={verifying} />}
          loading={verifying}
          onClick={runVerify}
          style={{
            background: "linear-gradient(135deg, #00d4ff, #0066cc)",
            border: "none",
            borderRadius: 8,
            fontWeight: 600,
            height: 40,
          }}
        >
          Run Ledger Verify
        </Button>
      </div>

      {error ? <Alert type="error" message={error} style={{ marginBottom: 16 }} /> : null}

      <Alert
        message={<span style={{ fontWeight: 600 }}>Ledger Verify — {health.status}</span>}
        description={`${health.verifiedChain.toLocaleString()} operations verified · ${health.brokenLinks} broken links · Last run ${new Date(health.lastVerifiedAt).toLocaleString()}`}
        type={health.status === "PASS" ? "success" : "error"}
        icon={health.status === "PASS" ? <CheckCircleFilled /> : <CloseCircleFilled />}
        showIcon
        style={{ marginBottom: 24, borderRadius: 10 }}
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {[
          { title: "Total Operations", value: health.totalOperations.toLocaleString(), color: "#00d4ff" },
          { title: "Verified Chain", value: health.verifiedChain.toLocaleString(), color: "#73d13d" },
          { title: "Broken Links", value: health.brokenLinks, color: health.brokenLinks > 0 ? "#ff4d4f" : "#73d13d" },
        ].map((stat) => (
          <Col xs={24} sm={8} key={stat.title}>
            <Card style={CARD_STYLE} styles={{ body: { padding: "20px 24px" } }}>
              <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 12, textTransform: "uppercase", letterSpacing: "0.5px", display: "block", marginBottom: 8 }}>
                {stat.title}
              </Text>
              <div style={{ fontSize: 28, fontWeight: 700, color: stat.color }}>{stat.value}</div>
            </Card>
          </Col>
        ))}
      </Row>

      <Card
        style={CARD_STYLE}
        title={<span style={{ color: "#fff", fontWeight: 600 }}>Balance Drift Report</span>}
        extra={
          <Tag icon={<SafetyCertificateOutlined />} color={health.driftReport.every((r) => r.drift === 0) ? "success" : "error"} style={{ borderRadius: 6, fontWeight: 600 }}>
            {health.driftReport.every((r) => r.drift === 0) ? "All balances match" : "Drift detected"}
          </Tag>
        }
      >
        <Table
          dataSource={health.driftReport}
          columns={driftColumns}
          rowKey="accountAlias"
          pagination={false}
          locale={{ emptyText: <span style={{ color: "rgba(255,255,255,0.35)" }}>No drift data</span> }}
        />
      </Card>
    </div>
  );
}

function mapHealth(verifyResult: AdminLedgerVerifyResult, driftEntries: AdminLedgerDriftEntry[]): LedgerHealth {
  return {
    status: verifyResult.ok ? "PASS" : "FAIL",
    totalOperations: verifyResult.operationsChecked,
    verifiedChain: verifyResult.operationsChecked,
    brokenLinks: verifyResult.firstBreak ? 1 : 0,
    lastVerifiedAt: new Date().toISOString(),
    driftReport: driftEntries.map((entry) => ({
      accountAlias: entry.accountAlias,
      expectedBalance: Number(entry.storedBalance || 0),
      actualBalance: Number(entry.computedBalance || 0),
      drift: Number(entry.drift || 0),
    })),
  };
}
