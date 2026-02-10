// ============================================================
// 開發測試 API — 取得所有條件組與受試者資料
// GET /api/dev/overview
// ============================================================
import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const conditions = await prisma.condition.findMany({
      include: {
        _count: { select: { participants: true } },
      },
      orderBy: { name: "asc" },
    });

    const participants = await prisma.participant.findMany({
      include: {
        condition: { select: { name: true, label: true } },
        _count: {
          select: { attempts: true, events: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const items = await prisma.item.findMany({
      orderBy: [{ phase: "asc" }, { orderIndex: "asc" }],
      select: {
        id: true,
        title: true,
        phase: true,
        orderIndex: true,
        difficulty: true,
        conceptTags: true,
      },
    });

    const totalEvents = await prisma.eventLog.count();
    const totalAttempts = await prisma.attempt.count();

    return NextResponse.json({
      conditions,
      participants: participants.map((p) => ({
        id: p.id,
        code: p.code,
        conditionName: p.condition.name,
        conditionLabel: p.condition.label,
        currentPhase: p.currentPhase,
        attempts: p._count.attempts,
        events: p._count.events,
        createdAt: p.createdAt,
      })),
      items,
      stats: { totalEvents, totalAttempts, totalParticipants: participants.length },
    });
  } catch (error) {
    console.error("Dev API 錯誤:", error);
    return NextResponse.json({ error: "伺服器錯誤" }, { status: 500 });
  }
}
