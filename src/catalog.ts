export const statuses = ["In production", "Scheduled", "Released"] as const;
export const formats = [
  "Short film",
  "Music video",
  "Documentary",
  "Single",
  "EP",
  "Album",
] as const;
export type Status = (typeof statuses)[number];
export type Format = (typeof formats)[number];
export type Collection = "Music" | "Film";
export type Release = {
  id: string;
  title: string;
  credit: string;
  format: Format;
  status: Status;
  date: string;
  art: string;
  notes: string;
  destination: string;
};

export const artworks = [
  "last-transmission",
  "velvet-static",
  "stillwater",
  "golden-hour",
  "neon-afterimage",
  "dune-studies",
  "tidal-memory",
  "green-room",
  "blue-distance",
  "lunar-phase",
];
export const artwork = (name: string) =>
  `${import.meta.env.BASE_URL}artwork/${name}.webp`;
export const collectionOf = (format: Format): Collection =>
  ["Short film", "Music video", "Documentary"].includes(format)
    ? "Film"
    : "Music";
export const localDay = (date: Date) =>
  [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
export const parseDay = (date: string) => new Date(date + "T12:00:00");
export const displayDate = (date: string) =>
  parseDay(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export const statusClass = (status: Status) =>
  ({
    "In production": "production",
    Scheduled: "scheduled",
    Released: "released",
  })[status];

function sampleCatalog(): Release[] {
  const rows: [string, string, Format, Status, number, string, string][] = [
    [
      "The Last Transmission",
      "Directed by Mara Vale",
      "Short film",
      "Scheduled",
      3,
      "Studio screening room",
      "A lone operator keeps a desert relay station alive after the final broadcast. The color grade and final mix are locked.",
    ],
    [
      "Velvet Static",
      "Echo Assembly",
      "Single",
      "In production",
      6,
      "Streaming platforms",
      "A late-night electronic single built around a pulsing synth line. The mix is ready for a final vocal pass.",
    ],
    [
      "Stillwater",
      "Directed by Iris Chen",
      "Short film",
      "In production",
      10,
      "Festival circuit",
      "A house at the edge of a forest holds the traces of its previous inhabitants. Picture edit in progress.",
    ],
    [
      "Golden Hour Sessions",
      "Northline",
      "EP",
      "Scheduled",
      14,
      "Bandcamp",
      "Four live takes recorded in a single afternoon. Masters and sleeve artwork are approved.",
    ],
    [
      "Neon Afterimage",
      "Directed by Sol Reyes",
      "Music video",
      "Scheduled",
      19,
      "YouTube",
      "An after-hours city portrait shot through rain-streaked glass. Premiere delivery is queued.",
    ],
    [
      "Dune Studies",
      "Field Unit",
      "Album",
      "In production",
      26,
      "Streaming platforms",
      "A collection of field recordings from a month in the desert. The last two pieces are in the edit.",
    ],
    [
      "Tidal Memory",
      "Directed by Mara Vale",
      "Documentary",
      "Released",
      -4,
      "Studio screening room",
      "An intimate portrait of a coastal recording practice and the landscape that shaped it.",
    ],
    [
      "Green Room",
      "Echo Assembly",
      "Single",
      "Released",
      -10,
      "Streaming platforms",
      "A slow-building instrumental drawn from an improvised studio session.",
    ],
    [
      "Blue Distance",
      "Directed by Iris Chen",
      "Short film",
      "Released",
      -16,
      "Vimeo",
      "A quiet journey through a mountain town before sunrise.",
    ],
    [
      "Lunar Phase",
      "Northline",
      "EP",
      "Released",
      -25,
      "Bandcamp",
      "Three nocturnes for prepared piano and modular synthesizer.",
    ],
  ];
  return rows.map(
    ([title, credit, format, status, offset, destination, notes], i) => {
      const date = new Date();
      date.setDate(date.getDate() + offset);
      return {
        id: artworks[i],
        title,
        credit,
        format,
        status,
        date: localDay(date),
        art: artworks[i],
        destination,
        notes,
      };
    },
  );
}

export const storageKey = "cutroom.catalog.v1";
function validRelease(item: Release) {
  return (
    item &&
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.credit === "string" &&
    formats.includes(item.format) &&
    statuses.includes(item.status) &&
    artworks.includes(item.art) &&
    typeof item.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
    localDay(parseDay(item.date)) === item.date &&
    typeof item.notes === "string" &&
    typeof item.destination === "string"
  );
}
export function readCatalog(): Release[] {
  const stored = localStorage.getItem(storageKey);
  if (stored === null) return sampleCatalog();
  const rows = JSON.parse(stored);
  if (!Array.isArray(rows) || !rows.every(validRelease))
    throw new Error("Unreadable catalog");
  return rows;
}
export function initialCatalog() {
  try {
    const releases = readCatalog();
    if (localStorage.getItem(storageKey) === null)
      localStorage.setItem(storageKey, JSON.stringify(releases));
    return { releases, error: "" };
  } catch {
    return {
      releases: sampleCatalog(),
      error:
        "Device storage is unavailable. You can browse the sample catalog.",
    };
  }
}

export function exportCsv(releases: Release[]) {
  const escape = (value: string) => {
    const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const rows = [
    [
      "Title",
      "Credit",
      "Format",
      "Release date",
      "Status",
      "Destination",
      "Notes",
    ],
    ...releases.map((r) => [
      r.title,
      r.credit,
      r.format,
      r.date,
      r.status,
      r.destination,
      r.notes,
    ]),
  ];
  const blob = new Blob(
    ["\uFEFF" + rows.map((row) => row.map(escape).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8;" },
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "cutroom-release-catalog.csv";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
