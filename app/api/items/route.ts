// ============================================================
// 題目 API - 取得受試者當前 phase 的題目
// GET /api/items?participantId=xxx
// ============================================================
import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const participantId = url.searchParams.get("participantId");

    if (!participantId) {
      return NextResponse.json(
        { error: "缺少 participantId 參數" },
        { status: 400 }
      );
    }

    const participant = await prisma.participant.findUnique({
      where: { id: participantId },
    });

    if (!participant) {
      return NextResponse.json(
        { error: "找不到受試者" },
        { status: 404 }
      );
    }

    // 取得當前 phase 的題目
    const items = await prisma.item.findMany({
      where: { phase: participant.currentPhase },
      orderBy: { orderIndex: "asc" },
      select: {
        id: true,
        title: true,
        codeContent: true,
        language: true,
        question: true,
        options: true,
        phase: true,
        orderIndex: true,
        // 不回傳 correctOption（避免前端洩題）
      },
    });

    // 取得已作答的題目 ID
    const completedAttempts = await prisma.attempt.findMany({
      where: { participantId },
      select: { itemId: true },
    });
    const completedIds = new Set(completedAttempts.map((a) => a.itemId));

    return NextResponse.json({
      phase: participant.currentPhase,
      items: items.map((item) => ({
        ...item,
        completed: completedIds.has(item.id),
      })),
    });
  } catch (error) {
    console.error("取得題目錯誤:", error);
    return NextResponse.json(
      { error: "伺服器內部錯誤" },
      { status: 500 }
    );
  }
}
