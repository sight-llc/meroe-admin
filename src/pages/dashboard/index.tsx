import { useEffect, useState } from "react";
import { Row, Col, Card, Typography, Tag, Spin, Alert } from "antd";
import {
  TeamOutlined,
  RiseOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { getAdminStatsOverview, getAdminStatsVolume, type AdminOverviewStats, type AdminVolumePoint } from "../../api/adminStats";

const { Title, Text } = Typography;

function formatNGN(val: number) {
  if (val >= 1_000_000_000) return `₦${(val / 1_000_000_000).toFixed(1)}B`;
  if (val >= 1_000_000) return `₦${(val / 1_000_000).toFixed(1)}M`;
  return `₦${val.toLocaleString()}`;
}

const CARD_STYLE = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
};

export default function Dashboard() {
  const [stats, setStats] = useState<{ overview: AdminOverviewStats; volume: AdminVolumePoint[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([getAdminStatsOverview(), getAdminStatsVolume(7)])
      .then(([overview, volume]) => {
        if (!active) return;
        setStats({ overview, volume });
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load platform overview.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: 400 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (error || !stats) {
    return <Alert type="error" message={error || "Unable to load platform overview."} />;
  }

  const kpis = [
    {
      title: "Total Developers",
      value: stats.overview.developers.toLocaleString(),
      suffix: "platform accounts",
      icon: <TeamOutlined style={{ color: "#00d4ff", fontSize: 22 }} />,
      color: "#00d4ff",
    },
    {
      title: "Total Customers",
      value: stats.overview.customers.toLocaleString(),
      suffix: "across all tenants",
      icon: <SafetyCertificateOutlined style={{ color: "#36cfc9", fontSize: 22 }} />,
      color: "#36cfc9",
    },
    {
      title: "Platform Volume",
      value: formatNGN(stats.overview.inboundVolume + stats.overview.payoutVolume),
      suffix: "all time",
      icon: <RiseOutlined style={{ color: "#73d13d", fontSize: 22 }} />,
      color: "#73d13d",
    },
    {
      title: "Activity",
      value: `${stats.overview.inboundCount.toLocaleString()} / ${stats.overview.payoutCount.toLocaleString()}`,
      suffix: "inbound / payout ops",
      icon: <CheckCircleOutlined style={{ color: "#ffa940", fontSize: 22 }} />,
      color: "#ffa940",
    },
  ];

  const chartData = stats.volume.map((point) => ({
    date: point.date,
    volume: point.inboundVolume + point.payoutVolume,
    transactions: point.inboundCount + point.payoutCount,
  }));

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
          <Title level={3} style={{ margin: 0, color: "#fff" }}>
            Platform Overview
          </Title>
          <Tag color="success" icon={<CheckCircleOutlined />} style={{ borderRadius: 6, fontWeight: 600 }}>
            Admin API connected
          </Tag>
        </div>
        <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>
          Live platform metrics from the cross-tenant admin API
        </Text>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {kpis.map((kpi) => (
          <Col xs={24} sm={12} xl={6} key={kpi.title}>
            <Card style={CARD_STYLE} styles={{ body: { padding: "20px 24px" } }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 12, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    {kpi.title}
                  </Text>
                  <div style={{ fontSize: 28, fontWeight: 700, color: "#fff", lineHeight: 1.2, marginTop: 6, marginBottom: 4 }}>
                    {kpi.value}
                  </div>
                  <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 12 }}>{kpi.suffix}</Text>
                </div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 10,
                    background: `${kpi.color}15`,
                    border: `1px solid ${kpi.color}30`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {kpi.icon}
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Card
        style={{ ...CARD_STYLE, marginBottom: 24 }}
        styles={{ body: { padding: "24px 24px 16px" } }}
        title={<span style={{ color: "#fff", fontWeight: 600 }}>Transaction Volume — Last 7 Days</span>}
      >
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
            <defs>
              <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="txGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#73d13d" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#73d13d" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="date" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 12, fill: "rgba(255,255,255,0.45)" }} />
            <YAxis yAxisId="vol" orientation="left" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 11, fill: "rgba(255,255,255,0.35)" }} tickFormatter={(v) => formatNGN(v)} />
            <YAxis yAxisId="tx" orientation="right" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 11, fill: "rgba(255,255,255,0.35)" }} />
            <Tooltip
              contentStyle={{ background: "#0d1a3a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8 }}
              labelStyle={{ color: "#fff" }}
              formatter={(val: unknown, name: unknown) => [
                name === "volume" ? formatNGN(Number(val)) : Number(val).toLocaleString(),
                name === "volume" ? "Volume" : "Transactions",
              ]}
            />
            <Area yAxisId="vol" type="monotone" dataKey="volume" stroke="#00d4ff" fill="url(#volGrad)" strokeWidth={2} dot={false} />
            <Area yAxisId="tx" type="monotone" dataKey="transactions" stroke="#73d13d" fill="url(#txGrad)" strokeWidth={2} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
        <div style={{ display: "flex", gap: 20, marginTop: 8, paddingLeft: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#00d4ff" }} />
            <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 12 }}>Volume (₦)</Text>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#73d13d" }} />
            <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 12 }}>Transactions</Text>
          </div>
        </div>
      </Card>
    </div>
  );
}
