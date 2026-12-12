"use client";
// Body of one awareness lesson, shown in the Awareness reading panel.
import { useState } from "react";
import type { Lesson } from "@/data/lessons";
import { useI18n, inLang } from "@/lib/i18n";
import { Icon } from "../ui";

/** Nothing is requested from YouTube until the person taps play. */
function Video({ v }: { v: NonNullable<Lesson["video"]> }) {
  const [on, setOn] = useState(false);
  if (on) {
    return (
      <div className="mt-6 aspect-video overflow-hidden rounded-xl bg-ink">
        <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`} title={v.title}
          allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      </div>
    );
  }
  return (
    <button onClick={() => setOn(true)} className="mt-6 w-full rounded-xl border border-line p-3 flex items-center gap-3 text-start hover:bg-raised transition-colors">
      <span className="grid place-items-center size-10 shrink-0 rounded-full bg-ink text-white"><Icon name="play" className="size-4" /></span>
      <span className="min-w-0">
        <span className="block text-sm font-medium truncate">{v.title}</span>
        <span className="block text-xs text-ink/55 truncate">{v.channel} · YouTube · English</span>
      </span>
    </button>
  );
}

export function LessonBody({ lesson }: { lesson: Lesson }) {
  const { lang } = useI18n();
  return (
    <>
      <ul className="space-y-4 text-base leading-7 text-ink/80">
        {lesson.points.map((p, j) => (
          <li key={j} className="flex gap-3"><span className="mt-3 size-1.5 shrink-0 rounded-full bg-rose" />{inLang(p, lang)}</li>
        ))}
      </ul>
      {lesson.video && <Video v={lesson.video} />}
    </>
  );
}
