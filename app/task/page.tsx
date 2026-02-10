"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Bot, Brain, CheckCircle, XCircle, PartyPopper } from "lucide-react"; // Import Icons
import { useEventLogger, useItemTimer } from "@/hooks/useEventLogger";
import { Gate } from "@/components/Gates";
import AIChatPanel from "@/components/AIChatPanel";

// ============================================================
// 型別定義
// ============================================================
interface Option {
  id: string;
  text: string;
}

interface Item {
  id: string;
  title: string;
  codeContent: string;
  language: string;
  question: string;
  options: Option[];
  phase: number;
  orderIndex: number;
  completed: boolean;
}

interface Participant {
  id: string;
  code: string;
  currentPhase: number;
  condition: {
    id: string;
    name: string;
    label: string;
    gateType: string | null;
  };
}

// ============================================================
// 主頁面
// ============================================================
export default function TaskPage() {
  const router = useRouter();
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [confidence, setConfidence] = useState(50);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<{
    isCorrect: boolean;
    correctOption: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  // AI 相關狀態
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [gateCompleted, setGateCompleted] = useState(false);
  const [lastAIResponse, setLastAIResponse] = useState("");
  const [selfExplainNeeded, setSelfExplainNeeded] = useState(false);


  // Hooks
  const { log } = useEventLogger(participant?.id);
  const { reset: resetTimer, elapsed } = useItemTimer();

  // ---- 讀取受試者資訊 ----
  useEffect(() => {
    const stored = sessionStorage.getItem("participant");
    console.log("TaskPage: stored participant", stored);
    if (!stored) {
      console.log("TaskPage: no participant found, redirecting");
      router.push("/");
      return;
    }
    try {
      const p = JSON.parse(stored);
      console.log("TaskPage: parsed participant", p);
      setParticipant(p);
    } catch (e) {
      console.error("TaskPage: parse error", e);
      router.push("/");
    }
  }, [router]);

  // ---- 載入題目 ----
  const loadItems = useCallback(async () => {
    console.log("TaskPage: loadItems called, participant:", participant);
    if (!participant) return;
    try {
      console.log("TaskPage: fetching items...");
      const res = await fetch(`/api/items?participantId=${participant.id}`);
      const data = await res.json();
      console.log("TaskPage: items loaded", data);
      if (data.items) {
        setItems(data.items);
        const firstIncomplete = data.items.findIndex(
          (i: Item) => !i.completed
        );
        setCurrentIndex(firstIncomplete >= 0 ? firstIncomplete : 0);
      }
    } catch(e) {
      console.error("載入題目失敗", e);
    } finally {
      console.log("TaskPage: setting loading to false");
      setLoading(false);
    }
  }, [participant]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  // ---- 題目切換時重設狀態 ----
  useEffect(() => {
    setSelectedOption(null);
    setConfidence(50);
    setSubmitted(false);
    setResult(null);
    setShowAIPanel(false);
    setGateCompleted(false);
    setLastAIResponse("");
    setSelfExplainNeeded(false);

    resetTimer();

    if (participant && items[currentIndex]) {
      log("ITEM_START", { itemIndex: currentIndex }, items[currentIndex].id, items[currentIndex].phase);
    }
  }, [currentIndex, participant, items, resetTimer, log]);

  // ---- 取得當前 gateType ----
  const gateType = participant?.condition?.gateType || null;
  const conditionName = participant?.condition?.name || "";

  // ---- AI 是否可用 ----
  const isAIAvailable = () => {
    // NO_INTERVENTION：直接可用
    if (conditionName === "NO_INTERVENTION") return true;
    // PREDICTION：需先完成預測
    if (gateType === "PREDICTION") return gateCompleted;
    // SELF_EXPLAIN：直接可用（但看到回覆後需解釋）
    if (gateType === "SELF_EXPLAIN") return true;
    return true;
  };

  // ---- 開啟 AI 面板 ----
  const handleOpenAI = () => {
    if (submitted) return;

    // 如果是 PREDICTION 且未完成，直接開啟面板（面板內會顯示 Gate）
    if (gateType === "PREDICTION" && !gateCompleted) {
       setShowAIPanel(true);
       log("GATE_TRIGGERED", { gateType: "PREDICTION" }, items[currentIndex]?.id, items[currentIndex]?.phase);
       return;
    }

    if (!isAIAvailable()) {
      // 其他 blocked 情況 (雖目前邏輯應該不會跑到這，保留保險)
      return;
    }

    setShowAIPanel(true);
    log("AI_PANEL_OPEN", { gateType }, items[currentIndex]?.id, items[currentIndex]?.phase);
  };


  // ---- 選項變更 ----
  const handleOptionChange = (optionId: string) => {
    if (submitted) return;
    const currentItem = items[currentIndex];
    if (selectedOption !== null && selectedOption !== optionId) {
      log("OPTION_CHANGE", { from: selectedOption, to: optionId }, currentItem.id, currentItem.phase);
    } else {
      log("OPTION_SELECT", { option: optionId }, currentItem.id, currentItem.phase);
    }
    setSelectedOption(optionId);
  };

  // ---- 信心變更（防止過度觸發，用 debounce 概念） ----
  const handleConfidenceChange = (value: number) => {
    setConfidence(value);
  };

  const handleConfidenceCommit = () => {
    if (items[currentIndex]) {
      log("CONFIDENCE_CHANGE", { value: confidence }, items[currentIndex].id, items[currentIndex].phase);
    }
  };

  // ---- 提交作答 ----
  const handleSubmit = async () => {
    if (!selectedOption || !participant) return;
    const currentItem = items[currentIndex];

    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId: participant.id,
          itemId: currentItem.id,
          selectedOption,
          confidencePre: confidence,
          startedAt: new Date(Date.now() - elapsed()).toISOString(),
        }),
      });

      const data = await res.json();
      if (data.success) {
        setResult({
          isCorrect: data.isCorrect,
          correctOption: data.correctOption,
        });
        setSubmitted(true);

        log(
          "SUBMIT",
          {
            selectedOption,
            isCorrect: data.isCorrect,
            confidence,
            timeSpentMs: data.attempt.timeSpentMs,
            revisionCount: data.attempt.revisionCount,
          },
          currentItem.id,
          currentItem.phase
        );
      }
    } catch {
      console.error("提交失敗");
    }
  };

  // ---- 下一題 ----
  const handleNext = () => {
    if (currentIndex < items.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  // ---- Gate 回呼 ----
  const handlePredictionComplete = (prediction: string, reasoning: string) => {
    setGateCompleted(true);
    setShowAIPanel(true);
    log("GATE_SUBMITTED", { gateType: "PREDICTION", prediction, reasoning }, items[currentIndex]?.id, items[currentIndex]?.phase);
  };

  const handleSelfExplainComplete = (explanation: string) => {
    setSelfExplainNeeded(false);
    log("GATE_SUBMITTED", { gateType: "SELF_EXPLAIN", explanation }, items[currentIndex]?.id, items[currentIndex]?.phase);
  };



  // ---- AI 訊息回呼 ----
  const handleAIMessageSent = (msg: string, mode?: "hint" | "explain" | "result") => {
    log("AI_MESSAGE_SENT", { message: msg, mode }, items[currentIndex]?.id, items[currentIndex]?.phase);
  };

  const handleAIResponseReceived = (response: string) => {
    setLastAIResponse(response);
    log("AI_RESPONSE_RECEIVED", { responseLength: response.length }, items[currentIndex]?.id, items[currentIndex]?.phase);

    if (gateType === "SELF_EXPLAIN") {
      setSelfExplainNeeded(true);
    }
  };

  // ---- Loading / Empty ----
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "var(--color-text-muted)" }}>載入中...</p>
      </div>
    );
  }

  if (!participant || items.length === 0) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p style={{ fontSize: 18, marginBottom: 12 }}>🎉 已完成所有題目！</p>
          <p style={{ color: "var(--color-text-muted)", fontSize: 14 }}>感謝您的參與</p>
        </div>
      </div>
    );
  }

  const currentItem = items[currentIndex];
  const options: Option[] =
    typeof currentItem.options === "string"
      ? JSON.parse(currentItem.options)
      : currentItem.options;
  const progress = ((currentIndex + 1) / items.length) * 100;

  // 判斷是否需要顯示 gate（尚未通過門控且 AI 面板未開啟）
  const showPredictionGate = gateType === "PREDICTION" && !gateCompleted && !submitted;

  return (
    <div style={{ minHeight: "100vh", padding: "20px" }}>
      {/* 頂部導航 */}
      <header
        className="glass"
        style={{
          maxWidth: 1200,
          margin: "0 auto 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 24px",
          borderRadius: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ 
            width: 44, height: 44, borderRadius: 12, 
            background: "linear-gradient(135deg, #6366f1, #ec4899)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 4px 12px rgba(99, 102, 241, 0.3)",
            color: "white"
          }}>
            <Brain size={24} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18, fontFamily: "var(--font-heading)" }}>Phase {currentItem.phase}</div>
            <span
              style={{
                padding: "2px 8px",
                borderRadius: 6,
                background: "rgba(255,255,255,0.1)",
                fontSize: 11,
                color: "var(--color-text-muted)",
              }}
            >
              {participant.condition.label}
            </span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
             <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>Progress</span>
             <span style={{ fontSize: 16, fontWeight: 700, fontFamily: "var(--font-mono)" }}>
                {currentIndex + 1} <span style={{ color: "var(--color-text-muted)", fontSize: 12 }}>/ {items.length}</span>
             </span>
          </div>
          <div
            style={{
              padding: "6px 16px",
              borderRadius: 20,
              background: "rgba(255,255,255,0.05)",
              border: "1px solid var(--color-border)",
              fontSize: 13,
              fontFamily: "var(--font-mono)",
              color: "var(--color-text)",
            }}
          >
            {participant.code}
          </div>
        </div>
      </header>

      {/* 進度條 */}
      <div style={{ maxWidth: 1200, margin: "0 auto 32px" }}>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* 主要內容 */}
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: showAIPanel ? "1fr 1fr 380px" : "1fr 1fr",
          gap: 24,
          transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
          alignItems: "start",
        }}
        className="animate-in"
      >
        {/* 左側：程式碼 */}
        <div className="card" style={{ height: "calc(100vh - 200px)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div style={{ marginBottom: 16 }}>
             <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, fontFamily: "var(--font-heading)" }}>
               {currentItem.title}
             </h2>
             <p style={{ fontSize: 14, color: "var(--color-text-muted)", lineHeight: 1.5 }}>
               {currentItem.question}
             </p>
          </div>

          <div className="code-block" style={{ flex: 1, overflowY: "auto" }}>
            {currentItem.codeContent.split("\n").map((line, i) => (
              <span className="code-line" key={i}>
                {line || " "}
              </span>
            ))}
          </div>

          {/* AI 按鈕 */}
          {!submitted && (
            <div style={{ marginTop: 24 }}>
              {!showAIPanel ? (
                <button
                  className="btn btn-outline"
                  onClick={handleOpenAI}
                  style={{ width: "100%", gap: 12, padding: 16, fontSize: 15, borderRadius: 12 }}
                >
                  <Bot size={20} className="text-primary" /> 開啟 AI 助手
                </button>
              ) : (
                <button
                  className="btn btn-outline"
                  onClick={() => {
                    setShowAIPanel(false);
                    log("AI_PANEL_CLOSE", {}, currentItem.id, currentItem.phase);
                  }}
                  style={{ width: "100%", gap: 8, opacity: 0.7 }}
                >
                  ✕ 關閉 AI 面板
                </button>
              )}
            </div>
          )}
        </div>

        {/* 中間：作答區 */}
        <div className="card">
          <h3
            style={{
              fontSize: 16,
              fontWeight: 600,
              marginBottom: 20,
              color: "var(--color-text)",
              display: "flex", alignItems: "center", gap: 8
            }}
          >
            <span style={{ width: 4, height: 16, background: "var(--color-primary)", borderRadius: 2 }}></span>
            選擇正確的輸出
          </h3>

          {/* 選項 */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {options.map((opt) => {
              let className = "option-btn";
              if (submitted && result) {
                if (opt.id === result.correctOption) className += " correct";
                else if (opt.id === selectedOption && opt.id !== result.correctOption)
                  className += " incorrect";
              } else if (opt.id === selectedOption) {
                className += " selected";
              }

              return (
                <button
                  key={opt.id}
                  className={className}
                  onClick={() => handleOptionChange(opt.id)}
                  disabled={submitted}
                >
                  <span style={{ fontWeight: 600, marginRight: 12, color: "var(--color-primary)", fontFamily: "var(--font-heading)" }}>
                    {opt.id}.
                  </span>
                  {opt.text}
                </button>
              );
            })}
          </div>

          {/* 信心滑桿 */}
          <div style={{ marginTop: 32, padding: "20px", background: "rgba(0,0,0,0.2)", borderRadius: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
              <label style={{ fontSize: 14, fontWeight: 500, color: "var(--color-text)" }}>
                信心程度
              </label>
              <span style={{ fontSize: 16, fontWeight: 700, color: "var(--color-primary)", fontFamily: "var(--font-mono)" }}>
                {confidence}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={confidence}
              onChange={(e) => handleConfidenceChange(parseInt(e.target.value))}
              onMouseUp={handleConfidenceCommit}
              onTouchEnd={handleConfidenceCommit}
              className="confidence-slider"
              disabled={submitted}
            />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--color-text-muted)", marginTop: 8 }}>
              <span>完全不確定</span>
              <span>非常確定</span>
            </div>
          </div>







          {/* 結果回饋 */}
          {submitted && result && (
            <div
              className="animate-in glass-card"
              style={{
                marginTop: 24,
                padding: "20px",
                borderRadius: 16,
                background: result.isCorrect ? "rgba(16, 185, 129, 0.1)" : "rgba(244, 63, 94, 0.1)",
                border: `1px solid ${result.isCorrect ? "rgba(16, 185, 129, 0.3)" : "rgba(244, 63, 94, 0.3)"}`,
                boxShadow: `0 8px 24px ${result.isCorrect ? "rgba(16, 185, 129, 0.15)" : "rgba(244, 63, 94, 0.15)"}`
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8, display: "flex", alignItems: "center", gap: 10 }}>
                {result.isCorrect ? (
                  <>
                    <PartyPopper size={24} className="text-green-500" />
                    <span style={{ color: "var(--color-success)" }}>回答正確！</span>
                  </>
                ) : (
                  <>
                    <XCircle size={24} className="text-rose-500" />
                    <span style={{ color: "var(--color-error)" }}>回答錯誤</span>
                  </>
                )}
              </div>
              {!result.isCorrect && (
                <p style={{ fontSize: 14, color: "var(--color-text-muted)", marginLeft: 4 }}>
                  正確答案是{" "}
                  <strong style={{ color: "var(--color-success)", fontSize: 16 }}>{result.correctOption}</strong>
                </p>
              )}
            </div>
          )}

          {/* 操作按鈕 */}
          <div style={{ marginTop: 32, display: "flex", gap: 16 }}>
            {!submitted ? (
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={!selectedOption}
                style={{ flex: 1, padding: "14px 24px", fontSize: 16, borderRadius: 12, fontWeight: 700 }}
              >
                提交答案
              </button>
            ) : (
              <button
                className="btn btn-primary"
                onClick={handleNext}
                disabled={currentIndex >= items.length - 1}
                style={{ flex: 1, padding: "14px 24px", fontSize: 16, borderRadius: 12, fontWeight: 700 }}
              >
                {currentIndex >= items.length - 1 ? "已完成所有題目" : "下一題 →"}
              </button>
            )}
          </div>
        </div>

        {/* 右側：AI 面板（條件式顯示） */}
        {showAIPanel && currentItem && (
          <AIChatPanel
            visible={showAIPanel}
            codeContent={currentItem.codeContent}
            question={currentItem.question}
            gateType={selfExplainNeeded ? "SELF_EXPLAIN" : (gateType as "PREDICTION" | "SELF_EXPLAIN")}
            isLocked={(gateType === "PREDICTION" && !gateCompleted && !submitted) || selfExplainNeeded}
            onGateComplete={selfExplainNeeded ? handleSelfExplainComplete : handlePredictionComplete}
            onMessageSent={handleAIMessageSent}
            onResponseReceived={handleAIResponseReceived}
            onClose={() => {
              setShowAIPanel(false);
              log("AI_PANEL_CLOSE", {}, currentItem.id, currentItem.phase);
            }}
          />
        )}
      </div>
    </div>
  );
}
