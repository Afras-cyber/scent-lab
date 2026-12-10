"use client";

import { Mic, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { reviewsConfig } from "@/config";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = reviewsConfig.card;

// One voice note plays at a time: starting another pauses this one.
let playing: HTMLAudioElement | null = null;

function clock(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * A customer's WhatsApp voice note: gold play button, progress bar and the
 * time left. Nothing downloads until play is pressed.
 */
export function VoiceNote({
  src,
  seconds,
  name,
}: {
  src: string;
  seconds: number;
  name: string;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [isPlaying, setPlaying] = useState(false);
  const [at, setAt] = useState(0);

  useEffect(() => {
    const el = audio.current;
    return () => {
      if (playing === el) playing = null;
    };
  }, []);

  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (!el.paused) return el.pause();
    if (playing && playing !== el) playing.pause();
    playing = el;
    void el.play();
  };

  const progress = Math.min(1, at / seconds);

  return (
    <div className="flex items-center gap-3 rounded-full bg-muted/70 py-1.5 pr-4 pl-1.5">
      <button
        type="button"
        onClick={toggle}
        aria-label={isPlaying ? copy.pause : fillMessage(copy.play, { name })}
        className="grid size-10 shrink-0 place-items-center rounded-full bg-gold text-brand-deep shadow-sm transition-transform active:scale-95"
      >
        {isPlaying ? (
          <Pause className="size-4 fill-current" aria-hidden />
        ) : (
          <Play className="ml-0.5 size-4 fill-current" aria-hidden />
        )}
      </button>
      <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-gold/25">
        <span
          className="absolute inset-y-0 left-0 rounded-full bg-gold transition-[width] duration-200"
          style={{ width: `${progress * 100}%` }}
        />
      </span>
      <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground tabular-nums">
        <Mic className="size-3.5" aria-hidden />
        {clock(isPlaying || at > 0 ? seconds - at : seconds)}
      </span>
      <audio
        ref={audio}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setAt(0);
        }}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
      />
    </div>
  );
}
