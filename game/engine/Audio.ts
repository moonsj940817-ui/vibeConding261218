/**
 * Web Audio 기반 사운드 (PRD 2, 7). 효과음과 BGM을 모두 실시간 합성한다 (외부 에셋 없음).
 * 브라우저 정책상 사용자 입력 이후에만 소리가 나므로, 첫 키/클릭에서 AudioContext를 깨운다.
 */

export type Sfx =
  | "shot"
  | "bomb"
  | "boom"
  | "pop"
  | "hit"
  | "bigBoom"
  | "death"
  | "extend"
  | "bonus"
  | "clear"
  | "gameover";

export interface AudioSettings {
  /** 0~100 */
  volume: number;
  sfx: boolean;
  bgm: boolean;
}

// ── 음표 ─────────────────────────────────────────
const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "A4", "F#5" → 주파수. "."은 쉼표(null) */
function freq(token: string): number | null {
  const m = /^([A-G])(#?)(\d)$/.exec(token);
  if (!m) return null;
  const midi = 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

/** 공백으로 구분한 음표열을 16분음표 32칸으로 */
function seq(s: string): (number | null)[] {
  const steps = s.trim().split(/\s+/).map(freq);
  return Array.from({ length: 32 }, (_, i) => steps[i] ?? null);
}

interface Track {
  bpm: number;
  lead: (number | null)[];
  bass: (number | null)[];
}

/** 스테이지별 BGM (오리지널 2마디 루프) */
const TRACKS: Track[] = [
  {
    bpm: 140,
    lead: seq("A4 . C5 . E5 . A5 . G5 . E5 . C5 . D5 . E5 . . . C5 . A4 . G4 . A4 . . . . ."),
    bass: seq("A2 . A3 . A2 . A3 . F2 . F3 . F2 . F3 . G2 . G3 . G2 . G3 . E2 . E3 . E2 . E3 ."),
  },
  {
    bpm: 150,
    lead: seq("D5 . F5 . A5 . . G5 F5 . E5 . D5 . . . C5 . D5 . F5 . . E5 D5 . C5 . A4 . . ."),
    bass: seq("D2 . D3 . D2 . D3 . C2 . C3 . C2 . C3 . A#1 . A#2 . A#1 . A#2 . A1 . A2 . C2 . C3 ."),
  },
  {
    bpm: 160,
    lead: seq("E5 . B4 . E5 . G5 . F#5 . E5 . D5 . B4 . C5 . D5 . E5 . . . B4 . G4 . A4 . B4 . . ."),
    bass: seq("E2 . E3 . E2 . E3 . C2 . C3 . C2 . C3 . D2 . D3 . D2 . D3 . B1 . B2 . B1 . B2 ."),
  },
];

/** 같은 효과음의 최소 재생 간격(초). 연사 시 소리가 뭉개지지 않게 */
const THROTTLE: Partial<Record<Sfx, number>> = { shot: 0.07, pop: 0.03, boom: 0.04, hit: 0.05 };

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private last = new Map<Sfx, number>();

  private track: Track | null = null;
  private step = 0;
  private nextTime = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private paused = false;

  constructor(private settings: AudioSettings) {}

  attach() {
    window.addEventListener("keydown", this.unlock);
    window.addEventListener("pointerdown", this.unlock);
  }

  destroy() {
    window.removeEventListener("keydown", this.unlock);
    window.removeEventListener("pointerdown", this.unlock);
    this.stopBgm();
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
  }

  setSettings(s: AudioSettings) {
    this.settings = s;
    this.applyGains();
  }

  /** 일시정지 중엔 오디오 전체를 멈춘다 */
  setPaused(paused: boolean) {
    this.paused = paused;
    if (!this.ctx) return;
    if (paused) void this.ctx.suspend().catch(() => {});
    else void this.ctx.resume().catch(() => {});
  }

  private unlock = () => {
    this.ensure();
  };

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return null;
      }
      const ctx = this.ctx;
      this.master = ctx.createGain();
      this.sfxBus = ctx.createGain();
      this.bgmBus = ctx.createGain();
      this.sfxBus.connect(this.master);
      this.bgmBus.connect(this.master);
      this.master.connect(ctx.destination);
      // 1초짜리 화이트 노이즈 (폭발음 재료)
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.applyGains();
    }
    if (this.ctx.state === "suspended" && !this.paused) void this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private applyGains() {
    if (!this.master || !this.sfxBus || !this.bgmBus) return;
    this.master.gain.value = (this.settings.volume / 100) * 0.5;
    this.sfxBus.gain.value = this.settings.sfx ? 1 : 0;
    this.bgmBus.gain.value = this.settings.bgm ? 0.45 : 0;
  }

  // ── 합성 재료 ───────────────────────────────────
  private tone(
    type: OscillatorType,
    f0: number,
    f1: number,
    dur: number,
    gain: number,
    when = 0,
    bus: GainNode | null = this.sfxBus,
  ) {
    const ctx = this.ctx;
    if (!ctx || !bus) return;
    const t = Math.max(when, ctx.currentTime);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private burst(dur: number, gain: number, cutoff0: number, cutoff1: number, when = 0, bus = this.sfxBus) {
    const ctx = this.ctx;
    if (!ctx || !bus || !this.noise) return;
    const t = Math.max(when, ctx.currentTime);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff0, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, cutoff1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  private arpeggio(notes: string[], gap: number, dur: number, type: OscillatorType = "square") {
    const ctx = this.ctx;
    if (!ctx) return;
    notes.forEach((n, i) => {
      const f = freq(n);
      if (f) this.tone(type, f, f, dur, 0.12, ctx.currentTime + i * gap);
    });
  }

  // ── 효과음 ─────────────────────────────────────
  play(name: Sfx) {
    const ctx = this.ensure();
    if (!ctx || !this.settings.sfx || this.paused) return;
    const min = THROTTLE[name];
    if (min !== undefined) {
      const prev = this.last.get(name) ?? -1;
      if (ctx.currentTime - prev < min) return;
    }
    this.last.set(name, ctx.currentTime);

    switch (name) {
      case "shot":
        this.tone("square", 1200, 500, 0.05, 0.035);
        break;
      case "bomb":
        this.tone("triangle", 700, 180, 0.4, 0.12);
        break;
      case "boom":
        this.burst(0.35, 0.35, 1800, 120);
        this.tone("sine", 120, 40, 0.3, 0.25);
        break;
      case "pop":
        this.burst(0.18, 0.22, 3000, 300);
        break;
      case "hit":
        this.tone("square", 220, 110, 0.08, 0.1);
        break;
      case "bigBoom":
        this.burst(1.4, 0.5, 1200, 40);
        this.tone("sine", 90, 25, 1.2, 0.4);
        break;
      case "death":
        this.burst(0.8, 0.45, 2500, 60);
        this.tone("square", 600, 60, 0.7, 0.12);
        break;
      case "extend":
        this.arpeggio(["C6", "E6", "G6", "C7"], 0.07, 0.12);
        break;
      case "bonus":
        this.arpeggio(["G5", "C6", "E6", "G6", "E6", "G6"], 0.05, 0.1, "triangle");
        break;
      case "clear":
        this.arpeggio(["C5", "E5", "G5", "C6", "G5", "C6"], 0.12, 0.2);
        break;
      case "gameover":
        this.arpeggio(["G4", "E4", "C4", "G3"], 0.28, 0.4, "triangle");
        break;
    }
  }

  // ── BGM (룩어헤드 스케줄러) ──────────────────────
  startBgm(stageIndex: number) {
    this.stopBgm();
    const ctx = this.ensure();
    this.track = TRACKS[stageIndex % TRACKS.length];
    this.step = 0;
    this.nextTime = ctx ? ctx.currentTime + 0.1 : 0;
    this.timer = setInterval(this.schedule, 25);
  }

  stopBgm() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.track = null;
  }

  private schedule = () => {
    const ctx = this.ctx;
    const track = this.track;
    // 아직 사용자 입력 전이면 시작 시점을 계속 미룬다
    if (!ctx || !track || ctx.state !== "running") {
      if (ctx) this.nextTime = ctx.currentTime + 0.1;
      return;
    }
    const stepDur = 60 / track.bpm / 4;
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.12) {
      const i = this.step % 32;
      const lead = track.lead[i];
      const bass = track.bass[i];
      if (lead) this.tone("square", lead, lead, stepDur * 1.8, 0.07, this.nextTime, this.bgmBus);
      if (bass) this.tone("triangle", bass, bass, stepDur * 1.6, 0.22, this.nextTime, this.bgmBus);
      // 하이햇
      if (i % 2 === 0) this.burst(0.03, i % 8 === 0 ? 0.08 : 0.04, 9000, 6000, this.nextTime, this.bgmBus);
      this.nextTime += stepDur;
      this.step++;
    }
  };
}
