// ============================================================
// 開發測試 API — 以指定條件組登入（跳過隨機分組）
// POST /api/dev/login-as
// Body: { code: string, conditionName: string }
// ============================================================
import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { code, conditionName } = await req.json();

    if (!code || !conditionName) {
      return NextResponse.json(
        { error: "需要 code 和 conditionName" },
        { status: 400 }
      );
    }

    const condition = await prisma.condition.findUnique({
      where: { name: conditionName },
    });

    if (!condition) {
      return NextResponse.json(
        { error: `找不到條件組：${conditionName}` },
        { status: 404 }
      );
    }

    const trimmedCode = code.trim().toUpperCase();

    // 刪除舊的相同 code 的受試者（測試用）
    const existing = await prisma.participant.findUnique({
      where: { code: trimmedCode },
    });

    if (existing) {
      // 先刪除關聯資料
      await prisma.eventLog.deleteMany({ where: { participantId: existing.id } });
      await prisma.attempt.deleteMany({ where: { participantId: existing.id } });
      await prisma.aIMessage.deleteMany({ where: { participantId: existing.id } });
      await prisma.participant.delete({ where: { id: existing.id } });
    }

    // 建立新受試者到指定條件組
    const participant = await prisma.participant.create({
      data: {
        code: trimmedCode,
        conditionId: condition.id,
      },
      include: { condition: true },
    });

    return NextResponse.json({
      success: true,
      participant: {
        id: participant.id,
        code: participant.code,
        currentPhase: participant.currentPhase,
        condition: {
          id: participant.condition.id,
          name: participant.condition.name,
          label: participant.condition.label,
          gateType: participant.condition.gateType,
        },
      },
    });
  } catch (error) {
    console.error("Dev login-as 錯誤:", error);
    return NextResponse.json({ error: "伺服器錯誤" }, { status: 500 });
  }
}
