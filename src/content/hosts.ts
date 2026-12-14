import { existsSync } from "node:fs";
import { join } from "node:path";
import { type Host, validateHosts } from "./host-schema.ts";

export type { Host } from "./host-schema.ts";

function placeholderPortrait(name: string) {
  return {
    path: "/experiences/host-placeholder.svg",
    shape: "1:1",
    alt: `Placeholder drawing of paper shapes, standing in for a photo of ${name}`,
    source: "Placeholder drawn for this repo",
    licence: "Original drawing for this repo, no third-party material",
  };
}

const records = [
  {
    id: "host_ira_vaidya",
    name: "Ira Vaidya",
    bio: "Ira likes colour that lands a little off the line, whether it is on a poster or a tote bag. Expect inky fingers, loud pairings and a cheerful case for keeping your first smudge.",
    portrait: placeholderPortrait("Ira Vaidya"),
  },
  {
    id: "host_tara_menon",
    name: "Tara Menon",
    bio: "Tara is happiest among small paper things: folded zines, hand-sewn notebooks and postcards thick with gouache. She saves every offcut and will gladly find a use for yours.",
    portrait: placeholderPortrait("Tara Menon"),
  },
  {
    id: "host_devika_rao",
    name: "Devika Rao",
    bio: "Devika carves tiny stamps and keeps a drawer of old maps and odd scraps that deserve a second look. Her table moves at an easy pace, with plenty of room to chat, snip and print.",
    portrait: placeholderPortrait("Devika Rao"),
  },
  {
    id: "host_nikhil_sane",
    name: "Nikhil Sane",
    bio: "Nikhil enjoys things that never come out the same way twice, from swirls of marbled colour to a bright patch on a worn sleeve. He is calm about splashes and knots, and would much rather you had a go than got it perfect.",
    portrait: placeholderPortrait("Nikhil Sane"),
  },
  {
    id: "host_farah_shaikh",
    name: "Farah Shaikh",
    bio: "Farah likes making things that sit happily in your hands: small clay pots, painted mugs and crocheted flowers. Wobbly rims and uneven petals get a very warm welcome at her table.",
    portrait: placeholderPortrait("Farah Shaikh"),
  },
];

export const hosts = validateHosts(records, (image) =>
  existsSync(join(process.cwd(), "public", image)),
);

export function hostById(id: string): Host {
  const host = hosts.find((candidate) => candidate.id === id);
  if (!host) throw new Error(`No Host with id "${id}"`);
  return host;
}
