import { useEffect, useRef, useState, type ReactNode } from "react";
import {artThemeStyle, useCover} from "./artDirection";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Disc3,
  Film,
  Headphones,
  Sparkles,
  Pause,
  Pencil,
  Play,
  Plus,
  Radio,
  Trash2,
  X,
} from "lucide-react";
import {
  artwork,
  artworks,
  collectionOf,
  displayDate,
  formats,
  localDay,
  parseDay,
  statusClass,
  statuses,
  type Format,
  type Release,
  type Status,
} from "./catalog";

export function FormatIcon({
  format,
  size = 15,
}: {
  format: Format;
  size?: number;
}) {
  return collectionOf(format) === "Film" ? (
    <Clapperboard size={size} />
  ) : (
    <Disc3 size={size} />
  );
}
export function Badge({ status }: { status: Status }) {
  return (
    <span className={`badge ${statusClass(status)}`}>
      <i />
      {status}
    </span>
  );
}
export function Modal({
  title,
  children,
  close,
  className = "",
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const previous = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      className={`modal ${className}`}
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const rect = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom
          )
            close();
        }
      }}
    >
      {children}
    </dialog>
  );
}
export function CloseButton({ action }: { action: () => void }) {
  return (
    <button
      className="icon-button close-button"
      aria-label="Close dialog"
      onClick={action}
      type="button"
    >
      <X size={18} />
    </button>
  );
}
export function Spotlight({
  releases,
  open,
  promo,
}: {
  releases: Release[];
  open: (id: string) => void;
  promo:(id:string)=>void;
}) {
  const [position, setPosition] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [hovered, setHovered] = useState(false);
  const [paused, setPaused] = useState(false);
  const ordered = releases
    .filter((x) => x.status !== "Released")
    .sort((a, b) => a.date.localeCompare(b.date));
  const slides = (
    ordered.length
      ? ordered
      : [...releases].sort((a, b) => b.date.localeCompare(a.date))
  ).slice(0, 6);
  const count = slides.length;
  const index = count ? position % count : 0;
  const release = slides[index];
  const change = (step: number) => {
    if (count < 2) return;
    setDir(step >= 0 ? 1 : -1);
    setPosition((i) => (i + step + count) % count);
  };
  const jumpTo = (target: number) => {
    if (!count || target === index) return;
    setDir(target > index ? 1 : -1);
    setPosition(target);
  };
  useEffect(() => {
    if (count < 2 || hovered || paused) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setDir(1);
      setPosition((i) => (i + 1) % count);
    }, 5500);
    return () => window.clearInterval(id);
  }, [count, hovered, paused]);
  if (!release) return null;
  const isMusic = collectionOf(release.format) === "Music";
  return (
    <section
      className={`spotlight ${dir > 0 ? "dir-next" : "dir-prev"} ${isMusic ? "spot-music" : "spot-film"}`}
      style={artThemeStyle(release.art)}
      aria-label="Release spotlight"
      aria-roledescription="carousel"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={(e) => {
        setHovered(false);
        e.currentTarget.style.setProperty("--rx", "0deg");
        e.currentTarget.style.setProperty("--ry", "0deg");
      }}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setHovered(false);
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const rect = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        e.currentTarget.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        e.currentTarget.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
        e.currentTarget.style.setProperty("--rx", `${((0.5 - py) * 3.5).toFixed(2)}deg`);
        e.currentTarget.style.setProperty("--ry", `${((px - 0.5) * 4.5).toFixed(2)}deg`);
      }}
    >
      <img
        className={`hero-art art-${release.art}`}
        key={`${release.id}-${index}`}
        src={artwork(release.art)}
        alt=""
        fetchPriority="high"
      />
      <div className="hero-shade" />
      {isMusic && (
        <div className="spotlight-disc" key={`disc-${release.id}`} aria-hidden="true">
          <div className="spot-vinyl">
            <span style={{ backgroundImage: `url(${artwork(release.art)})` }} />
          </div>
          <div className="spot-sleeve">
            <img src={artwork(release.art)} alt="" />
          </div>
        </div>
      )}
      <div className="hero-content" key={`copy-${release.id}`} aria-live="polite">
        <span className="spotlight-tag">
          <Radio size={14} />
          Release spotlight
        </span>
        <h2>{release.title}</h2>
        <div className="hero-meta">
          <span>
            <FormatIcon format={release.format} />
            {release.format}
          </span>
          <i />
          <span>
            <CalendarDays size={14} />
            {displayDate(release.date)}
          </span>
        </div>
        <div className="hero-actions"><button className="hero-button" onClick={() => open(release.id)}>
          View release <ArrowUpRight size={15} />
        </button>
        <button className="hero-button" onClick={()=>promo(release.id)}><Film size={14}/>Make promo</button></div>
      </div>
      {slides.length > 1 && (
        <>
          <div className="carousel-controls">
            <div className="spotlight-dots" role="tablist" aria-label="Featured releases">
              {slides.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === index}
                  aria-label={`Show ${item.title}`}
                  className={idx === index ? "active" : ""}
                  onClick={() => jumpTo(idx)}
                />
              ))}
            </div>
            <span className="frame-number">
              {String(index + 1).padStart(2, "0")}
              <b> / </b>
              {String(slides.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              aria-label={paused ? "Resume spotlight rotation" : "Pause spotlight rotation"}
              aria-pressed={paused}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? <Play size={13} /> : <Pause size={13} />}
            </button>
            <button type="button" aria-label="Previous spotlight" onClick={() => change(-1)}>
              <ChevronLeft size={16} />
            </button>
            <button type="button" aria-label="Next spotlight" onClick={() => change(1)}>
              <ChevronRight size={16} />
            </button>
          </div>
          {!hovered && !paused && (
            <div className="spotlight-timer" key={`timer-${release.id}-${index}`} aria-hidden="true" />
          )}
        </>
      )}
    </section>
  );
}

export function ReleaseDetails({
  release,
  close,
  edit,
  remove,
  promo,studio,copilot,
}: {
  release: Release;
  close: () => void;
  edit: () => void;
  remove: () => void;
  promo:()=>void;
  studio:()=>void;
  copilot:()=>void;
}) {
  const [deleting, setDeleting] = useState(false);
  const {style}=useCover(release.art);
  return (
    <Modal title={release.title} close={close} className="detail-modal">
      <div className="theme" style={style}>
      <div className="detail-art">
        <img src={artwork(release.art)} alt="" />
        <CloseButton action={close} />
      </div>
      <div className="detail-content">
        <div className="detail-top">
          <span className="format">
            <FormatIcon format={release.format} />
            {release.format}
          </span>
          <Badge status={release.status} />
        </div>
        <h2>{release.title}</h2>
        <p className="muted">{release.credit || "Studio release"}</p>
        <div className="creative-actions">
          <button className="primary" onClick={promo}><Film size={15}/>Make promo</button>
          <button className="secondary" onClick={studio}><Headphones size={15}/>3D studio</button>
          <button className="secondary" onClick={copilot}><Sparkles size={15}/>Copilot</button>
        </div>
        <dl className="detail-fields">
          <div>
            <dt>Release date</dt>
            <dd>{displayDate(release.date)}</dd>
          </div>
          <div>
            <dt>Destination</dt>
            <dd>{release.destination || "Unassigned"}</dd>
          </div>
        </dl>
        {release.notes && (
          <section className="release-notes">
            <h3>Production notes</h3>
            <p>{release.notes}</p>
          </section>
        )}
        {deleting ? (
          <div className="delete-confirm">
            <p>Delete this release from your catalog?</p>
            <div>
              <button className="secondary" onClick={() => setDeleting(false)}>
                Cancel
              </button>
              <button className="danger" onClick={remove}>
                Delete release
              </button>
            </div>
          </div>
        ) : (
          <div className="detail-actions">
            <button className="text-button" onClick={() => setDeleting(true)}>
              <Trash2 size={15} />
              Delete
            </button>
            <button className="primary" onClick={edit}>
              <Pencil size={15} />
              Edit release
            </button>
          </div>
        )}
      </div>
      </div>
    </Modal>
  );
}

export function ReleaseEditor({
  release,
  suggested,
  error,
  defaultFormat,
  close,
  save,
}: {
  release?: Release;
  suggested?:Partial<Release>;
  error: string;
  defaultFormat: Format;
  close: () => void;
  save: (release: Release) => void;
}) {
  const today = localDay(new Date());
  const [customArt, setCustomArt] = useState(Boolean(release || suggested?.art));
  const [draft, setDraft] = useState<Release>(
    () =>
      release ?? {
        id: crypto.randomUUID(),
        title: "",
        credit: "",
        format: defaultFormat,
        date: today,
        status: "In production",
        destination: "",
        notes: "",
        art: collectionOf(defaultFormat) === "Film" ? artworks[0] : artworks[1],
        ...suggested,
      },
  );
  function set<K extends keyof Release>(key: K, value: Release[K]) {
    setDraft((old) => ({ ...old, [key]: value }));
  }
  const futureReleased = draft.status === "Released" && draft.date > today;
  const pastScheduled = draft.status === "Scheduled" && draft.date < today;
  const hasDateConflict = futureReleased || pastScheduled;
  const isFilm = collectionOf(draft.format) === "Film";
  const quickDate = (offset: number) => {
    const d = parseDay(today);
    d.setDate(d.getDate() + offset);
    set("date", localDay(d));
  };
  return (
    <Modal
      title={release ? "Edit release" : "New release"}
      close={close}
      className="editor-modal"
    >
      <div className="editor-shell theme" style={artThemeStyle(draft.art)}>
        <div className="modal-heading">
          <div>
            <span className="modal-kicker">
              {release ? "EDIT CATALOG ENTRY" : "NEW STUDIO RELEASE"}
            </span>
            <h2>{release ? "Edit release" : "New release"}</h2>
          </div>
          <CloseButton action={close} />
        </div>
        <div className="editor-split">
          <aside className="editor-preview" aria-label="Live release preview">
            <div className={`preview-card ${isFilm ? "is-film" : "is-music"}`}>
              <div className="card-stage">
                <div className="card-wave-glow" aria-hidden="true" />
                {!isFilm && (
                  <div className="card-vinyl" aria-hidden="true">
                    <span style={{ backgroundImage: `url(${artwork(draft.art)})` }} />
                  </div>
                )}
                <div className="card-cover">
                  <img
                    src={artwork(draft.art)}
                    className={`art-${draft.art}`}
                    width={320}
                    height={320}
                    alt=""
                  />
                </div>
                <div className="card-stage-top">
                  <span className="card-format">
                    <FormatIcon format={draft.format} size={13} />
                    {draft.format}
                  </span>
                  <Badge status={draft.status} />
                </div>
              </div>
              <div className="preview-meta">
                <strong>{draft.title.trim() || "Untitled release"}</strong>
                <span>{draft.credit.trim() || "Artist, director, or studio"}</span>
                <div className="preview-row">
                  <time dateTime={draft.date}>{displayDate(draft.date)}</time>
                  <span>{draft.destination.trim() || "Unassigned"}</span>
                </div>
              </div>
            </div>
            <fieldset className="art-picker">
              <legend>Cover artwork</legend>
              <div className="cover-options">
                {artworks.map((name) => (
                  <button
                    type="button"
                    key={name}
                    aria-label={`Use ${name.replaceAll("-", " ")} artwork`}
                    aria-pressed={draft.art === name}
                    onClick={() => {
                      setCustomArt(true);
                      set("art", name);
                    }}
                  >
                    <img src={artwork(name)} alt="" />
                    {draft.art === name && <Check size={15} />}
                  </button>
                ))}
              </div>
            </fieldset>
          </aside>
          <form
            className="editor"
            onSubmit={(e) => {
              e.preventDefault();
              if (hasDateConflict || !draft.title.trim()) return;
              save({
                ...draft,
                title: draft.title.trim(),
                credit: draft.credit.trim(),
                destination: draft.destination.trim(),
                notes: draft.notes.trim(),
              });
            }}
          >
            <div className="form-grid">
              <label>
                Release title
                <input
                  id="release-title"
                  name="title"
                  autoFocus
                  required
                  maxLength={100}
                  pattern=".*\S.*"
                  placeholder="Name your release"
                  value={draft.title}
                  onChange={(e) => set("title", e.target.value)}
                />
              </label>
              <label>
                Artist or credit
                <input
                  id="release-credit"
                  name="credit"
                  maxLength={100}
                  placeholder="Artist, director, or studio"
                  value={draft.credit}
                  onChange={(e) => set("credit", e.target.value)}
                />
              </label>
            </div>
            <fieldset>
              <legend>Format</legend>
              <div className="pill-grid">
                {formats.map((f) => (
                  <button
                    type="button"
                    key={f}
                    aria-pressed={draft.format === f}
                    onClick={() => {
                      setDraft((old) => ({
                        ...old,
                        format: f,
                        art: customArt
                          ? old.art
                          : collectionOf(f) === "Film"
                            ? artworks[0]
                            : artworks[1],
                      }));
                    }}
                  >
                    <FormatIcon format={f} size={13} />
                    {f}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Pipeline status</legend>
              <div className="pill-row">
                {statuses.map((s) => (
                  <button
                    type="button"
                    key={s}
                    className={`status-pill ${statusClass(s)}`}
                    aria-pressed={draft.status === s}
                    onClick={() => set("status", s)}
                  >
                    <i />
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="form-grid">
              <label>
                <span className="label-row">
                  Release date
                  <span className="mini-picks">
                    <button type="button" onClick={() => quickDate(0)}>Today</button>
                    <button type="button" onClick={() => quickDate(7)}>+7d</button>
                    <button type="button" onClick={() => quickDate(14)}>+14d</button>
                  </span>
                </span>
                <input
                  id="release-date"
                  name="date"
                  required
                  type="date"
                  min="0001-01-01"
                  max={draft.status === "Released" ? today : "9999-12-31"}
                  value={draft.date}
                  onChange={(e) => set("date", e.target.value)}
                />
              </label>
              <label>
                Destination
                <input
                  id="release-destination"
                  name="destination"
                  maxLength={120}
                  placeholder="e.g. Bandcamp, YouTube"
                  value={draft.destination}
                  onChange={(e) => set("destination", e.target.value)}
                />
              </label>
            </div>
            <div className="dest-chips" aria-label="Quick destination presets">
              {["Streaming platforms", "YouTube", "Bandcamp", "Vimeo", "Festival circuit", "Studio screening room"].map((dest) => (
                <button
                  type="button"
                  key={dest}
                  aria-pressed={draft.destination === dest}
                  onClick={() => set("destination", dest)}
                >
                  {dest}
                </button>
              ))}
            </div>
            {hasDateConflict && (
              <div className="date-conflict" role="alert">
                <p>
                  {futureReleased
                    ? `${displayDate(draft.date)} is in the future, so it can’t be marked Released yet.`
                    : `${displayDate(draft.date)} is in the past, so it can’t remain Scheduled.`}
                </p>
                <div className="conflict-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => set("date", today)}
                  >
                    Set date to today
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() =>
                      set("status", futureReleased ? "Scheduled" : "Released")
                    }
                  >
                    {futureReleased ? "Switch to Scheduled" : "Mark Released"}
                  </button>
                </div>
              </div>
            )}
            <label>
              <span className="label-row">
                Production notes
                <span className="char-count">{draft.notes.length}/2400</span>
              </span>
              <textarea
                id="release-notes"
                name="notes"
                maxLength={2400}
                rows={3}
                placeholder="Mix status, deliverables, screening links..."
                value={draft.notes}
                onChange={(e) => set("notes", e.target.value)}
              />
            </label>
            {error && (
              <p className="storage-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <button type="button" className="secondary" onClick={close}>
                Cancel
              </button>
              <button className="primary themed-save" type="submit" disabled={hasDateConflict}>
                {release ? <Check size={16} /> : <Plus size={16} />}
                {release ? "Save changes" : "Create release"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Modal>
  );
}

export function ReleaseCalendar({
  releases,
  open,
  promo,
  createForDate,
}: {
  releases: Release[];
  open: (id: string) => void;
  promo?: (id: string) => void;
  createForDate?: (date: string) => void;
}) {
  const now = new Date();
  const todayStr = localDay(now);
  const [month, setMonth] = useState(
    new Date(now.getFullYear(), now.getMonth(), 1),
  );
  const [kind, setKind] = useState<"All" | "Film" | "Music">("All");
  const [focusDay, setFocusDay] = useState<string | null>(null);
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const blanks = (first.getDay() + 6) % 7;
  const monthKey = localDay(month).slice(0, 7);
  const allMonthReleases = releases
    .filter((r) => r.date.slice(0, 7) === monthKey)
    .sort((a, b) => a.date.localeCompare(b.date));
  const monthReleases = allMonthReleases.filter(
    (r) => kind === "All" || collectionOf(r.format) === kind,
  );
  const slateReleases = focusDay
    ? monthReleases.filter((r) => r.date === focusDay)
    : monthReleases;
  const change = (dir: number) => {
    setFocusDay(null);
    setMonth(new Date(month.getFullYear(), month.getMonth() + dir, 1));
  };
  const relativeTag = (date: string) => {
    const diff = Math.round(
      (parseDay(date).getTime() - parseDay(todayStr).getTime()) / 86400000,
    );
    if (diff === 0) return "Today";
    if (diff === 1) return "Tomorrow";
    if (diff === -1) return "Yesterday";
    return diff > 0 ? `In ${diff}d` : `${Math.abs(diff)}d ago`;
  };
  const monthName = month.toLocaleDateString("en-US", { month: "long" });
  const yearNum = month.getFullYear();
  return (
    <section className="calendar-shell">
      <div className="calendar-panel">
        <div className="calendar-heading">
          <div className="cal-title-block">
            <h2>
              <span>{monthName}</span> {yearNum}
            </h2>
            <p className="cal-summary">
              {allMonthReleases.length}{" "}
              {allMonthReleases.length === 1 ? "release" : "releases"} ·{" "}
              {allMonthReleases.filter((r) => collectionOf(r.format) === "Film").length} film ·{" "}
              {allMonthReleases.filter((r) => collectionOf(r.format) === "Music").length} music
            </p>
          </div>
          <div className="cal-controls">
            <div className="cal-filter" role="group" aria-label="Filter calendar by type">
              {(["All", "Film", "Music"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={kind === item}
                  onClick={() => setKind(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="cal-nav">
              <button
                className="secondary"
                type="button"
                onClick={() => {
                  setFocusDay(null);
                  setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                }}
              >
                Today
              </button>
              <button
                className="icon-button"
                type="button"
                aria-label="Previous month"
                onClick={() => change(-1)}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                className="icon-button"
                type="button"
                aria-label="Next month"
                onClick={() => change(1)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
        <div className="month-grid">
          <div className="weekdays">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          {Array.from(
            { length: Math.ceil((blanks + last.getDate()) / 7) * 7 },
            (_, i) => {
              const day = i - blanks + 1;
              if (day < 1 || day > last.getDate())
                return <div className="day blank" key={i} />;
              const date = localDay(
                new Date(month.getFullYear(), month.getMonth(), day),
              );
              const items = monthReleases.filter((r) => r.date === date);
              const isToday = date === todayStr;
              const isPast = date < todayStr;
              const isFocused = focusDay === date;
              return (
                <div
                  className={`day ${isToday ? "is-today" : ""} ${isPast ? "is-past" : ""} ${items.length ? "has-items" : ""} ${isFocused ? "is-focused" : ""}`}
                  key={i}
                >
                  <div className="day-head">
                    <button
                      type="button"
                      className={`day-num ${isToday ? "today" : ""}`}
                      onClick={() =>
                        setFocusDay((prev) => (prev === date ? null : date))
                      }
                      aria-label={`${displayDate(date)}, ${items.length} releases`}
                    >
                      {String(day).padStart(2, "0")}
                    </button>
                    {isToday && <span className="today-tag">TODAY</span>}
                    {createForDate && (
                      <button
                        type="button"
                        className="day-add"
                        aria-label={`Schedule release on ${displayDate(date)}`}
                        onClick={() => createForDate(date)}
                      >
                        <Plus size={12} />
                      </button>
                    )}
                  </div>
                  <div className="day-events">
                    {items.map((r) => (
                      <button
                        type="button"
                        className={`cal-card ${statusClass(r.status)}`}
                        style={artThemeStyle(r.art)}
                        key={r.id}
                        onClick={() => open(r.id)}
                        title={`${r.title} · ${r.format} · ${r.status}`}
                      >
                        <img
                          src={artwork(r.art)}
                          width={24}
                          height={24}
                          alt=""
                          loading="lazy"
                        />
                        <span className="cal-card-text">
                          <strong>{r.title}</strong>
                          <small>{r.format}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            },
          )}
        </div>
      </div>
      <aside className="month-slate" aria-label="Monthly release slate">
        <div className="slate-head">
          <div>
            <h3>
              {focusDay ? displayDate(focusDay) : `${monthName} slate`}
            </h3>
            <span>
              {slateReleases.length}{" "}
              {slateReleases.length === 1 ? "release" : "releases"}
            </span>
          </div>
          {focusDay && (
            <button
              type="button"
              className="text-button"
              onClick={() => setFocusDay(null)}
            >
              Full month
            </button>
          )}
        </div>
        <div className="slate-list">
          {slateReleases.length ? (
            slateReleases.map((r) => (
              <div
                className="slate-item"
                key={r.id}
                style={artThemeStyle(r.art)}
              >
                <button
                  type="button"
                  className="slate-open"
                  onClick={() => open(r.id)}
                >
                  <img
                    src={artwork(r.art)}
                    width={46}
                    height={46}
                    alt=""
                    loading="lazy"
                  />
                  <span className="slate-meta">
                    <span className="slate-top">
                      <time dateTime={r.date}>
                        {parseDay(r.date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </time>
                      <b>{relativeTag(r.date)}</b>
                    </span>
                    <strong>{r.title}</strong>
                    <small>
                      {r.format} · {r.credit || "Studio release"}
                    </small>
                  </span>
                </button>
                <div className="slate-foot">
                  <Badge status={r.status} />
                  {promo && (
                    <button
                      type="button"
                      className="card-chip"
                      aria-label={`Make promo for ${r.title}`}
                      onClick={() => promo(r.id)}
                    >
                      <Film size={11} />
                      Promo
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="slate-empty">
              <p>
                {focusDay
                  ? "No releases scheduled for this date."
                  : "No releases match this filter in this month."}
              </p>
              {focusDay && createForDate && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => createForDate(focusDay)}
                >
                  <Plus size={14} />
                  Schedule on {parseDay(focusDay).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </button>
              )}
            </div>
          )}
        </div>
      </aside>
    </section>
  );
}
