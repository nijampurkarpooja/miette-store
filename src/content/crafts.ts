export const crafts = [
  { id: "printmaking", label: "Printmaking" },
  { id: "paper", label: "Paper & Zines" },
  { id: "clay", label: "Ceramics" },
  { id: "textiles", label: "Textiles" },
  { id: "painting", label: "Painting" },
] as const;

export const craftIds = crafts.map((craft) => craft.id) as [
  (typeof crafts)[number]["id"],
  ...(typeof crafts)[number]["id"][],
];
