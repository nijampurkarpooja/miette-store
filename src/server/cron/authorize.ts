import { createHash, timingSafeEqual } from "node:crypto";

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

export function isAuthorizedCron(
  authorizationHeader: string | null,
  secret: string | undefined,
): boolean {
  if (!secret || authorizationHeader === null) return false;
  return timingSafeEqual(
    digest(authorizationHeader),
    digest(`Bearer ${secret}`),
  );
}
