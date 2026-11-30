import { NextResponse, type NextRequest } from "next/server";
import crypto from "crypto";
import { markPaymentSuccess } from "@/modules/payments/service";
import { prisma, isMockMode } from "@/lib/prisma";

function verifyWebhookHmac(rawBody: string, signature: string, secret: string): boolean {
  const expectedDigest = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const expectedBuffer = Buffer.from(expectedDigest, "utf8");
  const signatureBuffer = Buffer.from(signature, "utf8");

  if (expectedBuffer.length !== signatureBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const isPlaceholderSecret =
      !webhookSecret || webhookSecret === "YourWebhookSecretSigningKeyHere";

    // Strictly verify webhook HMAC signature whenever configured outside mock mode
    if (!isMockMode && !isPlaceholderSecret) {
      if (!signature || !verifyWebhookHmac(rawBody, signature, webhookSecret)) {
        return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
      }
    }

    let event: {
      event?: string;
      payload?: { payment?: { entity?: { order_id?: string; id?: string } } };
    };
    try {
      event = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Malformed JSON payload" }, { status: 400 });
    }

    if (event.event === "payment.captured" || event.event === "order.paid") {
      const paymentEntity = event.payload?.payment?.entity;
      const orderId = paymentEntity?.order_id;
      const paymentId = paymentEntity?.id;

      if (!orderId || !paymentId) {
        return NextResponse.json({ error: "Incomplete payment entity" }, { status: 400 });
      }

      if (!isMockMode) {
        const paymentRecord = await prisma.payment.findFirst({
          where: { razorpayOrderId: orderId },
        });

        if (paymentRecord) {
          await markPaymentSuccess({
            bookingId: paymentRecord.bookingId,
            paymentId,
            orderId,
            signature: signature || undefined,
          });
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Razorpay webhook processing error:", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
