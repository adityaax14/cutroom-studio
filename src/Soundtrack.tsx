import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Disc3, Volume2, VolumeX } from "lucide-react";

type TrackId = "doomsday" | "pulse";
const soundKey = "cutroom.soundtrack.v1";
const trackKey = "cutroom.soundtrack.track.v1";

function readPref(key: string, fallback: string) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writePref(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Ignore storage failures in restricted contexts. */
  }
}

// Melancholic D-minor / F-major cinematic progression inspired by slow end-of-world scores.
const progression: { pad: number[]; motif: { delay: number; freq: number; dur: number }[] }[] = [
  {
    pad: [73.42, 146.83, 174.61, 220.0, 261.63, 329.63], // Dm9
    motif: [
      { delay: 0.15, freq: 440.0, dur: 1.9 },
      { delay: 1.35, freq: 349.23, dur: 1.6 },
      { delay: 2.55, freq: 329.63, dur: 1.8 },
    ],
  },
  {
    pad: [98.0, 146.83, 196.0, 233.08, 293.66, 349.23], // Gm7
    motif: [
      { delay: 0.2, freq: 392.0, dur: 1.8 },
      { delay: 1.5, freq: 349.23, dur: 1.5 },
      { delay: 2.75, freq: 293.66, dur: 1.9 },
    ],
  },
  {
    pad: [116.54, 174.61, 233.08, 293.66, 349.23, 440.0], // Bbmaj7
    motif: [
      { delay: 0.18, freq: 523.25, dur: 1.9 },
      { delay: 1.45, freq: 440.0, dur: 1.6 },
      { delay: 2.65, freq: 349.23, dur: 1.9 },
    ],
  },
  {
    pad: [110.0, 164.81, 220.0, 277.18, 329.63, 392.0], // A7sus -> A7
    motif: [
      { delay: 0.2, freq: 329.63, dur: 1.7 },
      { delay: 1.45, freq: 293.66, dur: 1.6 },
      { delay: 2.65, freq: 277.18, dur: 2.0 },
    ],
  },
];

function createReverbImpulse(ctx: AudioContext) {
  const seconds = 2.6;
  const length = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const decay = Math.pow(1 - i / length, 2.35);
      const white = Math.random() * 2 - 1;
      lp = lp * 0.82 + white * 0.18;
      data[i] = lp * decay;
    }
  }
  return impulse;
}

class DoomsdaySynth {
  ctx: AudioContext;
  master: GainNode;
  bus: GainNode;
  timer = 0;
  step = 0;
  disposed = false;
  activeNodes = new Set<AudioScheduledSourceNode>();

  constructor() {
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.setValueAtTime(0.0, this.ctx.currentTime);

    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 980;
    filter.Q.value = 0.65;

    const convolver = this.ctx.createConvolver();
    convolver.buffer = createReverbImpulse(this.ctx);

    const dry = this.ctx.createGain();
    dry.gain.value = 0.56;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.52;

    this.bus = this.ctx.createGain();
    this.bus.gain.value = 0.85;
    this.bus.connect(filter);
    filter.connect(dry);
    filter.connect(convolver);
    convolver.connect(wet);
    dry.connect(comp);
    wet.connect(comp);
    comp.connect(this.master);
    this.master.connect(this.ctx.destination);
  }

  scheduleBar = () => {
    if (this.disposed || this.ctx.state !== "running") return;
    const chord = progression[this.step % progression.length];
    this.step++;
    const now = this.ctx.currentTime + 0.08;
    const barDur = 3.85;

    chord.pad.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(idx % 2 === 0 ? -5 : 5, now);

      const peak = idx === 0 ? 0.14 : 0.055;
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.exponentialRampToValueAtTime(peak, now + 1.15);
      voiceGain.gain.setValueAtTime(peak, now + barDur - 1.1);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + barDur + 0.45);

      osc.connect(voiceGain);
      voiceGain.connect(this.bus);
      osc.start(now);
      osc.stop(now + barDur + 0.5);
      this.activeNodes.add(osc);
      osc.onended = () => this.activeNodes.delete(osc);
    });

    chord.motif.forEach(({ delay, freq, dur }) => {
      const t = now + delay;
      const osc = this.ctx.createOscillator();
      const harmonic = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      harmonic.type = "triangle";
      harmonic.frequency.setValueAtTime(freq * 2, t);

      const harmGain = this.ctx.createGain();
      harmGain.gain.setValueAtTime(0.18, t);
      harmGain.gain.exponentialRampToValueAtTime(0.01, t + 0.35);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(g);
      harmonic.connect(harmGain);
      harmGain.connect(g);
      g.connect(this.bus);

      osc.start(t);
      harmonic.start(t);
      osc.stop(t + dur + 0.08);
      harmonic.stop(t + dur + 0.08);
      this.activeNodes.add(osc);
      this.activeNodes.add(harmonic);
      osc.onended = () => this.activeNodes.delete(osc);
      harmonic.onended = () => this.activeNodes.delete(harmonic);
    });
  };

  async start() {
    if (this.disposed) return false;
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    if (this.disposed || this.ctx.state !== "running") return false;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0.42, now + 0.8);
    if (!this.timer) {
      this.scheduleBar();
      this.timer = window.setInterval(this.scheduleBar, 3800);
    }
    return true;
  }

  dispose() {
    this.disposed = true;
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = 0;
    }
    try {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(0, now);
      this.master.disconnect();
    } catch {
      /* Already disconnected */
    }
    this.activeNodes.forEach((n) => {
      try {
        n.stop();
        n.disconnect();
      } catch {
        /* Already stopped */
      }
    });
    this.activeNodes.clear();
    void this.ctx.close().catch(() => {});
  }
}

export default function Soundtrack({ suppressed }: { suppressed: boolean }) {
  const [enabled, setEnabled] = useState(() => readPref(soundKey, "on") !== "off");
  const [track, setTrack] = useState<TrackId>(() =>
    readPref(trackKey, "doomsday") === "pulse" ? "pulse" : "doomsday",
  );
  const [active, setActive] = useState(false);
  const [waitingGesture, setWaitingGesture] = useState(false);
  const synthRef = useRef<DoomsdaySynth | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  const shouldPlay = enabled && !suppressed;

  function killAllAudio() {
    if (synthRef.current) {
      synthRef.current.dispose();
      synthRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setActive(false);
  }

  useEffect(() => {
    let cancelled = false;
    let gestureCleanup: (() => void) | undefined;

    async function begin() {
      if (cancelled || !shouldPlay) return false;
      if (track === "doomsday") {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }
        if (!synthRef.current || synthRef.current.disposed) {
          synthRef.current = new DoomsdaySynth();
        }
        try {
          const ok = await synthRef.current.start();
          if (!cancelled && ok) {
            setActive(true);
            setWaitingGesture(false);
            return true;
          }
        } catch {
          /* Browser blocked autoplay prior to gesture */
        }
      } else {
        if (synthRef.current) {
          synthRef.current.dispose();
          synthRef.current = null;
        }
        if (!audioRef.current) {
          const el = new Audio(import.meta.env.BASE_URL + "studio/pulse.mp3");
          el.loop = true;
          el.volume = 0.34;
          audioRef.current = el;
        }
        try {
          await audioRef.current.play();
          if (!cancelled) {
            setActive(true);
            setWaitingGesture(false);
            return true;
          }
        } catch {
          /* Browser blocked autoplay prior to gesture */
        }
      }
      if (!cancelled) {
        setActive(false);
        setWaitingGesture(true);
      }
      return false;
    }

    if (!shouldPlay) {
      killAllAudio();
      setWaitingGesture(false);
      return;
    }

    void begin().then((started) => {
      if (cancelled || started) return;
      let unlocking = false;
      const unlock = (e: Event) => {
        if (unlocking) return;
        if (pillRef.current && e.target instanceof Node && pillRef.current.contains(e.target)) {
          return;
        }
        unlocking = true;
        void begin().then((ok) => {
          unlocking = false;
          if (ok) cleanup();
        });
      };
      const cleanup = () => {
        window.removeEventListener("pointerdown", unlock, true);
        window.removeEventListener("click", unlock, true);
        window.removeEventListener("keydown", unlock, true);
      };
      gestureCleanup = cleanup;
      window.addEventListener("pointerdown", unlock, true);
      window.addEventListener("click", unlock, true);
      window.addEventListener("keydown", unlock, true);
    });

    return () => {
      cancelled = true;
      gestureCleanup?.();
      killAllAudio();
    };
  }, [shouldPlay, track]);

  useEffect(() => {
    return () => {
      killAllAudio();
      if (audioRef.current) {
        audioRef.current.src = "";
        audioRef.current = null;
      }
    };
  }, []);

  function toggleEnabled(e: MouseEvent) {
    e.stopPropagation();
    const next = !enabled;
    if (!next) {
      killAllAudio();
      setWaitingGesture(false);
    }
    setEnabled(next);
    writePref(soundKey, next ? "on" : "off");
  }

  function cycleTrack(e: MouseEvent) {
    e.stopPropagation();
    const next: TrackId = track === "doomsday" ? "pulse" : "doomsday";
    killAllAudio();
    setTrack(next);
    writePref(trackKey, next);
    if (!enabled) {
      setEnabled(true);
      writePref(soundKey, "on");
    }
  }

  const label =
    track === "doomsday" ? "End of the World · Doomsday" : "Pulse · Studio Mix";

  return (
    <div
      ref={pillRef}
      className={`soundtrack-pill ${active ? "is-playing" : ""} ${!enabled ? "is-off" : ""}`}
    >
      <button
        type="button"
        className="soundtrack-track"
        onClick={cycleTrack}
        title={`Switch soundtrack (currently ${label})`}
        aria-label={`Current soundtrack: ${label}. Click to switch track.`}
      >
        <span className="eq-bars" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <Disc3 size={13} className="track-disc" />
        <span className="track-name">
          {suppressed
            ? "Studio active"
            : !enabled
              ? "Music muted"
              : waitingGesture
                ? "End of the World · Tap to play"
                : label}
        </span>
      </button>
      <button
        type="button"
        className="soundtrack-toggle"
        onClick={toggleEnabled}
        aria-pressed={!enabled}
        aria-label={enabled ? "Turn off background music" : "Turn on background music"}
      >
        {enabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
        <span>{enabled ? "Turn off" : "Music on"}</span>
      </button>
    </div>
  );
}
