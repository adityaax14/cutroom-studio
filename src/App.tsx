import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronRight,
  CircleCheck,
  Clapperboard,
  Download,
  FolderOpen,
  Layers3,
  LayoutDashboard,
  Menu,
  PanelLeft,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  artwork,
  collectionOf,
  displayDate,
  exportCsv,
  formats,
  initialCatalog,
  localDay,
  readCatalog,
  statuses,
  storageKey,
  type Format,
  type Release,
  type Status,
} from "./catalog";
import {
  Badge,
  CloseButton,
  FormatIcon,
  Modal,
  ReleaseCalendar,
  ReleaseDetails,
  ReleaseEditor,
  Spotlight,
} from "./components";

type Page = "Release tracker" | "Release calendar" | "Music" | "Film";
type Period = "All releases" | "Upcoming" | "Past";
type Filters = {
  status: Status | "";
  format: Format | "";
  sort: "Pipeline order" | "Newest first" | "Oldest first" | "Title A–Z";
};
const emptyFilters: Filters = {
  status: "",
  format: "",
  sort: "Pipeline order",
};
const periods: Period[] = ["All releases", "Upcoming", "Past"];

function NavContent({
  page,
  navigate,
  releases,
  download,
}: {
  page: Page;
  navigate: (page: Page) => void;
  releases: Release[];
  download: () => void;
}) {
  return (
    <>
      <a
        className="brand"
        href="#tracker"
        onClick={(e) => {
          e.preventDefault();
          navigate("Release tracker");
        }}
        aria-label="Cutroom home"
      >
        <img src={import.meta.env.BASE_URL + "favicon.svg"} alt="" />
        <span>
          Cutroom<span className="brand-period">.</span>
        </span>
      </a>
      <nav aria-label="Studio navigation">
        <div className="nav-label">Workspace</div>
        {(
          [
            ["Release tracker", LayoutDashboard],
            ["Release calendar", CalendarDays],
          ] as const
        ).map(([name, Icon]) => (
          <button
            className={`nav-item ${page === name ? "active" : ""}`}
            key={name}
            aria-current={page === name ? "page" : undefined}
            onClick={() => navigate(name)}
          >
            <Icon size={17} />
            {name}
          </button>
        ))}
        <div className="nav-label library-label">Library</div>
        {(
          [
            ["Music", AudioLines],
            ["Film", Clapperboard],
          ] as const
        ).map(([name, Icon]) => (
          <button
            className={`nav-item ${page === name ? "active" : ""}`}
            key={name}
            aria-current={page === name ? "page" : undefined}
            onClick={() => navigate(name)}
          >
            <Icon size={17} />
            {name}
            <span className="nav-count">
              {releases.filter((r) => collectionOf(r.format) === name).length}
            </span>
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button className="export-button" onClick={download}>
          <Download size={16} />
          Export catalog
        </button>
        <div className="studio-id">
          <span className="studio-avatar">CS</span>
          <div>
            <strong>Cutroom Studio</strong>
            <small>
              <i />
              Local workspace
            </small>
          </div>
        </div>
      </div>
    </>
  );
}

function FilterDialog({
  filters,
  availableFormats,
  close,
  apply,
}: {
  filters: Filters;
  availableFormats: Format[];
  close: () => void;
  apply: (f: Filters) => void;
}) {
  const [draft, setDraft] = useState(filters);
  return (
    <Modal title="Filter releases" close={close} className="filter-modal">
      <div className="modal-heading">
        <h2>Filter releases</h2>
        <CloseButton action={close} />
      </div>
      <form
        className="editor"
        onSubmit={(e) => {
          e.preventDefault();
          apply(draft);
        }}
      >
        <label>
          Status
          <select
            value={draft.status}
            onChange={(e) =>
              setDraft({
                ...draft,
                status: e.target.value as Filters["status"],
              })
            }
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Format
          <select
            value={draft.format}
            onChange={(e) =>
              setDraft({
                ...draft,
                format: e.target.value as Filters["format"],
              })
            }
          >
            <option value="">All formats</option>
            {availableFormats.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label>
          Sort by
          <select
            value={draft.sort}
            onChange={(e) =>
              setDraft({ ...draft, sort: e.target.value as Filters["sort"] })
            }
          >
            {[
              "Pipeline order",
              "Newest first",
              "Oldest first",
              "Title A–Z",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <div className="form-actions">
          <button
            type="button"
            className="text-button"
            onClick={() => setDraft(emptyFilters)}
          >
            Reset filters
          </button>
          <button className="primary" type="submit">
            <Check size={16} />
            Apply filters
          </button>
        </div>
      </form>
    </Modal>
  );
}

function MetricCards({
  releases,
  choose,
}: {
  releases: Release[];
  choose: (status: Status | "") => void;
}) {
  const stats = [
    {
      label: "Total releases",
      status: "" as const,
      cls: "total",
      Icon: Layers3,
    },
    {
      label: "In production",
      status: "In production" as const,
      cls: "production",
      Icon: AudioLines,
    },
    {
      label: "Scheduled",
      status: "Scheduled" as const,
      cls: "scheduled",
      Icon: CalendarClock,
    },
    {
      label: "Released",
      status: "Released" as const,
      cls: "released",
      Icon: CircleCheck,
    },
  ];
  return (
    <div className="metrics">
      {stats.map(({ label, status, cls, Icon }) => {
        const count = status
          ? releases.filter((r) => r.status === status).length
          : releases.length;
        return (
          <button
            className={`metric ${cls}`}
            key={label}
            onClick={() => choose(status)}
            aria-label={`Show ${label.toLowerCase()}: ${count}`}
          >
            <span className="metric-label">
              <span className="metric-icon">
                <Icon size={15} />
              </span>
              {label}
            </span>
            <span className="metric-bottom">
              <strong>{String(count).padStart(2, "0")}</strong>
              <span className="meter" aria-hidden="true">
                {Array.from({ length: 14 }, (_, i) => (
                  <i
                    className={
                      i < Math.ceil((count / Math.max(1, releases.length)) * 14)
                        ? "lit"
                        : ""
                    }
                    key={i}
                  />
                ))}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function App() {
  const [initial] = useState(initialCatalog);
  const [releases, setReleases] = useState(initial.releases);
  const [storageError, setStorageError] = useState(initial.error);
  const [page, setPage] = useState<Page>("Release tracker");
  const [period, setPeriod] = useState<Period>("All releases");
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [query, setQuery] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [editor, setEditor] = useState<string | "new" | null>(null);
  const [message, setMessage] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const catalogRef = useRef<HTMLElement>(null);
  const today = localDay(new Date());
  const scope = releases.filter(
    (r) =>
      (page !== "Music" && page !== "Film") || collectionOf(r.format) === page,
  );
  const selectedRelease = releases.find((r) => r.id === selected);
  const editingRelease = releases.find((r) => r.id === editor);
  const filterCount =
    Number(!!filters.status) +
    Number(!!filters.format) +
    Number(filters.sort !== "Pipeline order");

  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === storageKey || e.key === null) {
        const latest = initialCatalog();
        setReleases(latest.releases);
        setStorageError(latest.error);
        setEditor((active) =>
          active &&
          active !== "new" &&
          !latest.releases.some((r) => r.id === active)
            ? null
            : active,
        );
        setSelected((active) =>
          latest.releases.some((r) => r.id === active) ? active : null,
        );
      }
    }
    function keyboard(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        setPage((p) => (p === "Release calendar" ? "Release tracker" : p));
        requestAnimationFrame(() => searchRef.current?.focus());
      }
    }
    window.addEventListener("storage", sync);
    window.addEventListener("keydown", keyboard);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("keydown", keyboard);
    };
  }, []);
  useEffect(() => {
    if (message) {
      const id = window.setTimeout(() => setMessage(""), 3500);
      return () => clearTimeout(id);
    }
  }, [message]);
  useEffect(() => {
    document.title = `Cutroom — ${page}`;
  }, [page]);
  function clearFilters() {
    setQuery("");
    setPeriod("All releases");
    setFilters(emptyFilters);
  }
  function navigate(to: Page) {
    setPage(to);
    clearFilters();
    setNavOpen(false);
    window.scrollTo({ top: 0 });
  }
  function persist(update: (current: Release[]) => Release[]) {
    try {
      const latest = update(readCatalog());
      localStorage.setItem(storageKey, JSON.stringify(latest));
      setReleases(latest);
      setStorageError("");
      return true;
    } catch {
      setStorageError(
        "Couldn’t save to this device. Check browser storage and try again.",
      );
      return false;
    }
  }
  function save(next: Release) {
    const isNew = editor === "new";
    if (
      !persist((current) =>
        isNew
          ? [...current, next]
          : current.map((r) => (r.id === next.id ? next : r)),
      )
    )
      return;
    setEditor(null);
    setSelected(next.id);
    setMessage(isNew ? "Release added to your catalog" : "Release updated");
  }
  function remove() {
    if (!persist((current) => current.filter((r) => r.id !== selected))) return;
    setSelected(null);
    setMessage("Release deleted");
  }
  function download() {
    exportCsv(releases);
    setNavOpen(false);
    setMessage("Catalog exported as CSV");
  }
  function open(id: string) {
    setSelected(id);
  }
  const term = query.trim().toLocaleLowerCase();
  const filtered = scope
    .filter(
      (r) =>
        (period === "All releases" ||
          (period === "Upcoming" ? r.date >= today : r.date < today)) &&
        (!filters.status || r.status === filters.status) &&
        (!filters.format || r.format === filters.format) &&
        (!term ||
          [r.title, r.credit, r.format, r.status, r.destination].some((s) =>
            s.toLocaleLowerCase().includes(term),
          )),
    )
    .sort((a, b) => {
      if (filters.sort === "Title A–Z") return a.title.localeCompare(b.title);
      if (filters.sort === "Newest first") return b.date.localeCompare(a.date);
      if (filters.sort === "Oldest first") return a.date.localeCompare(b.date);
      const aPast = a.date < today,
        bPast = b.date < today;
      return aPast === bPast
        ? aPast
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date)
        : Number(aPast) - Number(bPast);
    });
  const nav = { page, navigate, releases, download };
  const pageTitle =
    page === "Music" || page === "Film" ? `${page} library` : page;
  return (
    <div className="app-shell">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <NavContent {...nav} />
      </aside>
      {navOpen && (
        <Modal
          title="Workspace menu"
          close={() => setNavOpen(false)}
          className="mobile-nav"
        >
          <CloseButton action={() => setNavOpen(false)} />
          <NavContent {...nav} />
        </Modal>
      )}
      <div className="main-shell">
        <header className="topbar">
          <button
            className="menu-toggle icon-button"
            aria-label="Open workspace menu"
            onClick={() => setNavOpen(true)}
          >
            <Menu size={20} />
          </button>
          <a
            className="mobile-brand"
            href="#tracker"
            onClick={(e) => {
              e.preventDefault();
              navigate("Release tracker");
            }}
            aria-label="Cutroom home"
          >
            <img src={import.meta.env.BASE_URL + "favicon.svg"} alt="" />
            Cutroom<span>.</span>
          </a>
          <div className="breadcrumb">
            <PanelLeft size={15} />
            <span>Workspace</span>
            <b>/</b>
            <strong>{pageTitle}</strong>
          </div>
          <time className="top-date" dateTime={today}>
            <CalendarDays size={14} />
            {new Date().toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </time>
        </header>
        <main id="main">
          <div className="page-heading">
            <div>
              <h1>{pageTitle}</h1>
              <p>
                {page === "Release tracker"
                  ? "Your studio’s film and music releases, all in one place."
                  : page === "Release calendar"
                    ? "A month-by-month view of your release schedule."
                    : `All your ${page.toLowerCase()} releases, from production to premiere.`}
              </p>
            </div>
            <button
              className="primary add-release"
              onClick={() => setEditor("new")}
            >
              <Plus size={17} />
              New release
            </button>
          </div>
          {storageError && (
            <p className="storage-error" role="alert">
              {storageError}
            </p>
          )}
          {page === "Release calendar" ? (
            <ReleaseCalendar releases={releases} open={open} />
          ) : (
            <>
              <Spotlight key={page} releases={scope} open={open} />
              <MetricCards
                releases={scope}
                choose={(status) => {
                  setFilters({ ...emptyFilters, status });
                  setPeriod("All releases");
                  setQuery("");
                  catalogRef.current?.scrollIntoView({
                    block: "start",
                    behavior: "instant",
                  });
                }}
              />
              <section
                className="catalog"
                ref={catalogRef}
                aria-labelledby="catalog-title"
              >
                <div className="catalog-heading">
                  <div className="catalog-title">
                    <h2 id="catalog-title">Release catalog</h2>
                    <span>{filtered.length}</span>
                  </div>
                  <div className="catalog-tools">
                    <label className="search-input">
                      <Search size={15} />
                      <input
                        ref={searchRef}
                        type="search"
                        aria-label="Search releases"
                        placeholder="Search releases..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                    </label>
                    <button
                      className={`secondary filter-button ${filterCount ? "has-filter" : ""}`}
                      onClick={() => setFilterOpen(true)}
                    >
                      <SlidersHorizontal size={14} />
                      Filters{filterCount > 0 && <b>{filterCount}</b>}
                    </button>
                  </div>
                </div>
                <div className="period-tabs" aria-label="Release period">
                  {periods.map((p) => (
                    <button
                      key={p}
                      className={period === p ? "selected" : ""}
                      aria-pressed={period === p}
                      onClick={() => setPeriod(p)}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                {!!filterCount && (
                  <div className="applied-filters">
                    {[
                      filters.status,
                      filters.format,
                      filters.sort !== "Pipeline order" && filters.sort,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    <button
                      onClick={() => setFilters(emptyFilters)}
                      aria-label="Clear applied filters"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}
                <div className="catalog-table">
                  <div className="table-head release-grid" aria-hidden="true">
                    <span>Release name</span>
                    <span>Format</span>
                    <span>Release date</span>
                    <span>Status</span>
                    <span />
                  </div>
                  {filtered.map((r) => (
                    <button
                      className="release-row release-grid"
                      key={r.id}
                      onClick={() => open(r.id)}
                      aria-label={`Open ${r.title}, ${r.format}, ${displayDate(r.date)}, ${r.status}`}
                    >
                      <span className="release-identity">
                        <img
                          src={artwork(r.art)}
                          className={`thumb art-${r.art}`}
                          alt=""
                          loading="lazy"
                        />
                        <span className="release-text">
                          <strong>{r.title}</strong>
                          <small>{r.credit || "Studio release"}</small>
                        </span>
                      </span>
                      <span className="format">
                        <FormatIcon format={r.format} />
                        {r.format}
                      </span>
                      <time className="row-date" dateTime={r.date}>
                        {displayDate(r.date)}
                      </time>
                      <span className="row-status">
                        <Badge status={r.status} />
                      </span>
                      <ChevronRight className="row-arrow" size={16} />
                    </button>
                  ))}
                  {!filtered.length && (
                    <div className="empty-state">
                      <FolderOpen size={26} />
                      <h3>
                        {scope.length
                          ? "No matching releases"
                          : "Your catalog is ready"}
                      </h3>
                      <p>
                        {scope.length
                          ? "Try a different search or clear the filters."
                          : "Add a release to start tracking it here."}
                      </p>
                      <button
                        className="secondary"
                        onClick={
                          scope.length ? clearFilters : () => setEditor("new")
                        }
                      >
                        {scope.length ? "Clear all filters" : "Add a release"}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </main>
      </div>
      {selectedRelease && editor === null && (
        <ReleaseDetails
          key={selectedRelease.id}
          release={selectedRelease}
          close={() => setSelected(null)}
          edit={() => setEditor(selectedRelease.id)}
          remove={remove}
        />
      )}
      {editor !== null && (editor === "new" || editingRelease) && (
        <ReleaseEditor
          release={editingRelease}
          error={storageError}
          defaultFormat={page === "Music" ? "Single" : "Short film"}
          close={() => setEditor(null)}
          save={save}
        />
      )}
      {filterOpen && (
        <FilterDialog
          filters={filters}
          availableFormats={formats.filter(
            (f) =>
              (page !== "Music" && page !== "Film") || collectionOf(f) === page,
          )}
          close={() => setFilterOpen(false)}
          apply={(f) => {
            setFilters(f);
            setFilterOpen(false);
          }}
        />
      )}
      <div
        className={`toast ${message ? "visible" : ""}`}
        role="status"
        aria-live="polite"
      >
        {message && (
          <>
            <Check size={15} />
            {message}
          </>
        )}
      </div>
    </div>
  );
}
