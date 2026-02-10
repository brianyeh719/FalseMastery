"use client";

import { useState } from "react";
import { Sparkles, CheckCircle } from "lucide-react";

// ============================================================
// Gate — 通用門控組件
// 支援 "PREDICTION" (先猜再問) 與 "SELF_EXPLAIN" (自我解釋)
// ============================================================

export interface GateProps {
  onComplete: (prediction: string, reasoning: string) => void;
  title?: string;
  description?: string;
  type?: "PREDICTION" | "SELF_EXPLAIN";
}

export function Gate({ onComplete, title = "先猜再問", description = "使用 AI 之前，請先填寫您的預測", type = "PREDICTION" }: GateProps) {
  const [prediction, setPrediction] = useState("");
  const [reasoning, setReasoning] = useState("");

  const canSubmit = type === "PREDICTION" 
    ? (prediction.trim().length > 0 && reasoning.trim().length >= 10)
    : (reasoning.trim().length >= 10);

  return (
    <div className="animate-in" style={{ padding: 1 }}>
      <div style={{ background: "var(--color-surface-2)", borderRadius: 12, padding: 16, border: "1px solid var(--color-border)" }}>
      
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 10,
            background: type === "PREDICTION" ? "var(--color-primary)" : "var(--color-secondary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            boxShadow: type === "PREDICTION" ? "0 4px 12px rgba(99, 102, 241, 0.3)" : "none"
          }}
        >
          <Sparkles size={18} fill="white" />
        </div>
        <div>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: "var(--color-text)" }}>{title}</h3>
          <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
            {description}
          </p>
        </div>
      </div>

      {type === "PREDICTION" && (
        <div style={{ marginBottom: 12 }}>
          <label
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 500,
              color: "var(--color-text-muted)",
              marginBottom: 6,
            }}
          >
            您預測的輸出結果
          </label>
          <input
            className="input"
            value={prediction}
            onChange={(e) => setPrediction(e.target.value)}
            placeholder="例如：10"
            style={{ background: "var(--color-surface)", fontSize: 13, padding: "8px 12px" }}
          />
        </div>
      )}

      <div style={{ marginBottom: 16 }}>
        <label
          style={{
            display: "block",
            fontSize: 12,
            fontWeight: 500,
            color: "var(--color-text-muted)",
            marginBottom: 6,
          }}
        >
          {type === "PREDICTION" ? "推理過程（至少 10 字）" : "自我解釋（至少 10 字）"}
        </label>
        <textarea
          className="input"
          value={reasoning}
          onChange={(e) => setReasoning(e.target.value)}
          placeholder={type === "PREDICTION" ? "請描述您是如何推理出這個結果的..." : "請試著解釋這段程式碼的運作邏輯..."}
          rows={2}
          style={{ 
            resize: "none", 
            minHeight: 60, 
            background: "var(--color-surface)", 
            fontSize: 13,
            padding: "8px 12px",
            lineHeight: 1.5
          }}
        />
      </div>

      <button
        onClick={() => onComplete(prediction, reasoning)}
        disabled={!canSubmit}
        className="btn-primary"
        style={{
          width: "100%",
          opacity: canSubmit ? 1 : 0.5,
          cursor: canSubmit ? "pointer" : "not-allowed",
          padding: "8px",
          fontSize: 13,
          borderRadius: 8,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8
        }}
      >
        <CheckCircle size={16} />
        {type === "PREDICTION" ? "確認預測，開啟 AI 對話" : "提交解釋，解鎖 AI"}
      </button>
      </div>
    </div>
  );
}
