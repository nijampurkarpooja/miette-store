import { describe, expect, it } from "vitest";
import { validateExperiences } from "./experience-schema.ts";
import { experiences } from "./experiences.ts";
import { hosts } from "./hosts.ts";

const anyImage = () => true;
const hostIds = new Set(hosts.map(({ id }) => id));

function withSecondRecord(changes: Record<string, unknown>) {
  return experiences.map((experience, index) =>
    index === 1 ? { ...experience, ...changes } : experience,
  );
}

describe("Experience content", () => {
  it("passes validation with 12 Experiences in Rotation order", () => {
    expect(experiences.map((e) => e.rotationPosition)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
  });

  it("names the record and field of a bad value", () => {
    const records = withSecondRecord({ priceInPaise: 850.5 });

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      'Invalid Experience "exp_pocket_zine", field "priceInPaise"',
    );
  });

  const step = { label: "Fold", title: "Make a start", text: "Fold it." };

  it.each([
    ["a missing storyHeading", "storyHeading", { storyHeading: undefined }],
    ["2 steps", "steps", { steps: [step, step] }],
    ["4 steps", "steps", { steps: [step, step, step, step] }],
    [
      "an empty step title",
      "steps.1.title",
      { steps: [step, { ...step, title: " " }, step] },
    ],
  ])("rejects %s", (_, field, changes) => {
    const records = withSecondRecord(changes);

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      `Invalid Experience "exp_pocket_zine", field "${field}"`,
    );
  });

  it.each([0, -100])("rejects a price of %i paise", (priceInPaise) => {
    const records = withSecondRecord({ priceInPaise });

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      'field "priceInPaise"',
    );
  });

  it("rejects a hostId that matches no Host", () => {
    const records = withSecondRecord({ hostId: "host_nobody" });

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      'Invalid Experience "exp_pocket_zine", field "hostId": no Host with id "host_nobody"',
    );
  });

  it("names a record without an id by its position", () => {
    const records = withSecondRecord({ id: "" });

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      'Invalid Experience "at index 1", field "id"',
    );
  });

  it.each([
    ["id", { id: "exp_riso_poster" }, "exp_riso_poster"],
    ["slug", { slug: "riso-poster-night" }, "exp_pocket_zine"],
    ["rotationPosition", { rotationPosition: 1 }, "exp_pocket_zine"],
    ["rotationPosition", { rotationPosition: 13 }, "exp_pocket_zine"],
  ])("rejects a repeated or out-of-range %s", (field, changes, id) => {
    const records = withSecondRecord(changes);

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      `Invalid Experience "${id}", field "${field}"`,
    );
  });

  it("rejects a missing Rotation position", () => {
    expect(() =>
      validateExperiences(experiences.slice(1), anyImage, hostIds),
    ).toThrow('field "rotationPosition"');
  });

  it("rejects an Experience with no images", () => {
    const records = withSecondRecord({ images: [] });

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      'Invalid Experience "exp_pocket_zine", field "images"',
    );
  });

  it("checks the fields of every image", () => {
    const [image] = experiences[1].images;
    const records = withSecondRecord({
      images: [image, { ...image, licence: " " }],
    });

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      'field "images.1.licence"',
    );
  });

  it("rejects the same image twice in one Experience", () => {
    const [image] = experiences[1].images;
    const records = withSecondRecord({ images: [image, image] });

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      'Invalid Experience "exp_pocket_zine", field "images.1.path"',
    );
  });

  it.each(["//example.com/a.jpg", "/experiences/../../package.json"])(
    "rejects the image path %s",
    (path) => {
      const [image] = experiences[1].images;
      const records = withSecondRecord({ images: [{ ...image, path }] });

      expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
        'field "images.0.path"',
      );
    },
  );

  it("rejects any image that is not under public/", () => {
    const [image] = experiences[1].images;
    const records = withSecondRecord({
      images: [image, { ...image, path: "/experiences/nope.jpg" }],
    });

    expect(() =>
      validateExperiences(
        records,
        (path) => !path.endsWith("nope.jpg"),
        hostIds,
      ),
    ).toThrow(
      'Invalid Experience "exp_pocket_zine", field "images.1.path": no file at public/experiences/nope.jpg',
    );
  });
});
