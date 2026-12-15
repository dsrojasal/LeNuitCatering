export type GalleryLayout = {
  span: number;
  ratio: number;
};

/**
 * Row templates whose columns always add up to 12.
 * The order is chosen to alternate wide, triptych and paired rows.
 */
const ROW_TEMPLATES: number[][] = [
  [7, 5],
  [4, 4, 4],
  [6, 6],
  [5, 7],
  [4, 4, 4],
  [8, 4],
  [4, 8],
];

const TAILS: Record<number, number[]> = {
  0: [],
  1: [12],
  2: [6, 6],
  3: [4, 4, 4],
  4: [6, 6, 6, 6],
};

/**
 * Every row fills the full 12 columns, so filtered galleries never leave holes.
 * The ratio keeps all cards in a row at the same height (row height = 0.5 * grid width).
 */
export function layoutGallery(count: number): GalleryLayout[] {
  const spans: number[] = [];
  let placed = 0;
  let templateIndex = 0;

  while (count - placed >= 4) {
    const template = ROW_TEMPLATES[templateIndex % ROW_TEMPLATES.length];
    if (!template) break;
    if (count - placed - template.length < 2) break;

    spans.push(...template);
    placed += template.length;
    templateIndex += 1;
  }

  const tail = TAILS[count - placed];
  if (tail) spans.push(...tail);

  return spans.slice(0, count).map((span) => ({
    span,
    ratio: Number((span / 6).toFixed(4)),
  }));
}
