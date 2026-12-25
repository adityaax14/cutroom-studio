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

type SampleSpec = [
  id: string,
  title: string,
  credit: string,
  format: Format,
  status: Status,
  offset: number,
  art: string,
  destination: string,
  notes: string,
];

function sampleCatalog(): Release[] {
  const rows: SampleSpec[] = [
    [
      "last-transmission",
      "The Last Transmission",
      "Directed by Mara Vale",
      "Short film",
      "Scheduled",
      3,
      "last-transmission",
      "Studio screening room",
      "A lone operator keeps a desert relay station alive after the final broadcast. The color grade and final mix are locked.",
    ],
    [
      "solar-drift",
      "Solar Drift",
      "Northline",
      "Single",
      "Scheduled",
      5,
      "golden-hour",
      "Streaming platforms",
      "Analog arpeggios layered over tape-saturated percussion. Mastered for spatial audio and vinyl cut.",
    ],
    [
      "velvet-static",
      "Velvet Static",
      "Echo Assembly",
      "Single",
      "In production",
      6,
      "velvet-static",
      "Streaming platforms",
      "A late-night electronic single built around a pulsing synth line. The mix is ready for a final vocal pass.",
    ],
    [
      "glass-choir",
      "Glass Choir",
      "Directed by Sol Reyes",
      "Music video",
      "In production",
      8,
      "green-room",
      "YouTube",
      "Choreographed laser silhouettes shot inside a decommissioned turbine hall. VFX compositing underway.",
    ],
    [
      "stillwater",
      "Stillwater",
      "Directed by Iris Chen",
      "Short film",
      "In production",
      10,
      "stillwater",
      "Festival circuit",
      "A house at the edge of a forest holds the traces of its previous inhabitants. Picture edit in progress.",
    ],
    [
      "after-rain-ep",
      "After Rain",
      "Kora Vance",
      "EP",
      "Scheduled",
      12,
      "neon-afterimage",
      "Bandcamp",
      "Five nocturnal ambient-breakbeat sketches recorded during winter storms. Sleeve notes finalized.",
    ],
    [
      "golden-hour",
      "Golden Hour Sessions",
      "Northline",
      "EP",
      "Scheduled",
      14,
      "golden-hour",
      "Bandcamp",
      "Four live takes recorded in a single afternoon. Masters and sleeve artwork are approved.",
    ],
    [
      "signal-to-noise",
      "Signal to Noise",
      "Directed by Devon Park",
      "Documentary",
      "In production",
      16,
      "last-transmission",
      "Studio screening room",
      "Follows three generative sound designers building custom neural instruments from field tapes.",
    ],
    [
      "neon-afterimage",
      "Neon Afterimage",
      "Directed by Sol Reyes",
      "Music video",
      "Scheduled",
      19,
      "neon-afterimage",
      "YouTube",
      "An after-hours city portrait shot through rain-streaked glass. Premiere delivery is queued.",
    ],
    [
      "cobalt-shore",
      "Cobalt Shore",
      "Maren & Tape",
      "Single",
      "Scheduled",
      21,
      "tidal-memory",
      "Streaming platforms",
      "Widescreen sub-bass and detuned Rhodes chords inspired by coastal foghorns. Pre-save links active.",
    ],
    [
      "hollow-frequency",
      "Hollow Frequency",
      "Directed by Mara Vale",
      "Short film",
      "In production",
      24,
      "lunar-phase",
      "Vimeo",
      "An orbital archivist reconstructs forgotten folk melodies from corrupted telemetry reels.",
    ],
    [
      "dune-studies",
      "Dune Studies",
      "Field Unit",
      "Album",
      "In production",
      26,
      "dune-studies",
      "Streaming platforms",
      "A collection of field recordings from a month in the desert. The last two pieces are in the edit.",
    ],
    [
      "amber-horizon",
      "Amber Horizon",
      "Sable Trio",
      "Album",
      "Scheduled",
      29,
      "dune-studies",
      "Bandcamp",
      "Eight instrumental tracks blending acoustic cello loops with generative granular synthesis.",
    ],
    [
      "rain-mechanics",
      "Rain Mechanics",
      "Directed by Iris Chen",
      "Music video",
      "In production",
      32,
      "blue-distance",
      "YouTube",
      "Single-take Steadicam sequence weaving through an empty alpine cable-car station at dawn.",
    ],
    [
      "subzero-ballads",
      "Subzero Ballads",
      "Lina Frost",
      "EP",
      "Scheduled",
      35,
      "blue-distance",
      "Streaming platforms",
      "Four sparse vocal pieces tracked in a wooden cabin studio. Lyric sheet and stem pack ready.",
    ],
    [
      "phantom-reel",
      "The Phantom Reel",
      "Directed by Sol Reyes",
      "Documentary",
      "In production",
      39,
      "stillwater",
      "Festival circuit",
      "Investigates lost 16mm student films restored through frame-accurate machine learning.",
    ],
    [
      "obsidian-loop",
      "Obsidian Loop",
      "Echo Assembly",
      "Album",
      "Scheduled",
      43,
      "velvet-static",
      "Streaming platforms",
      "Ten continuous-mix club and headphone compositions built from modular feedback patches.",
    ],
    [
      "quiet-meridian",
      "Quiet Meridian",
      "Directed by Devon Park",
      "Short film",
      "In production",
      47,
      "tidal-memory",
      "Vimeo",
      "Two lighthouse technicians exchange audio journals across shifting winter tides. Rough cut locked.",
    ],
    [
      "sodium-vapor",
      "Sodium Vapor",
      "Juno & The Wires",
      "Single",
      "Scheduled",
      51,
      "green-room",
      "SoundCloud",
      "Motorik bassline and vocoder harmonies mixed through an analog spring tank.",
    ],
    [
      "eclipse-overture",
      "Eclipse Overture",
      "Field Unit",
      "Album",
      "Scheduled",
      56,
      "lunar-phase",
      "Bandcamp",
      "Twelve cinematic ambient movements scored for an upcoming planetarium dome residency.",
    ],
    [
      "monolith-four",
      "Monolith IV",
      "Directed by Mara Vale",
      "Short film",
      "Released",
      -2,
      "dune-studies",
      "Vimeo",
      "A silent architectural study of brutalist desert observatories filmed at first light.",
    ],
    [
      "tidal-memory",
      "Tidal Memory",
      "Directed by Mara Vale",
      "Documentary",
      "Released",
      -4,
      "tidal-memory",
      "Studio screening room",
      "An intimate portrait of a coastal recording practice and the landscape that shaped it.",
    ],
    [
      "night-bus-9",
      "Night Bus 9",
      "Kora Vance",
      "Single",
      "Released",
      -7,
      "neon-afterimage",
      "Streaming platforms",
      "Driving dub-techno single featured in the studio winter showcase.",
    ],
    [
      "green-room",
      "Green Room",
      "Echo Assembly",
      "Single",
      "Released",
      -10,
      "green-room",
      "Streaming platforms",
      "A slow-building instrumental drawn from an improvised studio session.",
    ],
    [
      "silver-tape",
      "Silver Tape",
      "Directed by Sol Reyes",
      "Music video",
      "Released",
      -13,
      "velvet-static",
      "YouTube",
      "Macro cinematography of spinning cassette reels synced to reactive analog oscilloscopes.",
    ],
    [
      "blue-distance",
      "Blue Distance",
      "Directed by Iris Chen",
      "Short film",
      "Released",
      -16,
      "blue-distance",
      "Vimeo",
      "A quiet journey through a mountain town before sunrise.",
    ],
    [
      "forest-telemetry",
      "Forest Telemetry",
      "Sable Trio",
      "EP",
      "Released",
      -20,
      "stillwater",
      "Bandcamp",
      "Three electro-acoustic pieces built from contact mics placed in cedar canopies.",
    ],
    [
      "lunar-phase",
      "Lunar Phase",
      "Northline",
      "EP",
      "Released",
      -25,
      "lunar-phase",
      "Bandcamp",
      "Three nocturnes for prepared piano and modular synthesizer.",
    ],
    [
      "static-bloom",
      "Static Bloom",
      "Lina Frost",
      "Single",
      "Released",
      -30,
      "velvet-static",
      "Streaming platforms",
      "Glitch-folk miniature blending acoustic harp harmonics with granular tape hiss.",
    ],
    [
      "copper-sun",
      "Copper Sun",
      "Directed by Devon Park",
      "Documentary",
      "Released",
      -36,
      "last-transmission",
      "Studio screening room",
      "Behind-the-scenes chronicle of scoring an AI sci-fi anthology with vintage hardware.",
    ],
    [
      "harbor-ghosts",
      "Harbor Ghosts",
      "Maren & Tape",
      "Album",
      "Released",
      -42,
      "tidal-memory",
      "Streaming platforms",
      "Full-length ambient record mastered from four-track harbor recordings.",
    ],
    [
      "meridian-lights",
      "Meridian Lights",
      "Directed by Iris Chen",
      "Music video",
      "Released",
      -49,
      "neon-afterimage",
      "YouTube",
      "Late-night highway visual companion cut on 35mm film stock and AI-assisted motion interpolation.",
    ],
  ];
  return rows.map(
    ([id, title, credit, format, status, offset, art, destination, notes]) => {
      const date = new Date();
      date.setDate(date.getDate() + offset);
      return {
        id,
        title,
        credit,
        format,
        status,
        date: localDay(date),
        art,
        destination,
        notes,
      };
    },
  );
}

export const storageKey = "cutroom.catalog.v2";
const legacyStorageKey = "cutroom.catalog.v1";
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
function normalizeRelease(item: Release, today: string): Release {
  if (item.status === "Released" && item.date > today) {
    return { ...item, status: "Scheduled" };
  }
  if (item.status === "Scheduled" && item.date < today) {
    return { ...item, status: "In production" };
  }
  return item;
}
export function readCatalog(): Release[] {
  const today = localDay(new Date());
  const stored = localStorage.getItem(storageKey);
  if (stored !== null) {
    const rows = JSON.parse(stored);
    if (!Array.isArray(rows) || !rows.every(validRelease))
      throw new Error("Unreadable catalog");
    return rows.map((r) => normalizeRelease(r, today));
  }
  const defaults = sampleCatalog();
  const legacy = localStorage.getItem(legacyStorageKey);
  if (legacy !== null) {
    try {
      const legacyRows = JSON.parse(legacy);
      if (Array.isArray(legacyRows) && legacyRows.every(validRelease)) {
        const seen = new Set(legacyRows.map((r) => r.id));
        return [
          ...legacyRows.map((r) => normalizeRelease(r, today)),
          ...defaults.filter((r) => !seen.has(r.id) && !artworks.includes(r.id)),
        ];
      }
    } catch {
      /* Ignore unreadable v1 storage and fall back to the expanded sample catalog. */
    }
  }
  return defaults;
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
