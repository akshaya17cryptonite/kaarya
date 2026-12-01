import { NextResponse } from "next/server";
import { prisma, isMockMode } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();

  if (isMockMode) {
    return NextResponse.json(
      {
        status: "ok",
        service: "loc_connect",
        mode: "mock",
        database: "mock-bypass",
        timestamp,
      },
      { status: 200 }
    );
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: "ok",
        service: "loc_connect",
        mode: "production",
        database: "connected",
        timestamp,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("Health check DB ping failed:", (err as Error).message);
    return NextResponse.json(
      {
        status: "degraded",
        service: "loc_connect",
        mode: "production",
        database: "unavailable",
        timestamp,
      },
      { status: 503 }
    );
  }
}
