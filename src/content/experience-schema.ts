import { z } from "zod";

export const EXPERIENCE_COUNT = 12;

const text = z.string().trim().min(1);

const imageSchema = z.strictObject({
  path: z.string().regex(/^\/experiences\/[a-z0-9-]+\.(svg|jpg|png|webp)$/),
  alt: text,
  shape: z.enum(["4:3", "3:4", "16:9"]),
  source: text,
  licence: text,
});

const experienceSchema = z.strictObject({
  id: text,
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: text,
  host: text,
  summary: text,
  description: text,
  included: z.array(text).min(1),
  rotationPosition: z.int().min(1).max(EXPERIENCE_COUNT),
  priceInPaise: z.int().positive(),
  images: z.array(imageSchema).min(1),
});

export type Experience = z.infer<typeof experienceSchema>;

function fail(id: string, field: string, problem: string): never {
  throw new Error(`Invalid Experience "${id}", field "${field}": ${problem}`);
}

export function validateExperiences(
  records: readonly unknown[],
  imageExists: (image: string) => boolean,
): Experience[] {
  const experiences = records.map((record, index) => {
    const result = experienceSchema.safeParse(record);
    if (result.success) return result.data;
    const { id } = Object(record);
    const [issue] = result.error.issues;
    return fail(
      typeof id === "string" && id ? id : `at index ${index}`,
      issue.path.join(".") || "record",
      issue.message,
    );
  });

  const ids = new Set<string>();
  const slugs = new Set<string>();
  const positions = new Set<number>();
  for (const { id, slug, rotationPosition, images } of experiences) {
    if (ids.has(id)) fail(id, "id", "used by another record");
    if (slugs.has(slug)) fail(id, "slug", `"${slug}" is already used`);
    if (positions.has(rotationPosition)) {
      fail(id, "rotationPosition", `${rotationPosition} is already used`);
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
