# 任務計畫：假性精熟研究平台 MVP

## 目標

建立一個網頁式研究平台（Next.js + TypeScript + PostgreSQL），用於探討 AI 輔助程式碼追蹤任務中的「假性精熟」現象，支援受試者分組、三階段實驗流程、歷程蒐證、AI 代理與介入機制。

## 當前階段

Phase 4

## 各階段

### Phase 1: 專案初始化與結構

- [ ] 初始化 Next.js 專案（App Router + TypeScript + Tailwind）
- [ ] 安裝額外依賴（Prisma、Shadcn UI 等）
- [ ] 驗證開發伺服器可正常啟動
- **Status:** complete ✅

### Phase 2: 資料庫 Schema 設計

- [ ] 定義 Prisma Schema（Participant, Condition, Item, Attempt, EventLog, AIMessage）
- [ ] 設定 PostgreSQL 連線
- [ ] 執行 Migration
- **Status:** complete ✅

### Phase 3: 受試者登入與分組 API

- [ ] 建立 Prisma Client 單例
- [ ] 實作登入 API（POST /api/auth/login）
- [ ] 實作隨機分組邏輯
- **Status:** complete ✅

### Phase 4: Trace Player 元件開發

- [ ] CodeDisplay（程式碼顯示 + 語法高亮）
- [ ] OptionSelector（選項選擇器 + 事件紀錄）
- [ ] ConfidenceSlider（信心滑桿 0-100）
- [ ] 組裝作答頁面（/task/[taskId]）
- **Status:** in_progress

### Phase 5: 證據日誌整合

- [ ] 建立日誌 API（POST /api/log）
- [ ] 建立前端 useLogger Hook
- [ ] 整合至 Trace Player 元件
- **Status:** pending

### Phase 6: AI 代理與介入機制

- [ ] 實作 ai-gatekeeper 介入邏輯
- [ ] 實作 AI 代理 API（POST /api/ai/chat）
- [ ] AI 面板 UI（Hint / Explain / Result 按鈕）
- **Status:** pending

### Phase 7: 測試與驗證

- [ ] 端對端流程測試
- [ ] 資料匯出驗證
- **Status:** pending

## 關鍵問題

1. PostgreSQL 是否使用 Docker（OrbStack）運行？→ 待確認
2. AI 模型使用哪個 API？→ MVP 使用 mock，後續串接 OpenAI/Gemini
3. Shadcn UI 版本使用 v2？→ 待確認

## 已做決定

| 決定                     | 理由                                   |
| ------------------------ | -------------------------------------- |
| Next.js App Router       | 同一套語言前後端，適合快速迭代研究系統 |
| PostgreSQL + Prisma      | 事件流 JSON 支援好，研究資料整合方便   |
| Tailwind CSS + Shadcn UI | 高品質 UI 且快速開發                   |
| 匿名代碼登入             | 研究倫理要求，不存姓名與學號           |

## 遇到的錯誤

| 錯誤 | 嘗試次數 | 解決方式 |
| ---- | -------- | -------- |
|      | 1        |          |

## 備註

- 每完成一個階段後更新狀態：pending → in_progress → complete
- 重大決策前重新閱讀此計畫
- 記錄所有錯誤以避免重複
