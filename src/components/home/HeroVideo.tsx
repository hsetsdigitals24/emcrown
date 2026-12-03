// Client island: play a silent, looping hero video when visible.
"use client";
import { useEffect, useRef, useState } from "react";

function localVideoUrl(src: string) {
  if (!src) return null;
  try {
    const url = new URL(src, location.origin);
    return url.origin === location.origin ? url.href : null;
  } catch {
    return null;
  }
}

export default function HeroVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [hasFrame, setHasFrame] = useState(false);

  useEffect(() => {
    const video = ref.current;
    const url = localVideoUrl(src);
    if (!video || !url) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;

    const syncPlayback = () => {
      if (!inView || preference.matches || document.hidden || video.error) {
        video.pause();
        return;
      }
      // Defer the download until the hero is visible and motion is allowed.
      if (!video.hasAttribute("src")) video.src = url;
      if (video.paused) void video.play().catch(() => {});
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(video);
    preference.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      video.pause();
    };
  }, [src]);

  return <video ref={ref} className="home-hero-video" data-has-frame={hasFrame} muted playsInline loop preload="none" aria-hidden="true"
    onPlaying={() => setHasFrame(true)} onError={() => setHasFrame(false)} />;
}
