"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import "./exhibition.css";

const plates = [
  {
    name: "The kernel",
    title: "EJECTA",
    caption: "Intact popcorn kernel",
    text: "From a popcorn kernel to a grain of volcanic ash.",
    material: "Zea mays",
  },
  {
    name: "The fracture",
    title: "RUPTURE",
    caption: "Expanding starch",
    text: "Heat turns water into steam. When the shell gives way, the starch expands in an instant.",
    material: "Zea mays",
  },
  {
    name: "The crater",
    title: "CALDERA",
    caption: "Volcanic landscape study",
    text: "Gas expands inside rising magma. The bubbles it leaves behind can survive in fragments of volcanic rock.",
    material: "Volcanic terrain",
  },
  {
    name: "The grain",
    title: "TEPHRA",
    caption: "Volcanic ash",
    text: "An eruption leaves its history in fragments. Look closely at a single grain and make your own identification.",
    material: "VolcAshDB",
  },
];
const stops = [0, 0.43, 0.69, 1];
const ruptureClip = "/exhibition/rupture.mp4";
const clipFrameSeconds = 1 / 24;
const clipStart = 0.015;
const specimen = {
  id: "EJ-00427E41FED7",
  image: "/specimens/EJ-00427E41FED7.webp",
};

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      className={diagonal ? "ex-arrow-up" : undefined}
    >
      <path
        d="M4 12h15m-6-6 6 6-6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StrataMark() {
  return (
    <svg
      aria-hidden="true"
      width="27"
      height="26"
      viewBox="0 0 30 28"
      fill="currentColor"
    >
      <path d="m2 23 10-19 9-2-11 21-8 3zm12 0 8-16 6 1-8 15-7 3z" />
    </svg>
  );
}

const limit = (n: number) => Math.max(0, Math.min(1, n));
const ramp = (p: number, a: number, b: number) => limit((p - a) / (b - a));

export default function Exhibition() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const audible = useRef(false);
  const [sound, setSound] = useState(false);
  const [plate, setPlate] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reduced, setReduced] = useState(false);
  const toggleSound = async () => {
    try {
      if (!audio.current) audio.current = new AudioContext();
      await audio.current.resume();
      audible.current = !audible.current;
      setSound(audible.current);
    } catch {
      audible.current = false;
      setSound(false);
    }
  };
  useEffect(
    () => () => {
      if (audio.current) void audio.current.close();
    },
    [],
  );
  const pop = useCallback(() => {
    const ctx = audio.current;
    if (!ctx || !audible.current || ctx.state !== "running") return;
    const buffer = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * 0.09),
      ctx.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++)
      samples[i] =
        (Math.random() * 2 - 1) * Math.exp(-i / (samples.length * 0.13)) * 0.18;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => source.disconnect();
    source.start();
  }, []);
  useEffect(() => {
    const host = stage.current;
    const track = section.current;
    const video = clip.current;
    if (!host || !track || !video) return;
    let trackStart = 0;
    let travel = 1;
    let frame = 0;
    let chapter = 0;
    let previous = 0;
    let started = false;
    let failed = false;
    let hasFrame = false;
    const media = matchMedia("(prefers-reduced-motion: reduce)");

    const load = () => {
      if (started || media.matches) return;
      started = true;
      video.src = ruptureClip;
    };

    const seek = (p: number) => {
      if (video.seeking || !Number.isFinite(video.duration)) return;
      const progress = ramp(p, clipStart, stops[1]);
      const lastFrame = Math.max(0, Math.round(video.duration / clipFrameSeconds) - 1);
      const seconds = (Math.round(progress * lastFrame) + 0.5) * clipFrameSeconds;
      // Keep one seek in flight and use the latest scroll position when it finishes.
      if (Math.abs(video.currentTime - seconds) > clipFrameSeconds / 2) {
        video.currentTime = seconds;
      } else if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        hasFrame = true;
      }
    };

    const render = () => {
      frame = 0;
      const p = limit((window.scrollY - trackStart) / travel);
      const active = p < 0.24 ? 0 : p < 0.55 ? 1 : p < 0.82 ? 2 : 3;
      const gentle = media.matches;
      if (!gentle && previous < 0.125 && p >= 0.125 && p < 0.2) pop();
      previous = p;
      if (chapter !== active) {
        chapter = active;
        setPlate(active);
      }

      const r = gentle ? stops[active] : p;
      if (!gentle && !failed && p > 0 && p < 0.6) {
        load();
        seek(p);
      }
      const videoBlend = !gentle && !failed && hasFrame ? ramp(r, clipStart, 0.075) : 0;
      const craterIn = ramp(r, 0.47, 0.6);
      const crater = craterIn * (1 - ramp(r, 0.76, 0.88));
      const grain = ramp(r, 0.76, 0.89);
      const fracture = ramp(r, 0.09, 0.225) * (1 - craterIn);
      host.style.setProperty(
        "--kernel-opacity",
        String((1 - ramp(r, 0.09, 0.225)) * (1 - videoBlend)),
      );
      host.style.setProperty("--clip-opacity", String(videoBlend * (1 - craterIn)));
      host.style.setProperty("--split-opacity", String(fracture * (1 - videoBlend)));
      host.style.setProperty(
        "--rupture-scale",
        String(gentle ? 1 : 1 + ramp(r, 0.43, 0.6) * 0.18),
      );
      host.style.setProperty("--crater-opacity", String(crater));
      host.style.setProperty(
        "--crater-scale",
        String(gentle ? 1 : 1.15 - ramp(r, 0.5, 0.78) * 0.15),
      );
      host.style.setProperty("--grain-opacity", String(grain));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const measure = () => {
      trackStart = track.getBoundingClientRect().top + window.scrollY;
      travel = Math.max(1, track.offsetHeight - host.offsetHeight);
      schedule();
    };
    const onError = () => {
      failed = true;
      schedule();
    };
    const mode = () => {
      setReduced(media.matches);
      schedule();
    };

    // Give the opening photograph and fonts priority. Scroll can start the clip sooner.
    const warmup = window.setTimeout(load, 400);
    window.addEventListener("scroll", schedule, { passive: true });
    const size = new ResizeObserver(measure);
    size.observe(track);
    size.observe(host);
    media.addEventListener("change", mode);
    video.addEventListener("loadeddata", schedule);
    video.addEventListener("seeked", schedule);
    video.addEventListener("error", onError);
    mode();
    measure();
    return () => {
      clearTimeout(warmup);
      cancelAnimationFrame(frame);
      size.disconnect();
      media.removeEventListener("change", mode);
      window.removeEventListener("scroll", schedule);
      video.removeEventListener("loadeddata", schedule);
      video.removeEventListener("seeked", schedule);
      video.removeEventListener("error", onError);
      if (started) {
        video.removeAttribute("src");
        video.load();
      }
    };
  }, [pop]);
  const go = (i: number) => {
    const el = section.current;
    if (!el || !stage.current) return;
    window.scrollTo({
      top:
        window.scrollY +
        el.getBoundingClientRect().top +
        stops[i] * (el.offsetHeight - stage.current.offsetHeight),
      behavior: reduced ? "instant" : "smooth",
    });
  };
  const lab = "/studio?specimen=" + specimen.id;
  const current = plates[plate];
  return (
    <main className="ex-root">
      <section
        className="ex-track"
        ref={section}
        aria-label="EJECTA interactive exhibition"
      >
        <div className="ex-stage" ref={stage} data-plate={plate}>
          <header className="ex-header">
            <Link className="ex-brand" href="/" aria-label="EJECTA home">
              <StrataMark />
              EJECTA
            </Link>
            <nav
              className="ex-nav"
              aria-label="Main navigation"
              data-open={menuOpen}
            >
              <Link
                href="/"
                aria-current="page"
                onClick={() => setMenuOpen(false)}
              >
                Exhibition
              </Link>
              <Link href="/atlas">Specimen atlas</Link>
              <Link href="/methods">Methods</Link>
            </nav>
            <div className="ex-actions">
              <Link className="ex-lab-nav" href="/studio">
                Open lab <Arrow diagonal />
              </Link>
              <button
                className="ex-menu"
                aria-label="Toggle navigation"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(!menuOpen)}
              >
                {menuOpen ? "Close" : "Menu"}
              </button>
            </div>
          </header>
          <div className="ex-visual" aria-hidden="true">
            <div className="ex-kernel">
              <img src="/exhibition/hero.webp" alt="" fetchPriority="high" />
            </div>
            <div className="ex-split">
              <img src="/exhibition/fracture.webp" alt="" />
            </div>
            <div className="ex-clip">
              <video ref={clip} preload="auto" playsInline muted />
            </div>
            <div className="ex-crater">
              <img src="/exhibition/crater.webp" alt="" />
            </div>
            <div className="ex-grain">
              <img src={specimen.image} alt="" />
            </div>
          </div>
          <div className="ex-scene-copy" key={plate}>
            <p className="ex-eyebrow">
              <span className="ex-signal" />
              {plate === 0
                ? "Interactive science exhibition"
                : "Exhibition / " + current.name}
            </p>
            {plate === 0 ? <h1>{current.title}</h1> : <h2>{current.title}</h2>}
            <p className="ex-deck">{current.text}</p>
            <div className="ex-cta-row">
              {plate < 3 ? (
                <button className="ex-primary" onClick={() => go(plate + 1)}>
                  {plate === 0 ? "Explore the story" : "Next chapter"}
                  <Arrow />
                </button>
              ) : (
                <Link className="ex-primary" href={lab}>
                  Examine this grain <Arrow />
                </Link>
              )}
              {plate === 0 && (
                <Link className="ex-secondary" href="/atlas">
                  View atlas <Arrow diagonal />
                </Link>
              )}
            </div>
          </div>
          <div className="ex-spec-label">
            <span className="ex-bracket" aria-hidden="true">
              +
            </span>
            <span>
              {current.caption}
              <em>{current.material}</em>
            </span>
          </div>
          <div
            className="ex-rail"
            role="navigation"
            aria-label="Exhibition chapters"
          >
            {plates.map((item, i) => (
              <button
                key={item.name}
                onClick={() => go(i)}
                aria-current={i === plate ? "step" : undefined}
                aria-label={"Chapter " + (i + 1) + ", " + item.name}
              >
                <i />
              </button>
            ))}
          </div>
          <footer className="ex-bottom">
            <div className="ex-counter">
              <b>0{plate + 1}</b>
              <span>/ 04</span>
            </div>
            <span className="ex-bottom-name">{current.name}</span>
            <button
              className="ex-scroll"
              onClick={() => go(plate === 3 ? 0 : plate + 1)}
            >
              {plate === 3 ? "Back to the kernel" : "Scroll to explore"}
              <span aria-hidden="true">{plate === 3 ? "↑" : "↓"}</span>
            </button>
            <button
              className="ex-sound"
              onClick={toggleSound}
              aria-pressed={sound}
            >
              <span className="ex-wave" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
              Sound {sound ? "on" : "off"}
            </button>
          </footer>
        </div>
      </section>
    </main>
  );
}
