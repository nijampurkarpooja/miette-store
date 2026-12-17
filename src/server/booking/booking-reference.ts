import { randomInt } from "node:crypto";

const UNAMBIGUOUS_CHARACTERS = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
const LENGTH = 5;

export function createBookingReference(): string {
  const characters = Array.from(
    { length: LENGTH },
    () => UNAMBIGUOUS_CHARACTERS[randomInt(UNAMBIGUOUS_CHARACTERS.length)],
  );
  return `MIE-${characters.join("")}`;
}
