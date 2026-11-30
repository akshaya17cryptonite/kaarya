import { NextResponse } from "next/server";
import { z } from "zod";
import { requestPasswordReset } from "@/modules/auth/service";

export const dynamic = "force-dynamic";

const ForgotPasswordSchema = z.object({
  identifier: z.string().trim().min(3, "Registered email or phone is required.").max(120),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = ForgotPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || "Invalid identifier.",
        },
        { status: 400 }
      );
    }

    const result = await requestPasswordReset(parsed.data.identifier);
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, message: "Server error handling password reset request." },
      { status: 500 }
    );
  }
}
