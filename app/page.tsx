"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "登入失敗");
        return;
      }

      // 儲存受試者資訊到 sessionStorage
      sessionStorage.setItem("participant", JSON.stringify(data.participant));
      router.push("/task");
    } catch {
      setError("無法連線到伺服器");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
    >
      <div className="card animate-in" style={{ maxWidth: 420, width: "100%" }}>
        {/* 標題 */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "linear-gradient(135deg, #6366f1, #818cf8)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
              fontSize: 24,
            }}
          >
            🧠
          </div>
          <h1
            style={{
              fontSize: 22,
              fontWeight: 700,
              marginBottom: 6,
              background: "linear-gradient(135deg, #e8e8f0, #a0a0c0)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            程式碼追蹤學習平台
          </h1>
          <p style={{ color: "var(--color-text-muted)", fontSize: 14 }}>
            請輸入您的受試者代碼開始
          </p>
        </div>

        {/* 表單 */}
        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: 16 }}>
            <label
              style={{
                display: "block",
                fontSize: 13,
                fontWeight: 500,
                color: "var(--color-text-muted)",
                marginBottom: 6,
              }}
            >
              受試者代碼
            </label>
            <input
              className="input"
              type="text"
              placeholder="例如：P001"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoFocus
              style={{ textTransform: "uppercase", letterSpacing: 2 }}
            />
          </div>

          {error && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 8,
                background: "rgba(239, 68, 68, 0.1)",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                color: "var(--color-error)",
                fontSize: 13,
                marginBottom: 16,
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary pulse-glow"
            disabled={loading || !code.trim()}
            style={{ width: "100%", padding: "12px 20px", fontSize: 15 }}
          >
            {loading ? "登入中..." : "進入學習"}
          </button>
        </form>

        <p
          style={{
            textAlign: "center",
            fontSize: 12,
            color: "var(--color-text-muted)",
            marginTop: 20,
            opacity: 0.6,
          }}
        >
          本平台僅用於研究目的，資料匿名處理
        </p>
      </div>
    </div>
  );
}
