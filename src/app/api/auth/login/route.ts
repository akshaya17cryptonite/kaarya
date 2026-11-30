import { NextResponse } from "next/server";
import { z } from "zod";
import { loginWithPassword } from "@/modules/auth/service";

export const dynamic = "force-dynamic";

const LoginRequestSchema = z.object({
  identifier: z.string().trim().min(3, "Email or phone number is required.").max(120),
  password: z.string().min(1, "Password is required.").max(200),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = LoginRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid login request." },
        { status: 400 }
      );
    }

    const result = await loginWithPassword({
      identifier: parsed.data.identifier,
      password: parsed.data.password,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 401 });
    }

    return NextResponse.json({ success: true, user: result.user }, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request payload or server error." },
      { status: 500 }
    );
  }
}
