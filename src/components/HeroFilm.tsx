"use client";

import { useEffect, useRef, useState } from "react";

import { useI18n } from "@/i18n/client";

/**
 * The hero's background film. It plays for everyone (the client wants the motion), muted and looping,
 * with a small pause button so anyone who finds it distracting can stop it.
 */
export function HeroFilm() {
  const { t } = useI18n();
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    // Browsers only autoplay muted video; set it on the element too (React doesn't always reflect it).
    v.muted = true;
    v.play().catch(() => setPlaying(false));
  }, []);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  return (
    <>
      <video ref={video} className="hero__film" autoPlay muted loop playsInline preload="auto" poster="/videos/hero-poster.jpg" aria-hidden="true">
        <source src="/videos/hero.mp4" type="video/mp4" />
      </video>
      <button type="button" className="hero__filmbtn" onClick={toggle} aria-label={playing ? t.hero.pauseVideo : t.hero.playVideo}>
        {playing ? (
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
          </svg>
        )}
      </button>
    </>
  );
}
