import { existsSync } from "node:fs";
import { join } from "node:path";
import { type Host, validateHosts } from "./host-schema.ts";

export type { Host } from "./host-schema.ts";

function portrait(name: string, alt: string) {
  return {
    path: `/experiences/host-${name}.webp`,
    shape: "1:1",
    alt,
    source: "Generated in Google Flow from this project's own prompts",
    licence:
      "AI-generated for this project, under Google's terms for Flow output",
  };
}

const records = [
  {
    id: "host_ira_vaidya",
    name: "Ira Vaidya",
    bio: "Ira likes colour that lands a little off the line, whether it is on a poster or a tote bag. Expect inky fingers, loud pairings and a cheerful case for keeping your first smudge.",
    portrait: portrait(
      "ira",
      "Ira Vaidya in a paint-flecked apron, standing by the studio tables",
    ),
  },
  {
    id: "host_tara_menon",
    name: "Tara Menon",
    bio: "Tara is happiest among small paper things: folded zines, hand-sewn notebooks and postcards thick with gouache. She saves every offcut and will gladly find a use for yours.",
    portrait: portrait(
      "tara",
      "Tara Menon in glasses and a mustard cardigan, holding a notebook",
    ),
  },
  {
    id: "host_devika_rao",
    name: "Devika Rao",
    bio: "Devika carves tiny stamps and keeps a drawer of old maps and odd scraps that deserve a second look. Her table moves at an easy pace, with plenty of room to chat, snip and print.",
    portrait: portrait(
      "devika",
      "Devika Rao holding a small cup beside the studio shelves",
    ),
  },
  {
    id: "host_nikhil_sane",
    name: "Nikhil Sane",
    bio: "Nikhil enjoys things that never come out the same way twice, from swirls of marbled colour to a bright patch on a worn sleeve. He is calm about splashes and knots, and would much rather you had a go than got it perfect.",
    portrait: portrait(
      "nikhil",
      "Nikhil Sane in a blue work jacket, smiling in the studio",
    ),
  },
  {
    id: "host_farah_shaikh",
    name: "Farah Shaikh",
    bio: "Farah likes making things that sit happily in your hands: small clay pots, painted mugs and crocheted flowers. Wobbly rims and uneven petals get a very warm welcome at her table.",
    portrait: portrait(
      "farah",
      "Farah Shaikh in an apron beside shelves of pottery",
    ),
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
