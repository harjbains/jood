import type { Adult } from "@/types/calendar";

export const DEFAULT_HOUSEHOLD_ID =
  process.env.NEXT_PUBLIC_JOOD_HOUSEHOLD_ID ??
  "00000000-0000-4000-8000-000000000001";

export const DEFAULT_ADULTS: Adult[] = [
  {
    id: "00000000-0000-4000-8000-000000000011",
    displayName: "Alex",
    colorHex: "#1D4ED8",
    softBgHex: "#DBEAFE",
    textHex: "#1E3A8A",
  },
  {
    id: "00000000-0000-4000-8000-000000000012",
    displayName: "Sam",
    colorHex: "#15803D",
    softBgHex: "#DCFCE7",
    textHex: "#14532D",
  },
];

export function buildAdultStyle(
  id: string,
  displayName: string,
  colorHex: string,
  index: number
): Adult {
  const known = DEFAULT_ADULTS.find(
    (a) => a.id === id || a.colorHex.toLowerCase() === colorHex.toLowerCase()
  );
  if (known) {
    return {
      ...known,
      id,
      displayName,
      colorHex: colorHex || known.colorHex,
    };
  }
  const palette = [
    { softBgHex: "#DBEAFE", textHex: "#1E3A8A" },
    { softBgHex: "#DCFCE7", textHex: "#14532D" },
    { softBgHex: "#EDE9FE", textHex: "#4C1D95" },
    { softBgHex: "#FFEDD5", textHex: "#7C2D12" },
  ];
  const fallback = palette[index % palette.length];
  return {
    id,
    displayName,
    colorHex,
    softBgHex: fallback.softBgHex,
    textHex: fallback.textHex,
  };
}
