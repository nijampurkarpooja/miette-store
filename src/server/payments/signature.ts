import { createHmac, timingSafeEqual } from "node:crypto";

export function isSignedWith(
  secret: string,
  payload: string,
  signature: string,
): boolean {
  const expected = Buffer.from(
    createHmac("sha256", secret).update(payload).digest("hex"),
  );
  const received = Buffer.from(signature);
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}
