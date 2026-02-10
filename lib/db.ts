// ============================================================
// Prisma Client 單例（Prisma 7 + pg driver adapter）
// ============================================================
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const prismaClientSingleton = () => {
  // 確保使用最新的環境變數（雖然 Next.js 會自動載入，但保險起見）
  const connectionString = `${process.env.DATABASE_URL}`;
  
  // 增加連線池設定，避免 too many clients
  const pool = new Pool({ 
    connectionString,
    max: 10, // 限制最大連線數
    idleTimeoutMillis: 30000
  });
  
  const adapter = new PrismaPg(pool);
  
  return new PrismaClient({ adapter });
};

declare const globalThis: {
  prismaGlobal: ReturnType<typeof prismaClientSingleton>;
} & typeof global;

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== "production") globalThis.prismaGlobal = prisma;
