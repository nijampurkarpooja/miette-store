import { describe, expect, it } from "vitest";
import { validateHosts } from "./host-schema.ts";
import { hosts } from "./hosts.ts";

const anyImage = () => true;

function withSecondRecord(changes: Record<string, unknown>) {
  return hosts.map((host, index) =>
    index === 1 ? { ...host, ...changes } : host,
  );
}

describe("Host content", () => {
  it("names the record and field of a bad value", () => {
    const records = withSecondRecord({
      portrait: { ...hosts[1].portrait, shape: "4:3" },
    });

    expect(() => validateHosts(records, anyImage)).toThrow(
      'Invalid Host "host_tara_menon", field "portrait.shape"',
    );
  });

  it("rejects a repeated id", () => {
    const records = withSecondRecord({ id: hosts[0].id });

    expect(() => validateHosts(records, anyImage)).toThrow(
      'Invalid Host "host_ira_vaidya", field "id"',
    );
  });

  it("rejects a portrait that is not under public/", () => {
    const records = withSecondRecord({
      portrait: { ...hosts[1].portrait, path: "/experiences/nope.svg" },
    });

    expect(() =>
      validateHosts(records, (path) => !path.endsWith("nope.svg")),
    ).toThrow(
      'Invalid Host "host_tara_menon", field "portrait.path": no file at public/experiences/nope.svg',
    );
  });
});
