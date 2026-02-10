// ============================================================
// 種子資料：建立四個實驗條件組 + 題目（Phase 1-3）
// 執行方式：npx tsx prisma/seed.ts
// ============================================================
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

import { Pool } from "pg";

const connectionString = `${process.env.DATABASE_URL}`;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 開始建立種子資料...");

  // ---- 四個實驗條件組 ----
  const conditions = [
    {
      name: "NO_INTERVENTION",
      label: "無介入",
      description: "AI 可用，無任何額外介入要求",
      aiAllowed: true,
      gateType: null,
      delayMs: null,
    },
    {
      name: "PREDICTION_GATE",
      label: "先猜再問",
      description: "使用 AI 前需先填寫預測答案與理由",
      aiAllowed: true,
      gateType: "PREDICTION",
      delayMs: null,
    },
    {
      name: "SELF_EXPLAIN_GATE",
      label: "自我解釋",
      description: "看完 AI 回覆後需用自己的話解釋",
      aiAllowed: true,
      gateType: "SELF_EXPLAIN",
      delayMs: null,
    },

  ];

  // 先刪除 DELAY_FRICTION 條件組與關聯資料（如果存在）
  const delayCondition = await prisma.condition.findUnique({
    where: { name: "DELAY_FRICTION" },
  });

  if (delayCondition) {
    const participants = await prisma.participant.findMany({
      where: { conditionId: delayCondition.id },
      select: { id: true },
    });
    const participantIds = participants.map((p) => p.id);

    if (participantIds.length > 0) {
      await prisma.eventLog.deleteMany({ where: { participantId: { in: participantIds } } });
      await prisma.attempt.deleteMany({ where: { participantId: { in: participantIds } } });
      await prisma.aIMessage.deleteMany({ where: { participantId: { in: participantIds } } });
      await prisma.participant.deleteMany({ where: { id: { in: participantIds } } });
    }

    await prisma.condition.delete({ where: { id: delayCondition.id } });
    console.log("🗑️ 已移除 DELAY_FRICTION 條件組與相關資料");
  }

  for (const cond of conditions) {
    await prisma.condition.upsert({
      where: { name: cond.name },
      update: cond,
      create: cond,
    });
  }
  console.log("✅ 已建立 4 個實驗條件組");

  // ============================================================
  // Phase 1：基礎練習題（5 題）
  // ============================================================
  const phase1Items = [
    {
      title: "簡單迴圈輸出",
      codeContent: `x = 0
for i in range(5):
    x = x + i
print(x)`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "5" },
        { id: "B", text: "10" },
        { id: "C", text: "15" },
        { id: "D", text: "0" },
      ]),
      correctOption: "B",
      conceptTags: ["loop", "accumulator"],
      version: "A",
      difficulty: "easy",
      phase: 1,
      orderIndex: 1,
    },
    {
      title: "條件判斷",
      codeContent: `a = 7
b = 3
if a > 5:
    if b > 5:
        print("both")
    else:
        print("only a")
else:
    print("neither")`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "both" },
        { id: "B", text: "only a" },
        { id: "C", text: "neither" },
        { id: "D", text: "Error" },
      ]),
      correctOption: "B",
      conceptTags: ["condition", "nested-if"],
      version: "A",
      difficulty: "easy",
      phase: 1,
      orderIndex: 2,
    },
    {
      title: "while 迴圈與 break",
      codeContent: `result = []
i = 0
while i < 10:
    if i % 3 == 0 and i > 0:
        result.append(i)
    if len(result) == 3:
        break
    i += 1
print(result)`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "[3, 6, 9]" },
        { id: "B", text: "[0, 3, 6]" },
        { id: "C", text: "[3, 6]" },
        { id: "D", text: "[0, 3, 6, 9]" },
      ]),
      correctOption: "A",
      conceptTags: ["loop", "break", "modulo", "array"],
      version: "A",
      difficulty: "medium",
      phase: 1,
      orderIndex: 3,
    },
    {
      title: "字串索引",
      codeContent: `s = "PYTHON"
result = ""
for i in range(len(s)):
    if i % 2 == 0:
        result += s[i]
print(result)`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "PTO" },
        { id: "B", text: "YHN" },
        { id: "C", text: "PTH" },
        { id: "D", text: "PHO" },
      ]),
      correctOption: "D",
      conceptTags: ["string", "index", "loop"],
      version: "A",
      difficulty: "easy",
      phase: 1,
      orderIndex: 4,
    },
    {
      title: "函式回傳",
      codeContent: `def mystery(n):
    if n <= 1:
        return n
    return mystery(n-1) + mystery(n-2)

print(mystery(6))`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "5" },
        { id: "B", text: "8" },
        { id: "C", text: "13" },
        { id: "D", text: "6" },
      ]),
      correctOption: "B",
      conceptTags: ["recursion", "fibonacci", "function"],
      version: "A",
      difficulty: "medium",
      phase: 1,
      orderIndex: 5,
    },
  ];

  // ============================================================
  // Phase 2：進階題目（5 題）— AI 可用的練習階段
  // ============================================================
  const phase2Items = [
    {
      title: "二維陣列操作",
      codeContent: `matrix = [[1,2,3],[4,5,6],[7,8,9]]
total = 0
for i in range(3):
    total += matrix[i][i]
print(total)`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "12" },
        { id: "B", text: "15" },
        { id: "C", text: "45" },
        { id: "D", text: "6" },
      ]),
      correctOption: "B",
      conceptTags: ["2d-array", "diagonal", "loop"],
      version: "A",
      difficulty: "medium",
      phase: 2,
      orderIndex: 1,
    },
    {
      title: "字典操作",
      codeContent: `d = {}
words = ["apple", "banana", "apple", "cherry", "banana", "apple"]
for w in words:
    d[w] = d.get(w, 0) + 1
print(d["apple"], d["banana"])`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "3 2" },
        { id: "B", text: "2 2" },
        { id: "C", text: "3 3" },
        { id: "D", text: "1 1" },
      ]),
      correctOption: "A",
      conceptTags: ["dictionary", "counting", "loop"],
      version: "A",
      difficulty: "medium",
      phase: 2,
      orderIndex: 2,
    },
    {
      title: "列表推導式",
      codeContent: `nums = [1, 2, 3, 4, 5, 6, 7, 8]
result = [x**2 for x in nums if x % 2 != 0]
print(sum(result))`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "84" },
        { id: "B", text: "120" },
        { id: "C", text: "36" },
        { id: "D", text: "100" },
      ]),
      correctOption: "A",
      conceptTags: ["list-comprehension", "filter", "sum"],
      version: "A",
      difficulty: "medium",
      phase: 2,
      orderIndex: 3,
    },
    {
      title: "巢狀迴圈",
      codeContent: `count = 0
for i in range(4):
    for j in range(i, 4):
        count += 1
print(count)`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "16" },
        { id: "B", text: "10" },
        { id: "C", text: "6" },
        { id: "D", text: "12" },
      ]),
      correctOption: "B",
      conceptTags: ["nested-loop", "counting"],
      version: "A",
      difficulty: "hard",
      phase: 2,
      orderIndex: 4,
    },
    {
      title: "類別與物件",
      codeContent: `class Counter:
    def __init__(self):
        self.count = 0
    def inc(self):
        self.count += 1
        return self

c = Counter()
c.inc().inc().inc()
print(c.count)`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "1" },
        { id: "B", text: "2" },
        { id: "C", text: "3" },
        { id: "D", text: "Error" },
      ]),
      correctOption: "C",
      conceptTags: ["class", "method-chaining", "oop"],
      version: "A",
      difficulty: "hard",
      phase: 2,
      orderIndex: 5,
    },
  ];

  // ============================================================
  // Phase 3：遷移測試題（5 題）— 無 AI 可用
  // ============================================================
  const phase3Items = [
    {
      title: "遞迴累加",
      codeContent: `def f(n):
    if n == 0:
        return 0
    return n + f(n - 1)

print(f(5))`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "10" },
        { id: "B", text: "15" },
        { id: "C", text: "5" },
        { id: "D", text: "120" },
      ]),
      correctOption: "B",
      conceptTags: ["recursion", "sum"],
      version: "A",
      difficulty: "medium",
      phase: 3,
      orderIndex: 1,
    },
    {
      title: "陣列交換",
      codeContent: `arr = [1, 2, 3, 4, 5]
for i in range(len(arr) // 2):
    arr[i], arr[-(i+1)] = arr[-(i+1)], arr[i]
print(arr)`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "[5, 4, 3, 2, 1]" },
        { id: "B", text: "[1, 2, 3, 4, 5]" },
        { id: "C", text: "[5, 2, 3, 4, 1]" },
        { id: "D", text: "[1, 4, 3, 2, 5]" },
      ]),
      correctOption: "A",
      conceptTags: ["array", "swap", "reverse"],
      version: "A",
      difficulty: "medium",
      phase: 3,
      orderIndex: 2,
    },
    {
      title: "字串處理",
      codeContent: `def transform(s):
    result = ""
    for i, c in enumerate(s):
        if i % 2 == 0:
            result += c.upper()
        else:
            result += c.lower()
    return result

print(transform("hello world"))`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "HeLlO wOrLd" },
        { id: "B", text: "hElLo WoRlD" },
        { id: "C", text: "HELLO WORLD" },
        { id: "D", text: "HeLlO WoRlD" },
      ]),
      correctOption: "D",
      conceptTags: ["string", "enumerate", "case"],
      version: "A",
      difficulty: "medium",
      phase: 3,
      orderIndex: 3,
    },
    {
      title: "堆疊模擬",
      codeContent: `stack = []
ops = "((())())"
for c in ops:
    if c == "(":
        stack.append(c)
    else:
        stack.pop()
print(len(stack))`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "0" },
        { id: "B", text: "1" },
        { id: "C", text: "2" },
        { id: "D", text: "4" },
      ]),
      correctOption: "A",
      conceptTags: ["stack", "parentheses", "loop"],
      version: "A",
      difficulty: "hard",
      phase: 3,
      orderIndex: 4,
    },
    {
      title: "生成器與篩選",
      codeContent: `def sieve(n):
    primes = []
    for num in range(2, n+1):
        is_prime = True
        for p in primes:
            if num % p == 0:
                is_prime = False
                break
        if is_prime:
            primes.append(num)
    return primes

print(len(sieve(20)))`,
      language: "python",
      question: "這段程式碼的輸出是什麼？",
      options: JSON.stringify([
        { id: "A", text: "6" },
        { id: "B", text: "8" },
        { id: "C", text: "9" },
        { id: "D", text: "7" },
      ]),
      correctOption: "B",
      conceptTags: ["sieve", "prime", "nested-loop"],
      version: "A",
      difficulty: "hard",
      phase: 3,
      orderIndex: 5,
    },
  ];

  const allItems = [...phase1Items, ...phase2Items, ...phase3Items];

  for (const item of allItems) {
    const existing = await prisma.item.findFirst({
      where: {
        title: item.title,
        version: item.version,
        phase: item.phase,
      },
    });

    if (!existing) {
      await prisma.item.create({ data: item });
    }
  }
  console.log(`✅ 已建立 ${allItems.length} 題（Phase 1: 5, Phase 2: 5, Phase 3: 5）`);

  console.log("🎉 種子資料建立完成！");
}

main()
  .catch((e) => {
    console.error("❌ 種子資料建立失敗:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
