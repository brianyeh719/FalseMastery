"use client";

import { useCallback, useEffect, useRef } from "react";

// ============================================================
// 事件類型定義
// ============================================================
export type EventType =
  // 頁面層級
  | "PAGE_ENTER"
  | "PAGE_LEAVE"
  | "PAGE_FOCUS"
  | "PAGE_BLUR"
  // 題目層級
  | "ITEM_START"
  | "ITEM_VIEW"
  | "OPTION_SELECT"
  | "OPTION_CHANGE"
  | "CONFIDENCE_CHANGE"
  | "SUBMIT"
  | "RESULT_VIEW"
  // AI 互動
  | "AI_PANEL_OPEN" // 開啟 AI 面板
  | "AI_PANEL_CLOSE" // 關閉 AI 面板
  | "AI_MESSAGE_SENT" // 發送 AI 訊息
  | "AI_RESPONSE_RECEIVED" // 收到 AI 回覆
  | "GATE_TRIGGERED" // 觸發門控（例如點擊按鈕後顯示預測框）
  | "GATE_SUBMITTED" // 提交門控（預測/自我解釋）
  // 文字互動
  | "COPY"
  | "PASTE"
  | "TEXT_SELECT"
  // 滾動
  | "CODE_SCROLL";

interface EventPayload {
  participantId: string;
  eventType: EventType;
  eventData?: Record<string, unknown>;
  itemId?: string;
  phase?: number;
}

// ============================================================
// 批次發送佇列（減少 API 呼叫次數）
// ============================================================
const eventQueue: EventPayload[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function enqueueEvent(payload: EventPayload) {
  eventQueue.push({ ...payload, eventData: { ...payload.eventData, clientTs: Date.now() } });

  // 每 2 秒或滿 10 筆就送出
  if (eventQueue.length >= 10) {
    flushEvents();
  } else if (!flushTimer) {
    flushTimer = setTimeout(flushEvents, 2000);
  }
}

function flushEvents() {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (eventQueue.length === 0) return;

  const batch = eventQueue.splice(0, eventQueue.length);

  // 逐筆送（目前 API 是單筆，未來可改批次端點）
  for (const evt of batch) {
    fetch("/api/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(evt),
    }).catch(() => {});
  }
}

// ============================================================
// useEventLogger Hook
// ============================================================
export function useEventLogger(participantId: string | undefined) {
  const pidRef = useRef(participantId);
  pidRef.current = participantId;

  // 基本記錄函式
  const log = useCallback(
    (
      eventType: EventType,
      eventData?: Record<string, unknown>,
      itemId?: string,
      phase?: number
    ) => {
      if (!pidRef.current) return;
      enqueueEvent({
        participantId: pidRef.current,
        eventType,
        eventData,
        itemId,
        phase,
      });
    },
    []
  );

  // 頁面焦點 / 離開追蹤
  useEffect(() => {
    if (!pidRef.current) return;

    const handleFocus = () => log("PAGE_FOCUS");
    const handleBlur = () => log("PAGE_BLUR");
    const handleBeforeUnload = () => {
      log("PAGE_LEAVE");
      flushEvents(); // 離開頁面前確保送出
    };

    window.addEventListener("focus", handleFocus);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("beforeunload", handleBeforeUnload);

    log("PAGE_ENTER");

    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [log]);

  // 複製 / 貼上 追蹤
  useEffect(() => {
    if (!pidRef.current) return;

    const handleCopy = (e: ClipboardEvent) => {
      const text = window.getSelection()?.toString() || "";
      log("COPY", { textLength: text.length, text: text.slice(0, 200) });
    };

    const handlePaste = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData("text") || "";
      log("PASTE", { textLength: text.length, text: text.slice(0, 200) });
    };

    document.addEventListener("copy", handleCopy);
    document.addEventListener("paste", handlePaste);

    return () => {
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("paste", handlePaste);
    };
  }, [log]);

  return { log, flushEvents };
}

// ============================================================
// useItemTimer Hook — 追蹤每題花費時間
// ============================================================
export function useItemTimer() {
  const startRef = useRef<number>(Date.now());

  const reset = useCallback(() => {
    startRef.current = Date.now();
  }, []);

  const elapsed = useCallback(() => {
    return Date.now() - startRef.current;
  }, []);

  return { reset, elapsed };
}
