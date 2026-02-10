// ============================================================
// 受試者登入 API
// POST /api/auth/login
// Body: { code: string }
// 回傳：受試者資料（含條件組別）
// ============================================================
import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { code } = await req.json();

    if (!code || typeof code !== "string" || code.trim().length === 0) {
      return NextResponse.json(
        { error: "請提供有效的受試者代碼" },
        { status: 400 }
      );
    }

    const trimmedCode = code.trim().toUpperCase();

    // 檢查受試者是否已存在
    let participant = await prisma.participant.findUnique({
      where: { code: trimmedCode },
      include: { condition: true },
    });

    if (!participant) {
      // 取得所有條件組別
      const conditions = await prisma.condition.findMany();
      if (conditions.length === 0) {
        return NextResponse.json(
          { error: "尚未設定實驗條件組別，請先執行種子資料" },
          { status: 500 }
        );
      }

      // 平衡分組：找出人數最少的條件組
      const counts = await prisma.participant.groupBy({
        by: ["conditionId"],
        _count: { id: true },
      });

      const countMap = new Map(
        counts.map((c) => [c.conditionId, c._count.id])
      );

      // 找出人數最少的條件組（若多個相同則隨機選一個）
      let minCount = Infinity;
      let candidates: string[] = [];

      for (const cond of conditions) {
        const count = countMap.get(cond.id) ?? 0;
        if (count < minCount) {
          minCount = count;
          candidates = [cond.id];
        } else if (count === minCount) {
          candidates.push(cond.id);
        }
      }

      const selectedConditionId =
        candidates[Math.floor(Math.random() * candidates.length)];

      // 建立受試者
      participant = await prisma.participant.create({
        data: {
          code: trimmedCode,
          conditionId: selectedConditionId,
        },
        include: { condition: true },
      });
    }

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
    console.error("登入 API 錯誤:", error);
    return NextResponse.json(
      { error: "伺服器內部錯誤" },
      { status: 500 }
    );
  }
}
