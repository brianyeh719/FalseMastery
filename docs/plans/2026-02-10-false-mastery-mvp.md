# [False Mastery Platform MVP] Implementation Plan (假性精熟平台 MVP 實作計畫)

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal (目標):** Build a web-based research platform to study "False Mastery" in AI-assisted code tracing tasks. The system must track student interactions, confidence, and AI usage patterns to differentiate between genuine understanding and reliance on AI.
(建立一個網頁式研究平台，用於探討 AI 輔助程式碼追蹤任務中的「假性精熟」現象。系統需追蹤學生互動、信心指數與 AI 使用模式，以區分真正理解與依賴 AI。)

**Architecture (架構):**

- **Frontend:** Next.js (App Router) for a responsive, reactant UI. (Next.js App Router 建立響應式 UI)
- **Backend:** Next.js API Routes for handling logic, logging, and AI proxying. (Next.js API Routes 處理邏輯、日誌與 AI 代理)
- **Database:** PostgreSQL (via Prisma) to store participant data, item banks, and granular event logs. (PostgreSQL 儲存受試者資料、題庫與詳細事件日誌)
- **Style:** Tailwind CSS + Shadcn UI for a premium, clean research interface. (Tailwind CSS + Shadcn UI 打造高品質研究介面)

**Tech Stack (技術堆疊):** Next.js 14+, TypeScript, PostgreSQL, Prisma, Tailwind CSS, Shadcn UI, Lucide React, Recharts (for dashboard).

---

## Task 1: Project Initialization & Structure (專案初始化與結構)

**Files:**

- Create: `package.json` (via init)
- Create: `.env`
- Modify: `tsconfig.json`

**Step 1: Initialize Next.js Project (初始化 Next.js 專案)**
Run: `npx create-next-app@latest . --typescript --tailwind --eslint`
(Select Yes for App Router, No for src directory if preferred, Yes for Import Alias)

**Step 2: Install Additional Dependencies (安裝額外依賴)**
Run: `npm install prisma @prisma/client lucide-react clsx tailwind-merge`
Run: `npx shadcn-ui@latest init` (Select default style)

**Step 3: Verify Setup (驗證設定)**
Run: `npm run dev`
Expected: Server starts on localhost:3000.

**Step 4: Commit**

```bash
git add .
git commit -m "chore: initialize next.js project with typescript and tailwind"
```

---

## Task 2: Database Schema Design (資料庫 Schema 設計)

**Files:**

- Create: `prisma/schema.prisma`
- Create: `.env` (Database URL)

**Step 1: Define Schema for Participants & Conditions (定義受試者與實驗條件 Schema)**

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model InExperimentCondition {
  id          String   @id @default(cuid())
  name        String   // e.g., "AI_Allowed_No_Intervention", "Prediction_Gate"
  description String?
  participants Participant[]
}

model Participant {
  id          String   @id // User-provided code (e.g., student ID hash)
  code        String   @unique
  conditionId String
  condition   InExperimentCondition @relation(fields: [conditionId], references: [id])
  createdAt   DateTime @default(now())
  attempts    Attempt[]
  events      EventLog[]
  aiMessages  AIMessage[]
}

model Item {
  id          String   @id @default(cuid())
  codeContent String   // The code snippet
  question    String
  options     Json     // Array of options
  correctOption String
  version     String   // "A", "B", "Transfer"
  difficulty  String?
  attempts    Attempt[]
}

model Attempt {
  id            String   @id @default(cuid())
  participantId String
  itemId        String
  participant   Participant @relation(fields: [participantId], references: [id])
  item          Item        @relation(fields: [itemId], references: [id])
  selectedOption String
  isCorrect     Boolean
  confidence    Int     // 0-100
  startTime     DateTime
  submitTime    DateTime @default(now())
}

model EventLog {
  id            String   @id @default(cuid())
  participantId String
  participant   Participant @relation(fields: [participantId], references: [id])
  eventType     String   // "OPTION_CHANGE", "OPEN_AI", "VIEW_HINT" (事件類型)
  eventData     Json?
  timestamp     DateTime @default(now())
}

model AIMessage {
  id            String   @id @default(cuid())
  participantId String
  participant   Participant @relation(fields: [participantId], references: [id])
  role          String   // "user" or "assistant"
  content       String
  timestamp     DateTime @default(now())
}
```

**Step 2: Generate Migration (產生 Migration)**
Run: `npx prisma migrate dev --name init_schema`

**Step 3: Commit**

```bash
git add prisma/schema.prisma
git commit -m "feat: define initial database schema for false mastery platform"
```

---

## Task 3: Participant Login & Grouping API (受試者登入與分組 API)

**Files:**

- Create: `app/api/auth/login/route.ts`
- Create: `lib/db.ts` (Prisma Client instance)

**Step 1: Create Prisma Singleton (建立 Prisma 單例)**

```typescript
// lib/db.ts
import { PrismaClient } from "@prisma/client";

const prismaClientSingleton = () => {
  return new PrismaClient();
};

declare global {
  var prisma: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = globalThis.prisma ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== "production") globalThis.prisma = prisma;
```

**Step 2: Implement Login API with Random Assignment (實作登入與隨機分組 API)**

```typescript
// app/api/auth/login/route.ts
// Pseudo-code
import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function POST(req: Request) {
  const { code } = await req.json();

  // Check if participant exists (檢查受試者是否存在)
  let participant = await prisma.participant.findUnique({ where: { code } });

  if (!participant) {
    // Assign random condition (隨機分配條件組)
    const conditions = await prisma.inExperimentCondition.findMany();
    if (conditions.length === 0) {
      return NextResponse.json(
        { error: "No conditions found" },
        { status: 500 },
      );
    }
    const randomCondition =
      conditions[Math.floor(Math.random() * conditions.length)];

    // Create participant (建立受試者資料)
    participant = await prisma.participant.create({
      data: {
        code,
        id: code, // Simplification for MVP
        conditionId: randomCondition.id,
      },
    });
  }

  return NextResponse.json({ participant });
}
```

**Step 3: Verify API (驗證 API)**
Test via Postman or curl: `POST /api/auth/login` with `{"code": "TEST001"}`.

**Step 4: Commit**

```bash
git add app/api lib/db.ts
git commit -m "feat: implement participant login and automated condition assignment"
```

---

## Task 4: Trace Player Component (Trace Player 元件開發)

**Files:**

- Create: `components/trace-player/CodeDisplay.tsx`
- Create: `components/trace-player/OptionSelector.tsx`
- Create: `components/trace-player/ConfidenceSlider.tsx`
- Create: `app/task/[taskId]/page.tsx`

**Step 1: Create Code Display (建立程式碼顯示元件)**
Use `prismjs` or similar for syntax highlighting.

```tsx
// components/trace-player/CodeDisplay.tsx
export function CodeDisplay({ code }: { code: string }) {
  return (
    <pre className="bg-slate-900 text-slate-50 p-4 rounded-lg overflow-x-auto">
      <code>{code}</code>
    </pre>
  );
}
```

**Step 2: Create Logged Option Selector (建立具紀錄功能的選項選擇器)**
Must log clicks to standard output or console for now (backend logging later).
(點擊時需紀錄 "OPTION_CHANGE" 事件)

```tsx
// components/trace-player/OptionSelector.tsx
// On click, fire an event handler passed from parent that logs "OPTION_CHANGE"
```

**Step 3: Assemble Page (組裝頁面)**
Layout: Left (Code), Right (Options + Confidence + Submit).
(佈局：左側程式碼，右側選項 + 信心 + 提交按鈕)

**Step 4: Commit**

```bash
git add components app/task
git commit -m "feat: build core trace player ui components"
```

---

## Task 5: Evidence Logger Integration (證據日誌整合)

**Files:**

- Create: `app/api/log/route.ts`
- Create: `lib/logger.ts` (Frontend utility)

**Step 1: Create Log API (建立日誌 API)**

```typescript
// app/api/log/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function POST(req: Request) {
  const { participantId, eventType, eventData } = await req.json();
  await prisma.eventLog.create({
    data: { participantId, eventType, eventData },
  });
  return NextResponse.json({ success: true });
}
```

**Step 2: Frontend Logger Hook (建立前端日誌 Hook)**

```typescript
// lib/hooks/useLogger.ts
// Hook that sends logs to /api/log without blocking (非同步發送日誌，不阻塞)
```

**Step 3: Integrate with Trace Player (整合至 Trace Player)**
Update `OptionSelector` to call `useLogger` on interaction.
(更新 `OptionSelector`，在互動時呼叫 `useLogger`)

**Step 4: Commit**

```bash
git add app/api/log lib/hooks
git commit -m "feat: implement evidence logging system"
```

---

## Task 6: AI Proxy & Gatekeeper (AI 代理與介入機制 MVP)

**Files:**

- Create: `app/api/ai/chat/route.ts`
- Create: `lib/ai-gatekeeper.ts`

**Step 1: Implement Gatekeeper Logic (實作介入邏輯)**

```typescript
// lib/ai-gatekeeper.ts
export function checkPermission(condition: string, phase: string) {
  // Return whether AI is allowed and what intervention is active
  // 回傳是否允許使用 AI 以及當前的介入策略
}
```

**Step 2: Implement AI Proxy API (實作 AI 代理 API)**

1. Receive prompt from client. (接收客戶端的 Prompt)
2. Check `checkPermission`. (檢查權限)
3. If allowed, forward to LLM (e.g., OpenAI/Gemini mock for MVP). (若允許，轉發給 LLM)
4. Log the interaction in `AIMessage`. (紀錄互動至 AIMessage)
5. Return response. (回傳回應)

**Step 3: Commit**

```bash
git add app/api/ai lib/ai-gatekeeper.ts
git commit -m "feat: implement ai proxy with experimental condition checks"
```

---

## Execution Handoff (執行交接)

**Plan complete and saved to `docs/plans/2026-02-10-false-mastery-mvp.md`. Two execution options:**
**(計畫已完成並儲存。兩個執行選項：)**

**1. Subagent-Driven (this session)** - I dispatch fresh subagent per task, review between tasks, fast iteration
**(1. 子代理驅動 (本區段)** - 我會為每個任務分派新的子代理，任務間進行審查，快速迭代)

**2. Parallel Session (separate)** - Open new session with executing-plans, batch execution with checkpoints
**(2. 平行區段 (分開)** - 開啟新的區段並使用 executing-plans，批次執行並設立檢查點)

**Which approach? (請問選擇哪種方式？)**
