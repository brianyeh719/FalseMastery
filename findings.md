# 發現與決策紀錄

## 需求摘要

- 網頁式學習平台，研究 AI 輔助下的假性精熟現象
- 教材：程式碼輸出預測（Trace Task），10-25 行程式碼片段
- 四組實驗條件：無介入 / 先猜再問 / 自我解釋 / 延遲顯示
- 三階段流程：練習(AI可用) → 延遲測驗(AI禁用) → 遷移測驗(AI禁用)
- 歷程蒐證：選項變更、作答時間、信心、AI 互動
- 匿名化登入（受試者代碼）
- 研究者後台（題庫管理、進度監看、CSV 匯出）

## 研究發現

- 專案目錄 `/Users/YEH/FalseMastery` 已有 git 初始化
- 目前只有 DevPlan.md 與 ResearchConcept.md 兩個文件
- 需要從零開始初始化 Next.js 專案

## 技術決策

| 決定                     | 理由                      |
| ------------------------ | ------------------------- |
| Next.js 14+ (App Router) | TypeScript 全端，快速迭代 |
| Prisma + PostgreSQL      | ORM + JSON 欄位支援事件流 |
| Tailwind CSS + Shadcn UI | 高品質 UI 元件庫          |
| prismjs                  | 程式碼語法高亮            |

## 遇到的問題

| 問題 | 解決方式 |
| ---- | -------- |
|      |          |

## 資源

- DevPlan.md: `/Users/YEH/FalseMastery/DevPlan.md`
- ResearchConcept.md: `/Users/YEH/FalseMastery/ResearchConcept.md`
- Implementation Plan: `/Users/YEH/FalseMastery/docs/plans/2026-02-10-false-mastery-mvp.md`

---

_每 2 次瀏覽/搜尋操作後更新此檔案_
