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
    ["a blank storyNote", "storyNote", { storyNote: "  " }],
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

  it.each(["titleAccent", "storyAccent"])(
    "rejects a %s that is not in its heading",
    (field) => {
      const records = withSecondRecord({ [field]: "zeppelin" });

      expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
        `Invalid Experience "exp_pocket_zine", field "${field}"`,
      );
    },
  );

  it("rejects a titleAccent that appears twice in the title", () => {
    const records = withSecondRecord({ titleAccent: "o" });

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      'Invalid Experience "exp_pocket_zine", field "titleAccent"',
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

  const [hero, print, story, secondStory] = experiences[1].images;

  it.each([
    ["3 images", "images", [hero, print, story]],
    ["2 heroes", "images", [hero, print, story, hero]],
    ["a hero with a caption", "images.0", [{ ...hero, caption: "Hi" }]],
    ["a hero that is not 4:3", "images.0.shape", [{ ...hero, shape: "3:4" }]],
    ["a print that is not 3:4", "images.0.shape", [{ ...print, shape: "4:3" }]],
    [
      "a print without a caption",
      "images.0.caption",
      [{ ...print, caption: undefined }],
    ],
    ["a blank story caption", "images.0.caption", [{ ...story, caption: " " }]],
    ["an unknown role", "images.0.role", [{ ...hero, role: "banner" }]],
  ])("rejects %s", (_, field, images) => {
    const records = withSecondRecord({ images });

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      `Invalid Experience "exp_pocket_zine", field "${field}"`,
    );
  });

  it("checks the fields of every image", () => {
    const records = withSecondRecord({
      images: [hero, { ...print, licence: " " }, story, secondStory],
    });

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      'field "images.1.licence"',
    );
  });

  it("rejects the same image twice in one Experience", () => {
    const records = withSecondRecord({
      images: [hero, { ...print, path: hero.path }, story, secondStory],
    });

    expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
      'Invalid Experience "exp_pocket_zine", field "images.1.path"',
    );
  });

  it.each(["//example.com/a.jpg", "/experiences/../../package.json"])(
    "rejects the image path %s",
    (path) => {
      const records = withSecondRecord({
        images: [{ ...hero, path }, print, story, secondStory],
      });

      expect(() => validateExperiences(records, anyImage, hostIds)).toThrow(
        'field "images.0.path"',
      );
    },
  );

  it("rejects any image that is not under public/", () => {
    const records = withSecondRecord({
      images: [
        hero,
        { ...print, path: "/experiences/nope.jpg" },
        story,
        secondStory,
      ],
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
