import { existsSync } from "node:fs";
import { join } from "node:path";
import { validateExperiences } from "./experience-schema.ts";
import { hosts } from "./hosts.ts";

export type { Experience } from "./experience-schema.ts";

const generated = {
  source: "Generated in Google Flow from this project's own prompts",
  licence:
    "AI-generated for this project, under Google's terms for Flow output",
};

const shapes = ["4:3", "3:4", "4:3", "16:9"];
const roles = ["hero", "print", "story", "story"];

function photos(
  slug: string,
  alts: [string, string, string, string],
  captions: [string, string, string],
) {
  return alts.map((alt, index) => ({
    path: `/experiences/${slug}-${index + 1}.webp`,
    role: roles[index],
    shape: shapes[index],
    alt,
    ...(index > 0 && { caption: captions[index - 1] }),
    ...generated,
  }));
}

const records = [
  {
    id: "exp_riso_poster",
    slug: "riso-poster-night",
    craft: "printmaking",
    title: "Riso Poster Night",
    titleAccent: "Poster",
    hostId: "host_ira_vaidya",
    summary:
      "Pull your own bright, slightly wonky posters in riso-style ink layers. First-timers very welcome.",
    description:
      "Pick two loud inks, cut some shapes and layer them into a poster that is entirely yours. Colours will overlap, edges will wander, and that is rather the point. Ira shows you how the layers work, then leaves you happily to it.",
    storyNote:
      "Nobody needs to draw well here. Most of the magic happens where two colours cross, so the best posters tend to come from simple shapes and a little nerve.",
    storyHeading: "Two inks, a few shapes and one happy overlap",
    storyAccent: "one happy overlap",
    steps: [
      {
        label: "Cut",
        title: "Find your shapes",
        text: "Cut a few stencils and shuffle them around the paper until something catches your eye.",
      },
      {
        label: "Layer",
        title: "One ink, then another",
        text: "Lay down your first colour, let the second land on top and see what happens where they meet.",
      },
      {
        label: "Keep",
        title: "Carry your posters home",
        text: "Pack up your finished posters, wandering edges and all.",
      },
    ],
    included: [
      "Paper in a few sizes",
      "Two ink colours of your choosing",
      "Stencils and cutting tools",
      "Your finished posters to take home",
    ],
    rotationPosition: 1,
    priceInPaise: 120000,
    images: photos(
      "riso-poster-night",
      [
        "Four people trimming stencils and rolling ink over bold posters at a long wooden table",
        "An illustrated poster of overlapping arches, circles and a leaf in blue and vermilion ink",
        "Hands rolling blue ink with a brayer beside cut paper stencils and ink jars",
        "Rows of finished abstract posters laid out across the studio table with a cup",
      ],
      [
        "Happy overlaps welcome",
        "First ink, rolling on",
        "Your posters, edges and all",
      ],
    ),
  },
  {
    id: "exp_pocket_zine",
    slug: "pocket-zine-afternoon",
    craft: "paper",
    title: "Pocket Zine Afternoon",
    titleAccent: "Zine",
    hostId: "host_tara_menon",
    summary:
      "Fold, cut and fill a tiny zine about anything at all, from your favourite snack to your neighbour's cat.",
    description:
      "One sheet of paper, a few clever folds and suddenly you are a publisher. Fill your pages with doodles, scraps, lists or very serious opinions about biscuits. Tara helps with the folding; the nonsense is all yours.",
    storyNote:
      "Zines have no rules about spelling, neatness or good taste. The wobblier the handwriting, the more it sounds like you.",
    storyHeading: "From one folded sheet to your very own zine",
    storyAccent: "your very own zine",
    steps: [
      {
        label: "Fold",
        title: "Make your little book",
        text: "Turn a single sheet into pages, with Tara on hand for the folds.",
      },
      {
        label: "Fill",
        title: "Say anything at all",
        text: "Doodle, make lists, stick in scraps or defend your favourite biscuit at length.",
      },
      {
        label: "Share",
        title: "Pick your readers",
        text: "Gather up your few copies and decide who is lucky enough to get one.",
      },
    ],
    included: [
      "Folding paper and card",
      "Pens, stamps and collage scraps",
      "Scissors, glue and a long stapler",
      "A few copies of your zine",
    ],
    rotationPosition: 2,
    priceInPaise: 85000,
    images: photos(
      "pocket-zine-afternoon",
      [
        "Four people folding and filling little booklets at a wooden table scattered with coloured paper",
        "An illustration of a folded zine filled with cats, biscuits and flowers in blue and vermilion ink",
        "Hands creasing a sheet of paper with a bone folder beside cut-out scraps and ink pads",
        "Finished zines fanned out on a wooden table beside a ceramic cup",
      ],
      [
        "Cats and biscuits allowed",
        "Crisp folds come first",
        "Waiting for lucky readers",
      ],
    ),
  },
  {
    id: "exp_carve_stamp",
    slug: "carve-a-stamp-table",
    craft: "printmaking",
    title: "Carve-a-Stamp Table",
    titleAccent: "Stamp",
    hostId: "host_devika_rao",
    summary:
      "Carve a little stamp of your own and print it on everything within reach.",
    description:
      "Draw something small, carve it into a soft block and press it to paper. The first print is always a surprise. Devika shows you how to hold the tools safely and how to love the lines you did not plan.",
    storyNote:
      "Small, simple drawings carve best, so save the detailed masterpiece for another day. A few bold lines print clearer and make a stamp you will actually use.",
    storyHeading: "A small drawing, a soft block, a first print",
    storyAccent: "a first print",
    steps: [
      {
        label: "Draw",
        title: "Start with something small",
        text: "A leaf, a face, a teacup: any little doodle will do.",
      },
      {
        label: "Carve",
        title: "Take it slowly",
        text: "Once Devika has shown you how to hold the tools safely, carve your drawing into the block.",
      },
      {
        label: "Print",
        title: "Meet your stamp",
        text: "Ink it up, press it down and enjoy the surprise before your stamp goes home with you.",
      },
    ],
    included: [
      "Soft carving block",
      "Carving tools on loan",
      "Ink pads and test paper",
      "Your stamp to keep",
    ],
    rotationPosition: 3,
    priceInPaise: 95000,
    images: photos(
      "carve-a-stamp-table",
      [
        "Four people carving and printing small stamps around a table covered in test prints",
        "An illustrated sheet of repeating bird, sun and leaf stamp prints in blue and vermilion ink",
        "Hands carving a soft pink block surrounded by shavings, ink pads and pencil sketches",
        "Carved stamps, carving tools and prints of birds and leaves arranged on a wooden table",
      ],
      [
        "Print, lift, print again",
        "Slow and steady carving",
        "Little stamps, ready to go",
      ],
    ),
  },
  {
    id: "exp_marbling",
    slug: "paper-marbling-morning",
    craft: "paper",
    title: "Paper Marbling Morning",
    titleAccent: "Marbling",
    hostId: "host_nikhil_sane",
    summary:
      "Float colour on water, swirl it about and lift off marbled sheets that never repeat.",
    description:
      "Drop paint onto a tray, drag a comb through it and lay your paper on top. No two sheets come out alike, so there is no wrong one. Nikhil keeps the trays tidy while you make a lovely mess.",
    storyNote:
      "Colour floats a little differently every time, which makes marbling very kind to beginners. You could not copy your neighbour's sheet even if you tried.",
    storyHeading: "No two sheets will ever come out alike",
    storyAccent: "come out alike",
    steps: [
      {
        label: "Drop",
        title: "Float your colours",
        text: "Tie on an apron and let drops of paint spread across the water.",
      },
      {
        label: "Swirl",
        title: "Comb it about",
        text: "Drag a comb through the surface and stop whenever the pattern pleases you.",
      },
      {
        label: "Lift",
        title: "Catch the pattern",
        text: "Lay your paper on top and peel it back. Once dry, your sheets are yours to collect or carry home.",
      },
    ],
    included: [
      "Marbling trays and colours",
      "Combs and droppers",
      "Paper to marble",
      "Aprons",
      "Your dried sheets to collect or carry home",
    ],
    rotationPosition: 4,
    priceInPaise: 140000,
    images: photos(
      "paper-marbling-morning",
      [
        "A child lifting a marbled sheet from a tray while three adults work alongside",
        "An illustration of swirling marbled paper in blue and vermilion ink",
        "Hands drawing a wooden comb through blue and red colour floating in a tray",
        "Marbled sheets hanging up and laid flat to dry across the studio",
      ],
      [
        "Swirls that never repeat",
        "Stop when it pleases you",
        "Drying, no two alike",
      ],
    ),
  },
  {
    id: "exp_pinch_pot",
    slug: "pinch-pot-evening",
    craft: "clay",
    title: "Pinch Pot Evening",
    titleAccent: "Pinch Pot",
    hostId: "host_farah_shaikh",
    summary:
      "Shape a small pot with nothing but your thumbs, a lump of clay and a bit of patience.",
    description:
      "No wheel, no fuss. Press, pinch and turn until a small bowl appears in your hands. Wobbly rims are warmly encouraged. Farah helps you smooth, mend and decorate before your pot goes off to dry.",
    storyNote:
      "Clay keeps every press of your thumb, and that is the charm of it. A lopsided bowl that holds your keys beats a perfect one you never made.",
    storyHeading: "Let your thumbs do the work of a wheel",
    storyAccent: "the work of a wheel",
    steps: [
      {
        label: "Pinch",
        title: "Open up the clay",
        text: "Press your thumbs into the lump, then pinch and turn until a little bowl appears.",
      },
      {
        label: "Finish",
        title: "Smooth, mend, decorate",
        text: "Tidy the cracks and add some texture, with Farah close by if anything slumps.",
      },
      {
        label: "Dry",
        title: "Off it goes",
        text: "Your pot heads away for drying and firing, wobbles and all.",
      },
    ],
    included: [
      "Clay",
      "Shaping and texture tools",
      "Aprons",
      "Drying and firing of one pot",
    ],
    rotationPosition: 5,
    priceInPaise: 150000,
    images: photos(
      "pinch-pot-evening",
      [
        "A small group shaping clay bowls by hand around a long table under warm lamps",
        "An illustration of a small hand-shaped bowl painted with leaves in blue and vermilion ink",
        "Clay-dusted hands pinching the rim of a small pot beside a sponge and shaping tools",
        "Rows of small unfired clay pots drying on the studio table",
      ],
      [
        "Wobbly rims welcome",
        "Thumbs doing the work",
        "Off to dry, wobbles and all",
      ],
    ),
  },
  {
    id: "exp_paint_mug",
    slug: "paint-a-mug-sunday",
    craft: "clay",
    title: "Paint-a-Mug Sunday",
    titleAccent: "Mug",
    hostId: "host_farah_shaikh",
    summary:
      "Paint a plain mug with stripes, spots or a portrait of your breakfast.",
    description:
      "Start with a blank mug and end with your new favourite one. Sketch first or dive straight in; dots, checks and lopsided flowers all look marvellous. Farah shares a few brush tricks for anyone who wants them.",
    storyNote:
      "Wet paint is forgiving, so a wobbly line can be wiped away and tried again. Plenty of favourite mugs began as a doodle on the practice tile.",
    storyHeading: "Give a plain mug your stripes and spots",
    storyAccent: "your stripes and spots",
    steps: [
      {
        label: "Test",
        title: "Warm up your brush",
        text: "Try stripes and spots on a practice tile, and ask Farah for a brush trick if you like.",
      },
      {
        label: "Paint",
        title: "Sketch or dive in",
        text: "Cover your mug in checks, lopsided flowers or a portrait of your breakfast.",
      },
      {
        label: "Finish",
        title: "Make it last",
        text: "Once the paint is dry, Farah seals your design so it stays put.",
      },
    ],
    included: [
      "One plain mug",
      "Ceramic paints and brushes",
      "Practice tiles",
      "Finishing so your design stays put",
    ],
    rotationPosition: 6,
    priceInPaise: 130000,
    images: photos(
      "paint-a-mug-sunday",
      [
        "Adults and a child painting plain mugs together at a long wooden table",
        "An illustration of a mug painted with flowers, spots and checks in blue and vermilion ink",
        "Hands painting a leaf design onto a plain mug beside jars of colour and test tiles",
        "A cluster of painted mugs with dots and flowers on the studio table",
      ],
      [
        "Your new favourite mug",
        "Leaves, one brush at a time",
        "Plain no longer",
      ],
    ),
  },
  {
    id: "exp_notebooks",
    slug: "stitch-bound-notebooks",
    craft: "paper",
    title: "Stitch-Bound Notebooks",
    titleAccent: "Stitch-Bound",
    hostId: "host_tara_menon",
    summary:
      "Stitch together a notebook with a cover you chose and a spine you sewed yourself.",
    description:
      "Fold your pages, punch a few holes and sew the whole thing into a book. Tara walks you through the stitch one loop at a time. Crooked thread is simply character.",
    storyNote:
      "Bookbinding sounds fussy, but the stitch is one short pattern repeated. Once your hands learn it, the spine very nearly sews itself.",
    storyHeading: "Sew a spine you can call your own",
    storyAccent: "call your own",
    steps: [
      {
        label: "Fold",
        title: "Gather your pages",
        text: "Crease them crisp with the bone folder and choose a cover to wrap around them.",
      },
      {
        label: "Punch",
        title: "Make way for thread",
        text: "A few holes with the awl give your needle somewhere to go.",
      },
      {
        label: "Sew",
        title: "One loop at a time",
        text: "Follow Tara through the stitch, crooked bits included, until your notebook holds together.",
      },
    ],
    included: [
      "Inside pages and cover card",
      "Waxed thread and needles",
      "An awl and a bone folder on loan",
      "One finished notebook",
    ],
    rotationPosition: 7,
    priceInPaise: 110000,
    images: photos(
      "stitch-bound-notebooks",
      [
        "Four people folding pages and stitching notebooks at a long wooden table",
        "An illustration of a hand-sewn notebook with a leafy cover in blue and vermilion ink",
        "Hands sewing the spine of a notebook beside an awl, a bone folder, thread and scissors",
        "A stack of finished hand-sewn notebooks beside a ceramic cup",
      ],
      [
        "A spine you sewed",
        "Needle in, thread through",
        "Stacked, stitched, done",
      ],
    ),
  },
  {
    id: "exp_collage_chai",
    slug: "collage-and-chai",
    craft: "paper",
    title: "Collage and Chai",
    titleAccent: "Chai",
    hostId: "host_devika_rao",
    summary:
      "Snip, stick and sip. An easy table of old paper, glue and hot chai.",
    description:
      "Rummage through magazines, maps and odd little scraps, then arrange them until something makes you smile. Devika keeps the chai coming and offers a nudge if the blank page stares back.",
    storyNote:
      "There is no plan to follow and no wrong scrap to pick. Some of the best cards begin with half a map, an old stamp and a colour you would never usually choose.",
    storyHeading: "Let the scraps pile up, then start sticking",
    storyAccent: "start sticking",
    steps: [
      {
        label: "Rummage",
        title: "Dig through the heap",
        text: "Magazines, maps and odd little scraps are all waiting to be picked over.",
      },
      {
        label: "Arrange",
        title: "Shuffle until you smile",
        text: "Move pieces around your card base, then glue down the ones that feel right.",
      },
      {
        label: "Sip",
        title: "Pause for chai",
        text: "If the blank space stares back, take a sip and let Devika offer a nudge.",
      },
    ],
    included: [
      "A heap of papers and scraps",
      "Scissors and glue",
      "A card base to work on",
      "Chai",
    ],
    rotationPosition: 8,
    priceInPaise: 80000,
    images: photos(
      "collage-and-chai",
      [
        "A group arranging cut paper into collages over glasses of chai",
        "An illustrated collage of arched windows, maps and flowers in blue and vermilion ink",
        "Hands snipping coloured scraps beside a glue stick and a glass of chai",
        "Finished collage cards laid out in rows on the studio table",
      ],
      [
        "Odd bits, happy pictures",
        "Snip first, sip after",
        "Stuck down and smiling",
      ],
    ),
  },
  {
    id: "exp_mending",
    slug: "visible-mending-circle",
    craft: "textiles",
    title: "Visible Mending Circle",
    titleAccent: "Mending",
    hostId: "host_nikhil_sane",
    summary:
      "Bring something with a hole or a stain and patch it up with cheerful, visible stitches.",
    description:
      "Bring one item that needs some love. Give it a second life with bright thread and bold patches. Nikhil shows you a few simple stitches, and the table does the rest. Mends that show are mends worth showing off.",
    storyNote:
      "A visible mend is a small, cheerful record of how much you love a thing. Done well, it often outlasts the fabric around it.",
    storyHeading: "Give one well-loved thing a bright second life",
    storyAccent: "bright second life",
    steps: [
      {
        label: "Bring",
        title: "Choose what needs love",
        text: "Pick one item with a hole or a stain that deserves another go.",
      },
      {
        label: "Stitch",
        title: "Learn a few stitches",
        text: "Nikhil shows you some simple ones, in thread that is meant to be noticed.",
      },
      {
        label: "Show",
        title: "Let the mend shine",
        text: "Patch it boldly and make the repair the best bit.",
      },
    ],
    included: ["Threads and needles", "Patch fabric", "Darning tools on loan"],
    rotationPosition: 9,
    priceInPaise: 90000,
    images: photos(
      "visible-mending-circle",
      [
        "Four people stitching bright patches onto denim around a table heaped with fabric",
        "An illustration of a blue fabric square covered in rows of vermilion running stitch",
        "Hands darning a knit jumper with orange yarn over a wooden darning tool",
        "Folded denim pieces with colourful stitched patches on the studio table",
      ],
      [
        "Stitches meant to show",
        "A jumper gets another go",
        "Patched and proud of it",
      ],
    ),
  },
  {
    id: "exp_crochet",
    slug: "crochet-little-flowers",
    craft: "textiles",
    title: "Crochet Little Flowers",
    titleAccent: "Little",
    hostId: "host_farah_shaikh",
    summary:
      "Learn to crochet tiny flowers to pin, gift or scatter about. Never held a hook? Perfect.",
    description:
      "A hook, some soft yarn and a few loops later, you have a flower. Farah takes it slowly, unpicks cheerfully and celebrates every petal, however unusual.",
    storyNote:
      "Your first flower may come out a touch lopsided, which is how most first flowers look. By the second, your hands start to remember the way round.",
    storyHeading: "You are a few loops from a flower",
    storyAccent: "from a flower",
    steps: [
      {
        label: "Loop",
        title: "Meet your hook",
        text: "Learn to hold the hook and chain a small ring to grow your flower from.",
      },
      {
        label: "Bloom",
        title: "Round out the petals",
        text: "Work around the ring until the petals open out, with Farah ready to unpick any tangles.",
      },
      {
        label: "Pin",
        title: "Wear it or gift it",
        text: "Add a pin back to your bloom and keep the hook for the next one.",
      },
    ],
    included: [
      "Cotton yarn in several colours",
      "A crochet hook to keep",
      "Pin backs for your blooms",
    ],
    rotationPosition: 10,
    priceInPaise: 90000,
    images: photos(
      "crochet-little-flowers",
      [
        "Four people crocheting with bright yarn along a wooden table",
        "An illustration of a crocheted flower with two leaves in blue and vermilion ink",
        "Hands working a crochet hook beside skeins of yarn and a ball of cotton",
        "A scatter of little crocheted flowers in blue, red and mustard on the studio table",
      ],
      ["A petal at a time", "Loop by loop, nice and slow", "Pin one, gift one"],
    ),
  },
  {
    id: "exp_block_print",
    slug: "block-print-a-tote",
    craft: "printmaking",
    title: "Block-Print a Tote",
    titleAccent: "Tote",
    hostId: "host_ira_vaidya",
    summary:
      "Print a plain cotton tote with carved blocks and as much colour as you dare.",
    description:
      "Choose your blocks, dab on some ink and press. Make a neat repeat or a joyful jumble. Ira shows you how to get a crisp print, and how to turn a smudge into part of the design.",
    storyNote:
      "A wooden block prints a little differently with every press, so no two totes ever match. That slight unevenness is what makes hand printing look alive.",
    storyHeading: "Make a tote as neat or jumbled as you like",
    storyAccent: "as you like",
    steps: [
      {
        label: "Test",
        title: "Practise on cloth",
        text: "Try your blocks on the test cloth while Ira shares how to get a crisp print.",
      },
      {
        label: "Print",
        title: "Repeat or jumble",
        text: "Press your pattern onto the tote in neat rows or joyful chaos.",
      },
      {
        label: "Rescue",
        title: "Love the smudge",
        text: "A blurry patch can become part of the design, so give it a second look.",
      },
    ],
    included: [
      "One cotton tote",
      "Carved printing blocks",
      "Fabric inks",
      "Test cloth to practise on",
    ],
    rotationPosition: 11,
    priceInPaise: 125000,
    images: photos(
      "block-print-a-tote",
      [
        "Adults and a child pressing carved blocks onto cotton tote bags",
        "An illustrated repeat of paisley motifs in blue and vermilion ink",
        "A hand pressing a carved wooden block onto a plain cotton bag beside ink and blocks",
        "Printed tote bags pegged on a line to dry above the studio tables",
      ],
      [
        "Neat rows or happy jumble",
        "Dab, press, take a peek",
        "Pegged up to dry",
      ],
    ),
  },
  {
    id: "exp_gouache",
    slug: "gouache-postcards",
    craft: "painting",
    title: "Gouache Postcards",
    titleAccent: "Gouache",
    hostId: "host_tara_menon",
    summary: "Paint a handful of small postcards in thick, happy gouache.",
    description:
      "Small paper, big colour. Paint fruit, windows, a view you remember or some very confident blobs. Tara shows how gouache layers and forgives, so you can simply paint over the bits you fancy changing.",
    storyNote:
      "Gouache dries quickly and covers well, so a mistake simply becomes the next layer. Small cards keep things light, and each one is quick to finish.",
    storyHeading: "Paint it, change your mind, paint it again",
    storyAccent: "paint it again",
    steps: [
      {
        label: "Choose",
        title: "Find a subject",
        text: "Fruit, a window, a remembered view or one very confident blob will all do nicely.",
      },
      {
        label: "Layer",
        title: "Paint it thick",
        text: "Build up your colours as Tara shows you, painting over anything you fancy changing.",
      },
      {
        label: "Gather",
        title: "Your handful of postcards",
        text: "Take your painted postcards with you, ready to send or stand on a shelf.",
      },
    ],
    included: [
      "Gouache paints and brushes",
      "Postcard blanks",
      "A palette and water pots",
      "Your painted postcards",
    ],
    rotationPosition: 12,
    priceInPaise: 100000,
    images: photos(
      "gouache-postcards",
      [
        "Adults and a child painting small postcards with round palettes at a wooden table",
        "An illustrated postcard of fruit on a sunny windowsill in blue and vermilion ink",
        "Hands painting a tiny landscape beside paint tubes and a well-used palette",
        "Rows of painted postcards of leaves and fruit laid out along the table",
      ],
      [
        "Big colour, small card",
        "A view you remember",
        "Ready to send or keep",
      ],
    ),
  },
];

export const experiences = validateExperiences(
  records,
  (image) => existsSync(join(process.cwd(), "public", image)),
  new Set(hosts.map(({ id }) => id)),
);
