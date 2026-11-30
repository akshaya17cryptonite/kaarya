import { NextResponse } from "next/server";
import { z } from "zod";
import { registerWithPassword } from "@/modules/auth/service";

export const dynamic = "force-dynamic";

const RegisterRequestSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters long.").max(80),
  phone: z.string().trim().min(10, "Valid Indian mobile number is required.").max(18),
  email: z.string().trim().email("Please enter a valid email address.").optional().or(z.literal("")),
  password: z.string().min(8, "Password must be at least 8 characters long.").max(200),
  role: z.enum(["CUSTOMER", "PROVIDER"]).optional().default("CUSTOMER"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = RegisterRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid registration details.",
        },
        { status: 400 }
      );
    }

    const result = await registerWithPassword({
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email || undefined,
      password: parsed.data.password,
      role: parsed.data.role,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, user: result.user }, { status: 201 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request payload or server error." },
      { status: 500 }
    );
  }
}
