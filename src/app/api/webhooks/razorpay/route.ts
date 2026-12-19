import { z } from "zod";
import { confirmOrder } from "../../../../server/booking/confirm-order.ts";
import { getDb } from "../../../../server/db/index.ts";
import { errorCode } from "../../../../server/error-code.ts";
import { paymentGateway } from "../../../../server/payments/payment-gateway.ts";
import { isSignedWith } from "../../../../server/payments/signature.ts";

const eventSchema = z.object({ event: z.string() });
const orderPaidSchema = z.object({
  payload: z.object({
    order: z.object({
      entity: z.object({ id: z.string(), amount_paid: z.number().int() }),
    }),
  }),
});

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.error("RAZORPAY_WEBHOOK_SECRET is not set");
    return new Response(null, { status: 500 });
  }
  const text = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!isSignedWith(secret, text, signature)) {
    return new Response(null, { status: 401 });
  }
  const body = parseJson(text);
  const event = eventSchema.safeParse(body);
  if (!event.success) return new Response(null, { status: 400 });
  if (event.data.event !== "order.paid") return new Response(null);
  const paid = orderPaidSchema.safeParse(body);
  if (!paid.success) {
    console.error("A Razorpay order.paid event had an unexpected shape");
    return new Response(null, { status: 400 });
  }
  const { id, amount_paid } = paid.data.payload.order.entity;
  try {
    const outcome = await confirmOrder(
      getDb(),
      paymentGateway(),
      { orderId: id, amountPaidInPaise: amount_paid },
      () => new Date(),
    );
    if (outcome === "refund-due") return new Response(null, { status: 500 });
    if (outcome !== "booked" && outcome !== "refunded") {
      console.error("A paid order got no Booking:", outcome, id);
    }
    return new Response(null);
  } catch (error) {
    console.error("Razorpay webhook failed:", errorCode(error));
    return new Response(null, { status: 500 });
  }
}
