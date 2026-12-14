import { z } from "zod";
import {
  failFor,
  imageSchema,
  parseRecords,
  text,
} from "./experience-schema.ts";

const hostSchema = z.strictObject({
  id: text,
  name: text,
  bio: text,
  portrait: z.strictObject({ ...imageSchema.shape, shape: z.literal("1:1") }),
});

const fail = failFor("Host");

export type Host = z.infer<typeof hostSchema>;

export function validateHosts(
  records: readonly unknown[],
  imageExists: (image: string) => boolean,
): Host[] {
  const hosts = parseRecords("Host", hostSchema, records);

  const ids = new Set<string>();
  for (const { id, portrait } of hosts) {
    if (ids.has(id)) fail(id, "id", "used by another record");
    if (!imageExists(portrait.path)) {
      fail(id, "portrait.path", `no file at public${portrait.path}`);
    }
    ids.add(id);
  }

  return hosts;
}
