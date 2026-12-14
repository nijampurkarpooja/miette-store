import { existsSync } from "node:fs";
import { join } from "node:path";
import { validateExperiences } from "./experience-schema.ts";
import { hosts } from "./hosts.ts";

export type { Experience } from "./experience-schema.ts";

function placeholderImages(title: string) {
  return [
    {
      path: "/experiences/placeholder.svg",
      shape: "4:3",
      alt: `Placeholder drawing of paper shapes, standing in for a photo of ${title}`,
      source: "Placeholder drawn for this repo",
      licence: "Original drawing for this repo, no third-party material",
    },
  ];
}

const generated = {
  source: "Generated in Google Flow from this project's own prompts",
  licence:
    "AI-generated for this project, under Google's terms for Flow output",
};

const risoPosterImages = [
  {
    path: "/experiences/riso-poster-night-1.webp",
    shape: "4:3",
    alt: "Four people cutting stencils and rolling ink around a long wooden table in a sunlit studio",
    ...generated,
  },
  {
    path: "/experiences/riso-poster-night-2.webp",
    shape: "3:4",
    alt: "A poster of overlapping circles, arches and a leaf in blue and vermilion ink on cream paper",
    ...generated,
  },
  {
    path: "/experiences/riso-poster-night-3.webp",
    shape: "4:3",
    alt: "Hands rolling blue and red ink with a brayer beside ink pots and cut paper stencils",
    ...generated,
  },
  {
    path: "/experiences/riso-poster-night-4.webp",
    shape: "16:9",
    alt: "Fresh posters laid out to dry on the studio table, with brayers and a cup of chai",
    ...generated,
  },
];

const records = [
  {
    id: "exp_riso_poster",
    slug: "riso-poster-night",
    title: "Riso Poster Night",
    hostId: "host_ira_vaidya",
    summary:
      "Pull your own bright, slightly wonky posters in riso-style ink layers. First-timers very welcome.",
    description:
      "Pick two loud inks, cut some shapes and layer them into a poster that is entirely yours. Colours will overlap, edges will wander, and that is rather the point. Ira shows you how the layers work, then leaves you happily to it.",
    included: [
      "Paper in a few sizes",
      "Two ink colours of your choosing",
      "Stencils and cutting tools",
      "Your finished posters to take home",
    ],
    rotationPosition: 1,
    priceInPaise: 120000,
    images: risoPosterImages,
  },
  {
    id: "exp_pocket_zine",
    slug: "pocket-zine-afternoon",
    title: "Pocket Zine Afternoon",
    hostId: "host_tara_menon",
    summary:
      "Fold, cut and fill a tiny zine about anything at all, from your favourite snack to your neighbour's cat.",
    description:
      "One sheet of paper, a few clever folds and suddenly you are a publisher. Fill your pages with doodles, scraps, lists or very serious opinions about biscuits. Tara helps with the folding; the nonsense is all yours.",
    included: [
      "Folding paper and card",
      "Pens, stamps and collage scraps",
      "Scissors, glue and a long stapler",
      "A few copies of your zine",
    ],
    rotationPosition: 2,
    priceInPaise: 85000,
    images: placeholderImages("Pocket Zine Afternoon"),
  },
  {
    id: "exp_carve_stamp",
    slug: "carve-a-stamp-table",
    title: "Carve-a-Stamp Table",
    hostId: "host_devika_rao",
    summary:
      "Carve a little stamp of your own and print it on everything within reach.",
    description:
      "Draw something small, carve it into a soft block and press it to paper. The first print is always a surprise. Devika shows you how to hold the tools safely and how to love the lines you did not plan.",
    included: [
      "Soft carving block",
      "Carving tools on loan",
      "Ink pads and test paper",
      "Your stamp to keep",
    ],
    rotationPosition: 3,
    priceInPaise: 95000,
    images: placeholderImages("Carve-a-Stamp Table"),
  },
  {
    id: "exp_marbling",
    slug: "paper-marbling-morning",
    title: "Paper Marbling Morning",
    hostId: "host_nikhil_sane",
    summary:
      "Float colour on water, swirl it about and lift off marbled sheets that never repeat.",
    description:
      "Drop paint onto a tray, drag a comb through it and lay your paper on top. No two sheets come out alike, so there is no wrong one. Nikhil keeps the trays tidy while you make a lovely mess.",
    included: [
      "Marbling trays and colours",
      "Combs and droppers",
      "Paper to marble",
      "Aprons",
      "Your dried sheets to collect or carry home",
    ],
    rotationPosition: 4,
    priceInPaise: 140000,
    images: placeholderImages("Paper Marbling Morning"),
  },
  {
    id: "exp_pinch_pot",
    slug: "pinch-pot-evening",
    title: "Pinch Pot Evening",
    hostId: "host_farah_shaikh",
    summary:
      "Shape a small pot with nothing but your thumbs, a lump of clay and a bit of patience.",
    description:
      "No wheel, no fuss. Press, pinch and turn until a small bowl appears in your hands. Wobbly rims are warmly encouraged. Farah helps you smooth, mend and decorate before your pot goes off to dry.",
    included: [
      "Clay",
      "Shaping and texture tools",
      "Aprons",
      "Drying and firing of one pot",
    ],
    rotationPosition: 5,
    priceInPaise: 150000,
    images: placeholderImages("Pinch Pot Evening"),
  },
  {
    id: "exp_paint_mug",
    slug: "paint-a-mug-sunday",
    title: "Paint-a-Mug Sunday",
    hostId: "host_farah_shaikh",
    summary:
      "Paint a plain mug with stripes, spots or a portrait of your breakfast.",
    description:
      "Start with a blank mug and end with your new favourite one. Sketch first or dive straight in; dots, checks and lopsided flowers all look marvellous. Farah shares a few brush tricks for anyone who wants them.",
    included: [
      "One plain mug",
      "Ceramic paints and brushes",
      "Practice tiles",
      "Finishing so your design stays put",
    ],
    rotationPosition: 6,
    priceInPaise: 130000,
    images: placeholderImages("Paint-a-Mug Sunday"),
  },
  {
    id: "exp_notebooks",
    slug: "stitch-bound-notebooks",
    title: "Stitch-Bound Notebooks",
    hostId: "host_tara_menon",
    summary:
      "Stitch together a notebook with a cover you chose and a spine you sewed yourself.",
    description:
      "Fold your pages, punch a few holes and sew the whole thing into a book. Tara walks you through the stitch one loop at a time. Crooked thread is simply character.",
    included: [
      "Inside pages and cover card",
      "Waxed thread and needles",
      "An awl and a bone folder on loan",
      "One finished notebook",
    ],
    rotationPosition: 7,
    priceInPaise: 110000,
    images: placeholderImages("Stitch-Bound Notebooks"),
  },
  {
    id: "exp_collage_chai",
    slug: "collage-and-chai",
    title: "Collage and Chai",
    hostId: "host_devika_rao",
    summary:
      "Snip, stick and sip. An easy table of old paper, glue and hot chai.",
    description:
      "Rummage through magazines, maps and odd little scraps, then arrange them until something makes you smile. Devika keeps the chai coming and offers a nudge if the blank page stares back.",
    included: [
      "A heap of papers and scraps",
      "Scissors and glue",
      "A card base to work on",
      "Chai",
    ],
    rotationPosition: 8,
    priceInPaise: 80000,
    images: placeholderImages("Collage and Chai"),
  },
  {
    id: "exp_mending",
    slug: "visible-mending-circle",
    title: "Visible Mending Circle",
    hostId: "host_nikhil_sane",
    summary:
      "Bring something with a hole or a stain and patch it up with cheerful, visible stitches.",
    description:
      "Bring one item that needs some love. Give it a second life with bright thread and bold patches. Nikhil shows you a few simple stitches, and the table does the rest. Mends that show are mends worth showing off.",
    included: ["Threads and needles", "Patch fabric", "Darning tools on loan"],
    rotationPosition: 9,
    priceInPaise: 90000,
    images: placeholderImages("Visible Mending Circle"),
  },
  {
    id: "exp_crochet",
    slug: "crochet-little-flowers",
    title: "Crochet Little Flowers",
    hostId: "host_farah_shaikh",
    summary:
      "Learn to crochet tiny flowers to pin, gift or scatter about. Never held a hook? Perfect.",
    description:
      "A hook, some soft yarn and a few loops later, you have a flower. Farah takes it slowly, unpicks cheerfully and celebrates every petal, however unusual.",
    included: [
      "Cotton yarn in several colours",
      "A crochet hook to keep",
      "Pin backs for your blooms",
    ],
    rotationPosition: 10,
    priceInPaise: 90000,
    images: placeholderImages("Crochet Little Flowers"),
  },
  {
    id: "exp_block_print",
    slug: "block-print-a-tote",
    title: "Block-Print a Tote",
    hostId: "host_ira_vaidya",
    summary:
      "Print a plain cotton tote with carved blocks and as much colour as you dare.",
    description:
      "Choose your blocks, dab on some ink and press. Make a neat repeat or a joyful jumble. Ira shows you how to get a crisp print, and how to turn a smudge into part of the design.",
    included: [
      "One cotton tote",
      "Carved printing blocks",
      "Fabric inks",
      "Test cloth to practise on",
    ],
    rotationPosition: 11,
    priceInPaise: 125000,
    images: placeholderImages("Block-Print a Tote"),
  },
  {
    id: "exp_gouache",
    slug: "gouache-postcards",
    title: "Gouache Postcards",
    hostId: "host_tara_menon",
    summary: "Paint a handful of small postcards in thick, happy gouache.",
    description:
      "Small paper, big colour. Paint fruit, windows, a view you remember or some very confident blobs. Tara shows how gouache layers and forgives, so you can simply paint over the bits you fancy changing.",
    included: [
      "Gouache paints and brushes",
      "Postcard blanks",
      "A palette and water pots",
      "Your painted postcards",
    ],
    rotationPosition: 12,
    priceInPaise: 100000,
    images: placeholderImages("Gouache Postcards"),
  },
];

export const experiences = validateExperiences(
  records,
  (image) => existsSync(join(process.cwd(), "public", image)),
  new Set(hosts.map(({ id }) => id)),
);
