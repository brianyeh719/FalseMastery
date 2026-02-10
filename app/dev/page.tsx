"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

// ============================================================
// 型別定義
// ============================================================
interface ConditionInfo {
  id: string;
  name: string;
  label: string;
  description: string;
  gateType: string | null;
  delayMs: number | null;
  _count: { participants: number };
}

interface ParticipantInfo {
  id: string;
  code: string;
  conditionName: string;
  conditionLabel: string;
  currentPhase: number;
  attempts: number;
  events: number;
  createdAt: string;
}

interface ItemInfo {
  id: string;
  title: string;
  phase: number;
  orderIndex: number;
  difficulty: string;
  conceptTags: string[];
}

interface OverviewData {
  conditions: ConditionInfo[];
  participants: ParticipantInfo[];
  items: ItemInfo[];
  stats: {
    totalEvents: number;
    totalAttempts: number;
    totalParticipants: number;
  };
}

// ============================================================
// 快速登入按鈕—指定條件組
// ============================================================
function QuickLoginCard({
  condition,
  onLogin,
}: {
  condition: ConditionInfo;
  onLogin: (conditionName: string) => void;
}) {
  const gateIcons: Record<string, string> = {
    PREDICTION: "🔮",
    SELF_EXPLAIN: "💬",
  };

  const gateColors: Record<string, string> = {
    PREDICTION: "rgba(245, 158, 11, 0.15)",
    SELF_EXPLAIN: "rgba(34, 197, 94, 0.15)",
  };

  const icon = condition.gateType ? gateIcons[condition.gateType] || "🤖" : "🟢";
  const bgColor = condition.gateType
    ? gateColors[condition.gateType] || "var(--color-surface-2)"
    : "rgba(34, 197, 94, 0.15)";

  return (
    <div
      className="card card-hover"
      style={{ cursor: "pointer", transition: "all 0.2s ease" }}
      onClick={() => onLogin(condition.name)}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <span
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: bgColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
          }}
        >
          {icon}
        </span>
        <div>
          <h3 style={{ fontSize: 15, fontWeight: 600 }}>{condition.label}</h3>
          <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
            {condition.name}
          </p>
        </div>
      </div>

      <p style={{ fontSize: 13, color: "var(--color-text-muted)", marginBottom: 12, lineHeight: 1.5 }}>
        {condition.description}
      </p>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
          已有 {condition._count.participants} 人
        </span>
        <span
          style={{
            padding: "4px 12px",
            borderRadius: 20,
            background: "var(--color-primary)",
            color: "white",
            fontSize: 12,
            fontWeight: 500,
          }}
        >
          以此身份進入 →
        </span>
      </div>
    </div>
  );
}

// ============================================================
// Dev 測試主頁面
// ============================================================
export default function DevPage() {
  const router = useRouter();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dev/overview")
      .then((res) => res.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleQuickLogin = async (conditionName: string) => {
    setLoginLoading(conditionName);
    const testCode = `DEV_${conditionName.slice(0, 4)}_${Date.now().toString(36).toUpperCase()}`;

    try {
      const res = await fetch("/api/dev/login-as", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: testCode, conditionName }),
      });

      const result = await res.json();
      if (result.success) {
        sessionStorage.setItem("participant", JSON.stringify(result.participant));
        router.push("/task");
      }
    } catch {
      console.error("快速登入失敗");
    } finally {
      setLoginLoading(null);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "var(--color-text-muted)" }}>載入中...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "var(--color-error)" }}>無法載入資料</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", padding: "24px" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        {/* 標題 */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <span style={{ fontSize: 28 }}>🛠️</span>
            <h1 style={{ fontSize: 24, fontWeight: 700 }}>開發測試面板</h1>
            <span
              style={{
                padding: "3px 10px",
                borderRadius: 20,
                background: "rgba(239, 68, 68, 0.15)",
                color: "var(--color-error)",
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              DEV ONLY
            </span>
          </div>
          <p style={{ color: "var(--color-text-muted)", fontSize: 14 }}>
            快速切換不同條件組進行測試，點擊任一卡片即可以該條件組身份進入作答頁面
          </p>
        </div>

        {/* 統計 */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 16,
            marginBottom: 32,
          }}
        >
          {[
            { label: "受試者", value: data?.stats?.totalParticipants || 0, icon: "👥" },
            { label: "作答紀錄", value: data?.stats?.totalAttempts || 0, icon: "📝" },
            { label: "事件日誌", value: data?.stats?.totalEvents || 0, icon: "📊" },
          ].map((stat) => (
            <div className="card" key={stat.label} style={{ textAlign: "center" }}>
              <span style={{ fontSize: 24 }}>{stat.icon}</span>
              <p
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: "var(--color-primary)",
                  margin: "8px 0 4px",
                  fontFamily: "JetBrains Mono, monospace",
                }}
              >
                {stat.value}
              </p>
              <p style={{ fontSize: 13, color: "var(--color-text-muted)" }}>{stat.label}</p>
            </div>
          ))}
        </div>

        {/* 快速登入 — 四種條件組 */}
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>
          🚀 快速登入（選擇條件組）
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)",
            gap: 16,
            marginBottom: 40,
          }}
        >
          {data?.conditions?.map((cond) => (
            <div key={cond.id} style={{ position: "relative" }}>
              {loginLoading === cond.name && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "rgba(0,0,0,0.5)",
                    borderRadius: 12,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 10,
                    fontSize: 14,
                    color: "white",
                  }}
                >
                  登入中...
                </div>
              )}
              <QuickLoginCard condition={cond} onLogin={handleQuickLogin} />
            </div>
          ))}
        </div>

        {/* 題目列表 */}
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>📋 題目列表</h2>
        <div className="card" style={{ marginBottom: 32, overflow: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                {["Phase", "序號", "標題", "難度", "概念標籤"].map((h) => (
                  <th
                    key={h}
                    style={{
                      textAlign: "left",
                      padding: "10px 12px",
                      color: "var(--color-text-muted)",
                      fontWeight: 500,
                      fontSize: 12,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data?.items?.map((item) => (
                <tr
                  key={item.id}
                  style={{ borderBottom: "1px solid var(--color-border)" }}
                >
                  <td style={{ padding: "10px 12px" }}>
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: 12,
                        background: "var(--color-surface-2)",
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    >
                      P{item.phase}
                    </span>
                  </td>
                  <td style={{ padding: "10px 12px", color: "var(--color-text-muted)" }}>
                    {item.orderIndex}
                  </td>
                  <td style={{ padding: "10px 12px", fontWeight: 500 }}>{item.title}</td>
                  <td style={{ padding: "10px 12px" }}>
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: 12,
                        fontSize: 11,
                        background:
                          item.difficulty === "easy"
                            ? "rgba(34, 197, 94, 0.15)"
                            : item.difficulty === "medium"
                            ? "rgba(245, 158, 11, 0.15)"
                            : "rgba(239, 68, 68, 0.15)",
                        color:
                          item.difficulty === "easy"
                            ? "var(--color-success)"
                            : item.difficulty === "medium"
                            ? "var(--color-warning)"
                            : "var(--color-error)",
                      }}
                    >
                      {item.difficulty}
                    </span>
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {item.conceptTags.map((tag) => (
                        <span
                          key={tag}
                          style={{
                            padding: "1px 6px",
                            borderRadius: 8,
                            background: "var(--color-surface-2)",
                            fontSize: 11,
                            color: "var(--color-text-muted)",
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 受試者列表 */}
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>👥 受試者紀錄</h2>
        <div className="card" style={{ overflow: "auto" }}>
          {!data?.participants || data.participants.length === 0 ? (
            <p style={{ textAlign: "center", padding: 20, color: "var(--color-text-muted)" }}>
              尚無受試者紀錄
            </p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                  {["代碼", "條件組", "Phase", "作答數", "事件數", "建立時間"].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        padding: "10px 12px",
                        color: "var(--color-text-muted)",
                        fontWeight: 500,
                        fontSize: 12,
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data?.participants?.map((p) => (
                  <tr key={p.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                    <td style={{ padding: "10px 12px", fontWeight: 600, fontFamily: "JetBrains Mono, monospace" }}>
                      {p.code}
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 12,
                          background: "var(--color-surface-2)",
                          fontSize: 11,
                        }}
                      >
                        {p.conditionLabel}
                      </span>
                    </td>
                    <td style={{ padding: "10px 12px" }}>P{p.currentPhase}</td>
                    <td
                      style={{
                        padding: "10px 12px",
                        fontFamily: "JetBrains Mono, monospace",
                        color: "var(--color-primary)",
                      }}
                    >
                      {p.attempts}
                    </td>
                    <td
                      style={{
                        padding: "10px 12px",
                        fontFamily: "JetBrains Mono, monospace",
                        color: "var(--color-warning)",
                      }}
                    >
                      {p.events}
                    </td>
                    <td style={{ padding: "10px 12px", color: "var(--color-text-muted)", fontSize: 12 }}>
                      {new Date(p.createdAt).toLocaleString("zh-TW")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* 底部連結 */}
        <div
          style={{
            marginTop: 32,
            textAlign: "center",
            paddingBottom: 40,
          }}
        >
          <a
            href="/"
            style={{
              color: "var(--color-text-muted)",
              textDecoration: "none",
              fontSize: 13,
            }}
          >
            ← 回到正式登入頁
          </a>
        </div>
      </div>
    </div>
  );
}
