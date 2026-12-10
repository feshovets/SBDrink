"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Brand } from "./Brand";
import { Lights } from "./Lights";

const VIDEO = "W7xWlIc9TJU";
const SRC =
  `https://www.youtube-nocookie.com/embed/${VIDEO}?autoplay=1&loop=1&playlist=${VIDEO}&controls=0&modestbranding=1` +
  `&rel=0&iv_load_policy=3&disablekb=1&fs=0&playsinline=1&enablejsapi=1`;

// Talks to the embedded player through YouTube's postMessage API (no script needed).
const send = (f: HTMLIFrameElement | null, func: string, args: unknown[] = []) =>
  f?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");

// The video starts with sound. Browsers sometimes refuse that without a prior tap; then it falls back to
// muted autoplay and the first tap anywhere turns the sound on. The top-right button toggles it any time.
export function NotFoundView() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [muted, setMuted] = useState(false);
  const playing = useRef(false);

  useEffect(() => {
    const f = frame.current;
    const onMsg = (e: MessageEvent) => {
      if (e.source !== f?.contentWindow || typeof e.data !== "string") return;
      try {
        const d = JSON.parse(e.data);
        const info = d.info ?? {};
        if (typeof info.muted === "boolean") setMuted(info.muted);
        if (info.playerState === 1) playing.current = true;
      } catch {}
    };
    window.addEventListener("message", onMsg);
    const listen = () => f?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
    f?.addEventListener("load", listen);

    let unlock: (() => void) | null = null;
    // Sound blocked? Then it never starts: play muted instead and unmute on the first tap.
    const fallback = setTimeout(() => {
      if (playing.current) return;
      send(f, "mute");
      send(f, "playVideo");
      setMuted(true);
      unlock = () => {
        send(f, "unMute");
        send(f, "setVolume", [100]);
        setMuted(false);
      };
      document.addEventListener("pointerdown", unlock, { once: true });
    }, 2500);

    return () => {
      window.removeEventListener("message", onMsg);
      f?.removeEventListener("load", listen);
      clearTimeout(fallback);
      if (unlock) document.removeEventListener("pointerdown", unlock);
    };
  }, []);

  const toggle = () => {
    const f = frame.current;
    send(f, muted ? "unMute" : "mute");
    if (muted) send(f, "setVolume", [100]);
    send(f, "playVideo");
    setMuted(!muted);
  };

  return (
    <>
      <Lights />
      <main className="mx-auto flex min-h-[calc(100dvh-22px)] w-full max-w-[1200px] flex-col px-4 pb-6 pt-4 md:px-10 md:pt-6">
        <div className="relative z-30 flex items-center justify-between gap-3">
          <Link href="/" aria-label="Scoutbytes" className="flex min-h-11 items-center">
            <Brand />
          </Link>
          <button
            onClick={toggle}
            aria-pressed={muted}
            aria-label={muted ? "Увімкнути звук" : "Вимкнути звук"}
            className={`flex h-11 w-11 items-center justify-center rounded-[10px] border transition-colors ${muted ? "border-white/12 bg-[#241109] text-white/60 active:bg-[#2e170c]" : "border-transparent bg-[#f4ece6] text-[#180c07]"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" stroke="none" />
              {muted ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11" />}
            </svg>
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center py-4">
          {/* One width for the video and the button: as wide as the screen allows, but short enough to fit. */}
          <div className="flex w-[min(100%,28rem,calc((100dvh-230px)*2/3))] flex-col gap-5">
            {/* Clipped a little at the top and bottom so YouTube's title and bar fall outside; no taps reach it. */}
            <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[10px] border border-white/15 bg-black shadow-[0_6px_0_rgba(0,0,0,0.45)]">
              <iframe
                ref={frame}
                src={SRC}
                title="Сторінку не знайдено"
                tabIndex={-1}
                className="pointer-events-none absolute -top-[17.3%] left-0 h-[146%] w-full"
                allow="autoplay; encrypted-media; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            <Link href="/" className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#f4ece6] px-4 text-base font-bold text-[#180c07]">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 5l-7 7 7 7" />
              </svg>
              Тут нічого немає · Назад
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
