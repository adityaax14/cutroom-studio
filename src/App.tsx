import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  AudioLines,
  CalendarDays,
  Check,
  ChevronRight,
  Clapperboard,
  Download,
  FolderOpen,
  Film,
  Headphones,
  LayoutDashboard,
  LayoutGrid,
  List,
  Menu,
  PanelLeft,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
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
  statusClass,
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

import Timeline from "./Timeline";
import Promo from "./Promo";
import WaveField from "./WaveField";
import Soundtrack from "./Soundtrack";
import { artThemeStyle } from "./artDirection";
const Studio=lazy(()=>import("./Studio"));
const Copilot=lazy(()=>import("./Copilot"));
type Page = "Release tracker" | "Release calendar" | "Timeline" | "Studio" | "Music" | "Film";
type Period = "All releases" | "Upcoming" | "Past";
type CatalogView = "grid" | "list";
function tiltCard(e: React.PointerEvent<HTMLElement>, strength = 8) {
  if (e.pointerType !== "mouse") return;
  const rect = e.currentTarget.getBoundingClientRect();
  const px = (e.clientX - rect.left) / rect.width;
  const py = (e.clientY - rect.top) / rect.height;
  e.currentTarget.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
  e.currentTarget.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
  e.currentTarget.style.setProperty("--rx", `${((0.5 - py) * strength).toFixed(2)}deg`);
  e.currentTarget.style.setProperty("--ry", `${((px - 0.5) * strength * 1.15).toFixed(2)}deg`);
}
function resetCard(e: React.PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty("--rx", "0deg");
  e.currentTarget.style.setProperty("--ry", "0deg");
}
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
            ["Timeline", Film],
            ["Studio", Headphones],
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
    <Modal title="Filter releases" close={close} className="filter-modal studio-filter">
      <div className="modal-heading">
        <div>
          <span className="modal-kicker">CATALOG FILTERS</span>
          <h2>Filter releases</h2>
        </div>
        <CloseButton action={close} />
      </div>
      <form
        className="editor"
        onSubmit={(e) => {
          e.preventDefault();
          apply(draft);
        }}
      >
        <fieldset>
          <legend>Status</legend>
          <div className="pill-row">
            <button
              type="button"
              aria-pressed={draft.status === ""}
              onClick={() => setDraft({ ...draft, status: "" })}
            >
              All
            </button>
            {statuses.map((s) => (
              <button
                type="button"
                key={s}
                className={`status-pill ${statusClass(s)}`}
                aria-pressed={draft.status === s}
                onClick={() => setDraft({ ...draft, status: s })}
              >
                <i />
                {s}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Format</legend>
          <div className="pill-grid">
            <button
              type="button"
              aria-pressed={draft.format === ""}
              onClick={() => setDraft({ ...draft, format: "" })}
            >
              All formats
            </button>
            {availableFormats.map((f) => (
              <button
                type="button"
                key={f}
                aria-pressed={draft.format === f}
                onClick={() => setDraft({ ...draft, format: f })}
              >
                <FormatIcon format={f} size={13} />
                {f}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Sort order</legend>
          <div className="pill-grid two-col">
            {(
              [
                "Pipeline order",
                "Newest first",
                "Oldest first",
                "Title A–Z",
              ] as const
            ).map((s) => (
              <button
                type="button"
                key={s}
                aria-pressed={draft.sort === s}
                onClick={() => setDraft({ ...draft, sort: s })}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>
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

function ReleaseConsole({
  releases,
  selectedStatus,
  choose,
}: {
  releases: Release[];
  selectedStatus: Status | "" | null;
  choose: (status: Status | "") => void;
}) {
  const consoleRef = useRef<HTMLDivElement>(null);

  function selectStatus(status: Status | "") {
    choose(status);
    const panel = consoleRef.current;
    if (
      panel &&
      panel.getBoundingClientRect().bottom > window.innerHeight - 260
    ) {
      panel.scrollIntoView({ block: "start" });
    }
  }

  return (
    <div
      ref={consoleRef}
      className="metrics"
      role="group"
      aria-label="Filter catalog by status"
    >
      {(["", ...statuses] as const).map((status) => {
        const label = status || "Total releases";
        const variant = status ? statusClass(status) : "total";
        const count = status
          ? releases.filter((r) => r.status === status).length
          : releases.length;
        const digits = String(count).padStart(2, "0");
        return (
          <button
            className={`metric ${variant}`}
            key={label}
            onClick={() => selectStatus(status)}
            onPointerMove={(e) => tiltCard(e, 6)}
            onPointerLeave={resetCard}
            aria-label={`Show ${label.toLowerCase()}: ${count}`}
            aria-pressed={selectedStatus === status}
          >
            <span className="metric-label">{label}</span>
            <span className="counter" aria-hidden="true">
              {Array.from(digits, (digit, index) => (
                <span
                  className="flap"
                  key={`${digits.length - index}-${digit}`}
                >
                  {digit}
                </span>
              ))}
            </span>
            <img
              className="studio-prop"
              src={`${import.meta.env.BASE_URL}studio/${variant}.webp`}
              alt=""
              draggable={false}
            />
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
  const [view, setView] = useState<CatalogView>("grid");
  const [query, setQuery] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [overlay,setOverlay]=useState<"promo"|"launch"|"copilot"|null>(null);
  const [suggested,setSuggested]=useState<Partial<Release>>();
  const [studioId,setStudioId]=useState("");
  const [studioPlaying,setStudioPlaying]=useState(false);
  const [editor, setEditor] = useState<string | "new" | null>(null);
  const [message, setMessage] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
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
      if (document.querySelector("dialog[open]")) return;
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="j"){
        e.preventDefault();setOverlay("copilot");return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPage((p) => (["Release calendar","Timeline","Studio"].includes(p) ? "Release tracker" : p));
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
    setStudioPlaying(false);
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
    setSuggested(undefined);
    setSelected(next.id);
    if(next.status==="Released"&&editingRelease?.status!=="Released")setOverlay("launch");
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
    setOverlay(null);
  }
  function openPromo(id:string){
    setSelected(id);
    setOverlay("promo");
  }
  function openStudio(id: string) {
    setStudioId(id);
    dismiss();
    navigate("Studio");
  }
  function dismiss(){setOverlay(null);setSelected(null)}
  function reschedule(id:string,date:string) {
    let nextStatus: Status | undefined;
    const saved=persist(rows=>rows.map(r=>{
      if(r.id!==id)return r;
      if(r.status==="Released"&&date>today)nextStatus="Scheduled";
      else if(r.status==="Scheduled"&&date<today)nextStatus="In production";
      return nextStatus?{...r,date,status:nextStatus}:{...r,date};
    }));
    if(saved)setMessage(`Moved to ${displayDate(date)}${nextStatus?` · ${nextStatus}`:""}`);
    return saved;
  }
  const term = query.trim().toLocaleLowerCase();
  const filtered = scope
    .filter(
      (r) =>
        (period === "All releases" ||
          (period === "Upcoming"
            ? r.date >= today && r.status !== "Released"
            : r.date < today || r.status === "Released")) &&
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
      const aPast = a.date < today || a.status === "Released",
        bPast = b.date < today || b.status === "Released";
      return aPast === bPast
        ? aPast
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date)
        : Number(aPast) - Number(bPast);
    });
  const nav = { page, navigate, releases, download };
  const pageTitle =
    page === "Music" || page === "Film" ? `${page} library` : page;
  const emptyCatalog = !filtered.length && (
    <div className={`empty-state ${view === "grid" ? "deck-empty" : ""}`}>
      <FolderOpen size={26} />
      <h3>{scope.length ? "No matching releases" : "Your catalog is ready"}</h3>
      <p>
        {scope.length
          ? "Try a different search or clear the filters."
          : "Add a release to start tracking it here."}
      </p>
      <button
        className="secondary"
        onClick={scope.length ? clearFilters : () => setEditor("new")}
      >
        {scope.length ? "Clear all filters" : "Add a release"}
      </button>
    </div>
  );
  const showWaveBg =
    page === "Release tracker" || page === "Music" || page === "Film";
  const sceneClass =
    page === "Release calendar"
      ? "scene-calendar"
      : page === "Timeline"
        ? "scene-timeline"
        : page === "Studio"
          ? "scene-studio"
          : "scene-wave";
  return (
    <div className={`app-shell ${sceneClass}`}>
      {showWaveBg ? (
        <WaveField />
      ) : (
        <div className={`scene-backdrop ${sceneClass}`} aria-hidden="true" />
      )}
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
          <Soundtrack suppressed={page === "Studio" || studioPlaying} />
          <button className="copilot-trigger" onClick={()=>setOverlay("copilot")}><Sparkles size={15}/>Copilot</button>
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
                    : page==="Timeline"?"Drag a frame to move its release date."
                    : page==="Studio"?"Inspect a release in 3D and audition a mix."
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
            <ReleaseCalendar
              releases={releases}
              open={open}
              promo={openPromo}
              createForDate={(date) => {
                setSuggested({ date });
                setEditor("new");
              }}
            />
          ) : page==="Timeline"?(
            <Timeline releases={releases} open={open} move={reschedule}/>
          ):page==="Studio"?(
            <Suspense fallback={<p role="status">Loading studio…</p>}>
            <Studio releases={releases} id={studioId} select={setStudioId} playing={studioPlaying} setPlaying={setStudioPlaying} covered={!!(selected||overlay||editor||navOpen)} open={open} promo={openPromo} timeline={()=>navigate("Timeline")}/>
            </Suspense>
          ) : (
            <>
              <Spotlight key={page} releases={scope} open={open} promo={openPromo} />
              <ReleaseConsole
                releases={scope}
                selectedStatus={
                  period === "All releases" && !term && !filters.format
                    ? filters.status
                    : null
                }
                choose={(status) => {
                  setFilters({ ...emptyFilters, status });
                  setPeriod("All releases");
                  setQuery("");
                }}
              />
              <section className="catalog" aria-labelledby="catalog-title">
                <div className="catalog-heading">
                  <div className="catalog-title">
                    <h2 id="catalog-title">Release catalog</h2>
                    <span>{filtered.length}</span>
                  </div>
                  <div className="catalog-tools">
                    <label className="search-input">
                      <Search size={15} />
                      <input
                        id="catalog-search"
                        name="search"
                        ref={searchRef}
                        type="search"
                        aria-label="Search releases"
                        placeholder="Search releases..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape" && query) {
                            e.stopPropagation();
                            setQuery("");
                          }
                        }}
                      />
                    </label>
                    <button
                      className={`secondary filter-button ${filterCount ? "has-filter" : ""}`}
                      onClick={() => setFilterOpen(true)}
                    >
                      <SlidersHorizontal size={14} />
                      Filters{filterCount > 0 && <b>{filterCount}</b>}
                    </button>
                    <div className="view-toggle" role="group" aria-label="Catalog layout">
                      <button
                        type="button"
                        aria-label="3D cards view"
                        aria-pressed={view === "grid"}
                        onClick={() => setView("grid")}
                      >
                        <LayoutGrid size={14} />
                        <span>3D</span>
                      </button>
                      <button
                        type="button"
                        aria-label="List view"
                        aria-pressed={view === "list"}
                        onClick={() => setView("list")}
                      >
                        <List size={14} />
                        <span>List</span>
                      </button>
                    </div>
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
                {view === "grid" ? (
                  <div className="catalog-deck">
                    {filtered.map((r) => {
                      const isFilm = collectionOf(r.format) === "Film";
                      return (
                        <article
                          className={`release-card ${isFilm ? "is-film" : "is-music"}`}
                          key={r.id}
                          style={artThemeStyle(r.art)}
                          onPointerMove={(e) => tiltCard(e, 8.5)}
                          onPointerLeave={resetCard}
                        >
                          <div className="card-stage">
                            <div className="card-wave-glow" aria-hidden="true" />
                            {!isFilm && (
                              <div className="card-vinyl" aria-hidden="true">
                                <span style={{ backgroundImage: `url(${artwork(r.art)})` }} />
                              </div>
                            )}
                            <div className="card-cover">
                              <img
                                src={artwork(r.art)}
                                className={`art-${r.art}`}
                                width={400}
                                height={400}
                                alt=""
                                loading="lazy"
                              />
                            </div>
                            <div className="card-stage-top">
                              <span className="card-format">
                                <FormatIcon format={r.format} size={13} />
                                {r.format}
                              </span>
                              <Badge status={r.status} />
                            </div>
                          </div>
                          <div className="card-body">
                            <h3>
                              <button
                                type="button"
                                className="card-hit"
                                onClick={() => open(r.id)}
                              >
                                {r.title}
                              </button>
                            </h3>
                            <p className="card-credit">
                              {r.credit || "Studio release"}
                              {r.destination ? ` · ${r.destination}` : ""}
                            </p>
                            {r.notes && <p className="card-notes">{r.notes}</p>}
                          </div>
                          <div className="card-footer">
                            <time dateTime={r.date}>{displayDate(r.date)}</time>
                            <div className="card-quick">
                              <button
                                type="button"
                                className="card-chip"
                                aria-label={`Make promo for ${r.title}`}
                                onClick={() => openPromo(r.id)}
                              >
                                <Film size={12} />
                                Promo
                              </button>
                              <button
                                type="button"
                                className="card-chip"
                                aria-label={`Open ${r.title} in 3D studio`}
                                onClick={() => openStudio(r.id)}
                              >
                                <Headphones size={12} />
                                3D
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                    {emptyCatalog}
                  </div>
                ) : (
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
                        style={artThemeStyle(r.art)}
                        onPointerMove={(e) => {
                          if (e.pointerType !== "mouse") return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          e.currentTarget.style.setProperty(
                            "--mx",
                            `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`,
                          );
                        }}
                        onClick={() => open(r.id)}
                        aria-label={`Open ${r.title}, ${r.format}, ${displayDate(r.date)}, ${r.status}`}
                      >
                        <span className="release-identity">
                          <img
                            src={artwork(r.art)}
                            className={`thumb art-${r.art}`}
                            width={44}
                            height={44}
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
                    {emptyCatalog}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
      {overlay==="copilot"&&<Suspense fallback={<p className="toast visible">Loading copilot…</p>}>
        <Copilot releases={releases} current={selectedRelease} close={()=>setOverlay(null)} open={open}
          draft={(fields,id)=>{setSuggested(fields);setEditor(id||"new");setOverlay(null);}}/>
      </Suspense>}
      {selectedRelease&&(overlay==="promo"||overlay==="launch")&&(
        <Promo release={selectedRelease} launch={overlay==="launch"} back={()=>setOverlay(null)} close={dismiss}/>
      )}
      {selectedRelease && editor === null && !overlay && (
        <ReleaseDetails
          key={selectedRelease.id}
          release={selectedRelease}
          close={() => setSelected(null)}
          edit={() => setEditor(selectedRelease.id)}
          remove={remove}
          promo={()=>setOverlay("promo")}
          studio={()=>{setStudioId(selectedRelease.id);dismiss();navigate("Studio")}}
          copilot={()=>setOverlay("copilot")}
        />
      )}
      {editor !== null && (editor === "new" || editingRelease) && (
        <ReleaseEditor
          release={editingRelease?{...editingRelease,...suggested}:undefined}
          suggested={suggested}
          error={storageError}
          defaultFormat={page === "Music" ? "Single" : "Short film"}
          close={() => {setEditor(null);setSuggested(undefined)}}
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
