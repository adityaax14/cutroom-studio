import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Disc3,
  Pencil,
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
}: {
  releases: Release[];
  open: (id: string) => void;
}) {
  const [position, setPosition] = useState(0);
  const ordered = releases
    .filter((x) => x.status !== "Released")
    .sort((a, b) => a.date.localeCompare(b.date));
  const slides = (
    ordered.length
      ? ordered
      : [...releases].sort((a, b) => b.date.localeCompare(a.date))
  ).slice(0, 3);
  if (!slides.length) return null;
  const index = position % slides.length;
  const release = slides[index];
  const change = (step: number) =>
    setPosition((index + step + slides.length) % slides.length);
  return (
    <section
      className="spotlight"
      aria-label="Release spotlight"
      aria-roledescription="carousel"
    >
      <img
        className={`hero-art art-${release.art}`}
        key={release.art}
        src={artwork(release.art)}
        alt=""
        fetchPriority="high"
      />
      <div className="hero-shade" />
      <div className="hero-content" aria-live="polite">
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
        <button className="hero-button" onClick={() => open(release.id)}>
          View release <ArrowUpRight size={15} />
        </button>
      </div>
      {slides.length > 1 && (
        <div className="carousel-controls">
          <span className="frame-number">
            {String(index + 1).padStart(2, "0")}
            <b> / </b>
            {String(slides.length).padStart(2, "0")}
          </span>
          <button aria-label="Previous spotlight" onClick={() => change(-1)}>
            <ChevronLeft size={16} />
          </button>
          <button aria-label="Next spotlight" onClick={() => change(1)}>
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}

export function ReleaseDetails({
  release,
  close,
  edit,
  remove,
}: {
  release: Release;
  close: () => void;
  edit: () => void;
  remove: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  return (
    <Modal title={release.title} close={close} className="detail-modal">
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
    </Modal>
  );
}

export function ReleaseEditor({
  release,
  error,
  defaultFormat,
  close,
  save,
}: {
  release?: Release;
  error: string;
  defaultFormat: Format;
  close: () => void;
  save: (release: Release) => void;
}) {
  const [draft, setDraft] = useState<Release>(
    () =>
      release ?? {
        id: crypto.randomUUID(),
        title: "",
        credit: "",
        format: defaultFormat,
        date: localDay(new Date()),
        status: "In production",
        destination: "",
        notes: "",
        art: collectionOf(defaultFormat) === "Film" ? artworks[0] : artworks[1],
      },
  );
  function set<K extends keyof Release>(key: K, value: Release[K]) {
    setDraft((old) => ({ ...old, [key]: value }));
  }
  return (
    <Modal title={release ? "Edit release" : "New release"} close={close}>
      <div className="modal-heading">
        <h2>{release ? "Edit release" : "New release"}</h2>
        <CloseButton action={close} />
      </div>
      <form
        className="editor"
        onSubmit={(e) => {
          e.preventDefault();
          save({
            ...draft,
            title: draft.title.trim(),
            credit: draft.credit.trim(),
            destination: draft.destination.trim(),
            notes: draft.notes.trim(),
          });
        }}
      >
        <label>
          Release title
          <input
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
            maxLength={100}
            placeholder="Artist, director, or studio"
            value={draft.credit}
            onChange={(e) => set("credit", e.target.value)}
          />
        </label>
        <div className="form-grid">
          <label>
            Format
            <select
              value={draft.format}
              onChange={(e) => set("format", e.target.value as Format)}
            >
              {formats.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select
              value={draft.status}
              onChange={(e) => set("status", e.target.value as Status)}
            >
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-grid">
          <label>
            Release date
            <input
              required
              type="date"
              min="0001-01-01"
              max="9999-12-31"
              value={draft.date}
              onChange={(e) => set("date", e.target.value)}
            />
          </label>
          <label>
            Destination
            <input
              maxLength={120}
              placeholder="e.g. Bandcamp"
              value={draft.destination}
              onChange={(e) => set("destination", e.target.value)}
            />
          </label>
        </div>
        <fieldset>
          <legend>Cover artwork</legend>
          <div className="cover-options">
            {artworks.map((name) => (
              <button
                type="button"
                key={name}
                aria-label={`Use ${name.replaceAll("-", " ")} artwork`}
                aria-pressed={draft.art === name}
                onClick={() => set("art", name)}
              >
                <img src={artwork(name)} alt="" />
                {draft.art === name && <Check size={15} />}
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          Production notes
          <textarea
            maxLength={2400}
            rows={3}
            placeholder="What does the team need to know?"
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
          <button className="primary" type="submit">
            {release ? <Check size={16} /> : <Plus size={16} />}
            {release ? "Save changes" : "Create release"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ReleaseCalendar({
  releases,
  open,
}: {
  releases: Release[];
  open: (id: string) => void;
}) {
  const now = new Date();
  const [month, setMonth] = useState(
    new Date(now.getFullYear(), now.getMonth(), 1),
  );
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const blanks = (first.getDay() + 6) % 7;
  const monthReleases = releases
    .filter((r) => r.date.slice(0, 7) === localDay(month).slice(0, 7))
    .sort((a, b) => a.date.localeCompare(b.date));
  const change = (dir: number) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + dir, 1));
  return (
    <section className="calendar-panel">
      <div className="calendar-heading">
        <h2>
          {month.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </h2>
        <div>
          <button
            className="secondary"
            onClick={() =>
              setMonth(new Date(now.getFullYear(), now.getMonth(), 1))
            }
          >
            Today
          </button>
          <button
            className="icon-button"
            aria-label="Previous month"
            onClick={() => change(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="icon-button"
            aria-label="Next month"
            onClick={() => change(1)}
          >
            <ChevronRight size={18} />
          </button>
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
            return (
              <div className="day" key={i}>
                <span className={date === localDay(now) ? "today" : ""}>
                  {day}
                </span>
                {monthReleases
                  .filter((r) => r.date === date)
                  .map((r) => (
                    <button
                      className={`calendar-event ${statusClass(r.status)}`}
                      key={r.id}
                      onClick={() => open(r.id)}
                    >
                      {r.title}
                    </button>
                  ))}
              </div>
            );
          },
        )}
      </div>
      <div className="month-agenda">
        {monthReleases.length ? (
          monthReleases.map((r) => (
            <button key={r.id} onClick={() => open(r.id)}>
              <time>{parseDay(r.date).getDate()}</time>
              <img src={artwork(r.art)} alt="" />
              <span>
                <strong>{r.title}</strong>
                <small>
                  {r.format} · {r.status}
                </small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))
        ) : (
          <p>No releases this month.</p>
        )}
      </div>
    </section>
  );
}
