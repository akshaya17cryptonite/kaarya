import { NextResponse } from "next/server";
import { z } from "zod";
import { resetPasswordWithToken } from "@/modules/auth/service";

export const dynamic = "force-dynamic";

const ResetPasswordSchema = z.object({
  token: z.string().trim().min(6, "Valid reset token is required.").max(256),
  newPassword: z.string().min(8, "Password must be at least 8 characters long.").max(200),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = ResetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid reset request.",
        },
        { status: 400 }
      );
    }

    const result = await resetPasswordWithToken(
      parsed.data.token,
      parsed.data.newPassword
    );
    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json(
      { success: true, message: "Password reset successfully." },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error resetting password." },
      { status: 500 }
    );
  }
}
