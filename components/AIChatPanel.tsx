"use client";

import { useState, useRef, useEffect } from "react";
import { X, Send, Sparkles, Bot, Code, HelpCircle } from "lucide-react";
import { Gate } from "@/components/Gates";

interface Message {
  id: string;
  role: "user" | "ai";
  content: string;
  timestamp: number;
}

export interface AIChatPanelProps {
  visible: boolean;
  codeContent: string;
  question: string;
  gateType?: "PREDICTION" | "SELF_EXPLAIN";
  isLocked: boolean;
  onGateComplete?: (prediction: string, reasoning: string) => void;
  onMessageSent?: (message: string, mode: "hint" | "explain" | "result") => void;
  onResponseReceived?: (response: string) => void;
  onClose: () => void;
}

// Mock AI 回覆產生器
function generateMockResponse(userMessage: string, codeContent: string, mode?: "hint" | "explain" | "result"): string {
  if (mode === "hint") {
    return `【💡 提示】\n\n這段程式碼的核心在於迴圈與變數的變化。\n建議您：\n1. 追蹤變數在每次迭代中的數值\n2. 注意迴圈的終止條件\n3. 觀察是否有累積計算（如 sum = sum + i）`;
  }

  if (mode === "explain") {
    return `【🗣️ 解釋】\n\n讓我為您講解這段程式碼的邏輯：\n\n1. 程式首先初始化了變數。\n2. 接著進入一個迴圈結構，依序處理範圍內的數值。\n3. 在迴圈內部，變數會根據特定規則更新。\n4. 最後將計算結果印出。\n\n理解這個過程有助於您推導出正確答案。`;
  }

  if (mode === "result") {
    return `【📝 結果】\n\n經由模擬程式執行，最終的輸出結果應為...\n\n(系統註：真實 AI 模型接上後，此處將顯示正確運算結果，例如 15)`;
  }

  // 一般對話邏輯
  const lowerMsg = userMessage.toLowerCase();

  if (lowerMsg.includes("解釋") || lowerMsg.includes("說明") || lowerMsg.includes("explain")) {
    return `讓我逐行為您分析這段程式碼：\n\n這段程式碼主要使用了迴圈和條件判斷的概念。我們需要追蹤每次迭代中變數的變化。\n\n建議您嘗試手動追蹤每一步的變數值，這樣會更好理解程式的執行流程。`;
  }

  if (lowerMsg.includes("答案") || lowerMsg.includes("輸出") || lowerMsg.includes("output") || lowerMsg.includes("result")) {
    return `我不能直接告訴您答案，但我可以引導您思考：\n\n1. 首先確認初始變數值是什麼\n2. 迴圈會執行幾次？\n3. 每次迭代中變數如何改變？\n\n試著在紙上或腦中模擬每一步的執行過程。`;
  }

  if (lowerMsg.includes("提示") || lowerMsg.includes("hint") || lowerMsg.includes("幫忙")) {
    return `這是一個需要追蹤變數狀態的題目。建議您：\n\n📝 建立一個變數追蹤表\n🔄 模擬每一輪迴圈的執行\n🎯 注意特殊條件和邊界情況\n\n如果您在某個具體步驟遇到困難，請告訴我是哪一步。`;
  }

  return `收到您的問題！\n\n對於這道程式碼追蹤題，我建議您先思考以下幾點：\n- 程式碼中使用了哪些變數？\n- 控制流程（迴圈/條件）如何影響執行順序？\n- 最終的輸出語句會印出什麼值？\n\n如果您需要更具體的幫助，請告訴我您卡在哪裡。`;
}

export default function AIChatPanel({
  visible,
  codeContent,
  question,
  gateType,
  isLocked,
  onGateComplete,
  onMessageSent,
  onResponseReceived,
  onClose,
}: AIChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [chatMode, setChatMode] = useState<"hint" | "explain" | "result">("hint"); // Default mode
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 自動捲到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const contentToSend = input.trim();
    if (!contentToSend || isTyping) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: contentToSend,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    onMessageSent?.(userMsg.content, chatMode);

    // 模擬 AI 打字延遲
    setIsTyping(true);

    // 實際專案中，這裡會呼叫 API
    setTimeout(() => {
      const responseText = generateMockResponse(contentToSend, codeContent, chatMode);
      
      const aiMsg: Message = {
        id: `a-${Date.now()}`,
        role: "ai",
        content: responseText,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, aiMsg]);
      setIsTyping(false);
      onResponseReceived?.(responseText);
    }, 1500);
  };

  if (!visible) return null;

  return (
    <div
      className="glass-card animate-slide-in-right"
      style={{
        width: 400,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderLeft: "1px solid var(--color-border)",
        background: "var(--color-surface)",
        backdropFilter: "blur(12px)",
        boxShadow: "-4px 0 24px rgba(0,0,0,0.2)"
      }}
    >
      {/* 標題區 */}
      <div
        style={{
          padding: "16px 20px",
          borderBottom: "1px solid var(--color-border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "var(--color-surface)",
          zIndex: 10
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div 
            style={{ 
              width: 32, 
              height: 32, 
              borderRadius: 10, 
              background: "var(--color-primary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 10px rgba(99, 102, 241, 0.4)"
            }}
          >
            <Bot size={18} color="white" />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--color-text)" }}>
              AI 學習助手
            </h3>
            <span style={{ fontSize: 11, color: "var(--color-primary)", fontWeight: 500 }}>
              Online • 隨時為您解惑
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="icon-btn"
          style={{
            background: "transparent",
            padding: 0,
            border: "none",
            color: "var(--color-text-muted)",
          }}
        >
          <X size={18} />
        </button>
      </div>

      {/* 訊息列表 */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      > 
        {messages.length === 0 && (
          <div style={{ textAlign: "center", padding: "40px 20px", opacity: 0.6 }}>
            <Bot size={48} style={{ margin: "0 auto 16px", color: "var(--color-primary)", opacity: 0.5 }} />
            <p style={{ fontSize: 14, color: "var(--color-text-muted)" }}>
              請先選擇下方回答模式，再輸入您的問題。
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              display: "flex",
              justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
            }}
          >
            <div
              style={{
                maxWidth: "85%",
                padding: "12px 16px",
                borderRadius: msg.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                background:
                  msg.role === "user"
                    ? "var(--color-primary)"
                    : "var(--color-surface-2)",
                color: msg.role === "user" ? "white" : "var(--color-text)",
                fontSize: 14,
                lineHeight: 1.6,
                whiteSpace: "pre-wrap",
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
              }}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {isTyping && (
          <div style={{ display: "flex", justifyContent: "flex-start" }}>
            <div
              style={{
                padding: "10px 16px",
                borderRadius: "16px 16px 16px 4px",
                background: "var(--color-surface-2)",
                fontSize: 13,
                color: "var(--color-text-muted)",
              }}
            >
              <span className="pulse-glow" style={{ display: "inline-block" }}>
                AI 正在思考...
              </span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {isLocked && gateType ? (
         <div style={{ padding: 16, borderTop: "1px solid var(--color-border)", background: "var(--color-surface)" }}>
           <Gate 
             type={gateType} 
             title={gateType === "PREDICTION" ? "先猜再問" : "AI 追問：自我解釋"}
             description={gateType === "PREDICTION" ? "預測輸出以解鎖 AI" : "剛才的提示是否對您有幫助？請嘗試解釋這段程式碼。"}
             onComplete={(pred, reason) => onGateComplete?.(pred, reason)} 
           />
         </div>
      ) : (
        <>
          {/* 模式選擇區 */}
          <div
            style={{
              padding: "12px 16px 0",
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 8,
              background: "var(--color-surface)",
              borderTop: "1px solid var(--color-border)",
            }}
          >
            <button
              className={`option-btn ${chatMode === "hint" ? "selected" : ""}`}
              onClick={() => setChatMode("hint")}
              style={{ padding: "8px", fontSize: 13, textAlign: "center", justifyContent: "center", display: "flex", flexDirection: "column", gap: 4, height: 60 }}
            >
              <span style={{ fontSize: 16 }}>💡</span>
              提示
            </button>
            <button
              className={`option-btn ${chatMode === "explain" ? "selected" : ""}`}
              onClick={() => setChatMode("explain")}
              style={{ padding: "8px", fontSize: 13, textAlign: "center", justifyContent: "center", display: "flex", flexDirection: "column", gap: 4, height: 60 }}
            >
              <span style={{ fontSize: 16 }}>🗣️</span>
              解釋
            </button>
            <button
              className={`option-btn ${chatMode === "result" ? "selected" : ""}`}
              onClick={() => setChatMode("result")}
              style={{ padding: "8px", fontSize: 13, textAlign: "center", justifyContent: "center", display: "flex", flexDirection: "column", gap: 4, height: 60 }}
            >
              <span style={{ fontSize: 16 }}>📝</span>
              結果
            </button>
          </div>

          {/* 輸入區 */}
          <div
            style={{
              padding: "12px 16px",
              display: "flex",
              gap: 8,
              background: "var(--color-surface)",
              alignItems: "center"
            }}
          >
            <input
              className="input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
              placeholder={`[${chatMode === "hint" ? "提示" : chatMode === "explain" ? "解釋" : "結果"}模式] 輸入問題...`}
              style={{ flex: 1, fontSize: 14, padding: "10px 14px" }}
            />
            <button
              className="btn btn-primary"
              onClick={() => handleSend()}
              disabled={!input.trim() || isTyping}
              style={{ padding: "10px 16px", fontSize: 13, height: 42, width: 42, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              <Sparkles size={18} fill="white" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
