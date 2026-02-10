// ============================================================
// 事件日誌 API
// POST /api/log
// Body: { participantId, eventType, eventData?, itemId?, phase? }
// ============================================================
import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { participantId, eventType, eventData, itemId, phase } = body;

    if (!participantId || !eventType) {
      return NextResponse.json(
        { error: "缺少 participantId 或 eventType" },
        { status: 400 }
      );
    }

    await prisma.eventLog.create({
      data: {
        participantId,
        eventType,
        eventData: eventData ?? undefined,
        itemId: itemId ?? null,
        phase: phase ?? null,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("紀錄事件錯誤:", error);
    return NextResponse.json(
      { error: "伺服器內部錯誤" },
      { status: 500 }
    );
  }
}
