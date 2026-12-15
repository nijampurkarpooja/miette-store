import { z } from "zod";
import { craftIds } from "./crafts.ts";

export const EXPERIENCE_COUNT = 12;

export const text = z.string().trim().min(1);

export const imageSchema = z.strictObject({
  path: z.string().regex(/^\/experiences\/[a-z0-9-]+\.(svg|jpg|png|webp)$/),
  alt: text,
  shape: z.enum(["4:3", "3:4", "16:9"]),
  source: text,
  licence: text,
});

const experienceImageSchema = z.discriminatedUnion("role", [
  z.strictObject({
    ...imageSchema.shape,
    role: z.literal("hero"),
    shape: z.literal("4:3"),
  }),
  z.strictObject({
    ...imageSchema.shape,
    role: z.literal("print"),
    shape: z.literal("3:4"),
    caption: text,
  }),
  z.strictObject({
    ...imageSchema.shape,
    role: z.literal("story"),
    caption: text,
  }),
]);

const experienceSchema = z.strictObject({
  id: text,
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: text,
  craft: z.enum(craftIds),
  titleAccent: text,
  hostId: text,
  summary: text,
  description: text,
  storyNote: text,
  storyHeading: text,
  storyAccent: text,
  steps: z.array(z.strictObject({ label: text, title: text, text })).length(3),
  included: z.array(text).min(1),
  rotationPosition: z.int().min(1).max(EXPERIENCE_COUNT),
  priceInPaise: z.int().positive(),
  images: z.array(experienceImageSchema),
});

export type Experience = z.infer<typeof experienceSchema>;

export function failFor(kind: string) {
  return (id: string, field: string, problem: string): never => {
    throw new Error(`Invalid ${kind} "${id}", field "${field}": ${problem}`);
  };
}

const fail = failFor("Experience");

export function parseRecords<T>(
  kind: string,
  schema: z.ZodType<T>,
  records: readonly unknown[],
): T[] {
  return records.map((record, index) => {
    const result = schema.safeParse(record);
    if (result.success) return result.data;
    const { id } = Object(record);
    const [issue] = result.error.issues;
    return failFor(kind)(
      typeof id === "string" && id ? id : `at index ${index}`,
      issue.path.join(".") || "record",
      issue.message,
    );
  });
}

export function validateExperiences(
  records: readonly unknown[],
  imageExists: (image: string) => boolean,
  hostIds: ReadonlySet<string>,
): Experience[] {
  const experiences = parseRecords("Experience", experienceSchema, records);

  const ids = new Set<string>();
  const slugs = new Set<string>();
  const positions = new Set<number>();
  for (const experience of experiences) {
    const { id, slug, hostId, rotationPosition, images } = experience;
    if (experience.title.split(experience.titleAccent).length !== 2) {
      fail(id, "titleAccent", "must appear exactly once in the title");
    }
    if (experience.storyHeading.split(experience.storyAccent).length !== 2) {
      fail(id, "storyAccent", "must appear exactly once in the storyHeading");
    }
    if (ids.has(id)) fail(id, "id", "used by another record");
    if (slugs.has(slug)) fail(id, "slug", `"${slug}" is already used`);
    if (positions.has(rotationPosition)) {
      fail(id, "rotationPosition", `${rotationPosition} is already used`);
    }
    if (!hostIds.has(hostId)) {
      fail(id, "hostId", `no Host with id "${hostId}"`);
    }
    const roles = images.map(({ role }) => role).sort();
    if (roles.join() !== "hero,print,story,story") {
      fail(id, "images", "expected one hero, one print and two story images");
    }
    const paths = new Set<string>();
    for (const [index, { path }] of images.entries()) {
      if (paths.has(path)) {
        fail(id, `images.${index}.path`, `"${path}" is already used`);
      }
      paths.add(path);
      if (!imageExists(path)) {
        fail(id, `images.${index}.path`, `no file at public${path}`);
      }
    }
    ids.add(id);
    slugs.add(slug);
    positions.add(rotationPosition);
  }

  if (experiences.length !== EXPERIENCE_COUNT) {
    throw new Error(
      `Invalid Experiences, field "rotationPosition": expected positions 1 to ${EXPERIENCE_COUNT} once each, got ${experiences.length} records`,
    );
  }

  return experiences;
}
