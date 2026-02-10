// ============================================================
// 提交作答 API
// POST /api/attempts
// Body: { participantId, itemId, selectedOption, confidencePre, startedAt }
// ============================================================
import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { participantId, itemId, selectedOption, confidencePre, startedAt } = body;

    if (!participantId || !itemId || !selectedOption) {
      return NextResponse.json(
        { error: "缺少必要欄位" },
        { status: 400 }
      );
    }

    // 取得題目的正確答案
    const item = await prisma.item.findUnique({ where: { id: itemId } });
    if (!item) {
      return NextResponse.json({ error: "題目不存在" }, { status: 404 });
    }

    const participant = await prisma.participant.findUnique({
      where: { id: participantId },
    });
    if (!participant) {
      return NextResponse.json({ error: "受試者不存在" }, { status: 404 });
    }

    const isCorrect = selectedOption === item.correctOption;
    const now = new Date();
    const startTime = new Date(startedAt);
    const timeSpentMs = now.getTime() - startTime.getTime();

    // 計算選項修改次數（從 EventLog 取得）
    const revisionEvents = await prisma.eventLog.count({
      where: {
        participantId,
        itemId,
        eventType: "OPTION_CHANGE",
      },
    });

    // 建立或更新作答紀錄
    const attempt = await prisma.attempt.upsert({
      where: {
        participantId_itemId: {
          participantId,
          itemId,
        },
      },
      update: {
        selectedOption,
        isCorrect,
        confidencePre: confidencePre ?? null,
        revisionCount: revisionEvents,
        submittedAt: now,
        timeSpentMs,
      },
      create: {
        participantId,
        itemId,
        phase: participant.currentPhase,
        selectedOption,
        isCorrect,
        confidencePre: confidencePre ?? null,
        revisionCount: revisionEvents,
        startedAt: startTime,
        submittedAt: now,
        timeSpentMs,
      },
    });

    return NextResponse.json({
      success: true,
      isCorrect,
      correctOption: item.correctOption,
      attempt: {
        id: attempt.id,
        isCorrect: attempt.isCorrect,
        timeSpentMs: attempt.timeSpentMs,
        revisionCount: attempt.revisionCount,
      },
    });
  } catch (error) {
    console.error("提交作答錯誤:", error);
    return NextResponse.json(
      { error: "伺服器內部錯誤" },
      { status: 500 }
    );
  }
}
