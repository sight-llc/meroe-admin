import { Layout, Menu, Avatar, Typography, Dropdown, Tag } from "antd";
import { useLogout, useGetIdentity } from "@refinedev/core";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  DashboardOutlined,
  TeamOutlined,
  UserOutlined,
  ReconciliationOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  AuditOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from "@ant-design/icons";
import { useState } from "react";

const { Sider, Content, Header } = Layout;
const { Text } = Typography;

const NAV_ITEMS = [
  { key: "/", icon: <DashboardOutlined />, label: "Overview" },
  { key: "/developers", icon: <TeamOutlined />, label: "Developers" },
  { key: "/customers", icon: <UserOutlined />, label: "Customers" },
  { key: "/reconciliation", icon: <ReconciliationOutlined />, label: "Reconciliation" },
  { key: "/ledger-health", icon: <SafetyCertificateOutlined />, label: "Ledger Health" },
  { key: "/system-config", icon: <SettingOutlined />, label: "System Config" },
  { key: "/audit-log", icon: <AuditOutlined />, label: "Audit Log" },
];

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const { mutate: logout } = useLogout();
  const { data: identity } = useGetIdentity<{ name: string; email: string }>();

  const activeKey = NAV_ITEMS.find(
    (item) => item.key !== "/" && location.pathname.startsWith(item.key)
  )?.key ?? "/";

  return (
    <Layout style={{ minHeight: "100vh", background: "#0a0f1e" }}>
      <Sider
        collapsible
        collapsed={collapsed}
        trigger={null}
        width={240}
        collapsedWidth={72}
        style={{
          background: "rgba(255,255,255,0.02)",
          borderRight: "1px solid rgba(255,255,255,0.07)",
          position: "fixed",
          top: 0,
          left: 0,
          height: "100vh",
          zIndex: 100,
          overflow: "auto",
        }}
      >
        {/* Logo */}
        <div style={{
          height: 64,
          display: "flex",
          alignItems: "center",
          padding: collapsed ? "0 22px" : "0 20px",
          gap: 12,
          borderBottom: "1px solid rgba(255,255,255,0.07)",
          overflow: "hidden",
        }}>
          <img
            src="/logo.svg"
            alt="Meroe"
            style={{
              width: 32,
              height: 32,
              display: "block",
              flexShrink: 0,
            }}
          />
          {!collapsed && (
            <div>
              <div style={{ color: "#fff", fontWeight: 700, fontSize: 14, lineHeight: 1.2 }}>Meroe</div>
              <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 11 }}>Admin Panel</div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <Menu
          mode="inline"
          selectedKeys={[activeKey]}
          style={{
            background: "transparent",
            border: "none",
            padding: "12px 0",
          }}
          items={NAV_ITEMS.map((item) => ({
            key: item.key,
            icon: item.icon,
            label: <Link to={item.key}>{item.label}</Link>,
          }))}
        />

        {/* Bottom collapse toggle */}
        <div style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          padding: "16px",
          borderTop: "1px solid rgba(255,255,255,0.07)",
          display: "flex",
          justifyContent: collapsed ? "center" : "flex-end",
        }}>
          <div
            onClick={() => setCollapsed(!collapsed)}
            style={{
              cursor: "pointer",
              color: "rgba(255,255,255,0.35)",
              fontSize: 16,
              padding: 4,
              borderRadius: 6,
              transition: "color 0.2s",
            }}
          >
            {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </div>
        </div>
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 72 : 240, transition: "margin-left 0.2s", background: "#0a0f1e" }}>
        {/* Top bar */}
        <Header style={{
          background: "rgba(255,255,255,0.02)",
          borderBottom: "1px solid rgba(255,255,255,0.07)",
          padding: "0 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 64,
          position: "sticky",
          top: 0,
          zIndex: 99,
        }}>
          <div>
            <Text style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>
              {NAV_ITEMS.find((i) => i.key === activeKey)?.label}
            </Text>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Tag color="success" style={{ borderRadius: 6, fontWeight: 500 }}>● Live</Tag>
            <Dropdown
              menu={{
                items: [
                  {
                    key: "email",
                    label: <span style={{ color: "rgba(255,255,255,0.55)", fontSize: 12 }}>{identity?.email}</span>,
                    disabled: true,
                  },
                  { type: "divider" },
                  {
                    key: "logout",
                    icon: <LogoutOutlined />,
                    label: "Sign out",
                    onClick: () => logout(),
                    danger: true,
                  },
                ],
              }}
              trigger={["click"]}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                <Avatar
                  size={32}
                  style={{ background: "linear-gradient(135deg, #00d4ff, #0066cc)", fontSize: 13, fontWeight: 700 }}
                >
                  {identity?.name?.[0] ?? "A"}
                </Avatar>
                {!collapsed && (
                  <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: 13 }}>
                    {identity?.name}
                  </Text>
                )}
              </div>
            </Dropdown>
          </div>
        </Header>

        {/* Page content */}
        <Content style={{ padding: "28px 24px", minHeight: "calc(100vh - 64px)" }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
