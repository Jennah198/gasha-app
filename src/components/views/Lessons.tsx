"use client";
// Awareness lessons, shown at the top of the Awareness page.
import { useState } from "react";
import { LESSONS, type Lesson } from "@/data/lessons";
import { useI18n, useTx, inLang } from "@/lib/i18n";
import { Icon } from "../ui";

/** Nothing is requested from YouTube until the person taps play. */
function Video({ v }: { v: NonNullable<Lesson["video"]> }) {
  const [on, setOn] = useState(false);
  if (on) {
    return (
      <div className="mt-4 aspect-video overflow-hidden rounded-xl bg-ink">
        <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`} title={v.title}
          allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      </div>
    );
  }
  return (
    <button onClick={() => setOn(true)} className="mt-4 w-full rounded-xl border border-line p-3 flex items-center gap-3 text-start hover:bg-raised transition-colors">
      <span className="grid place-items-center size-10 shrink-0 rounded-full bg-ink text-white"><Icon name="play" className="size-4" /></span>
      <span className="min-w-0">
        <span className="block text-sm font-medium truncate">{v.title}</span>
        <span className="block text-xs text-ink/50 truncate">{v.channel} · YouTube · English</span>
      </span>
    </button>
  );
}

export default function Lessons() {
  const { lang } = useI18n();
  const tx = useTx();
  return (
    <section aria-labelledby="lessons-h">
      <h2 id="lessons-h" className="text-xl font-semibold">{tx("Lessons", "ትምህርቶች")}</h2>
      <ol className="mt-4 divide-y divide-line border-y border-line">
        {LESSONS.map((l, i) => (
          <li key={l.id}>
            <details className="group">
              <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer py-4 flex items-center gap-4">
                <span className="w-5 shrink-0 text-sm tabular-nums text-ink/35">{i + 1}</span>
                <span className="flex-1 font-medium">{inLang(l.title, lang)}</span>
                {l.video && <Icon name="video" className="size-[18px] shrink-0 text-ink/35" />}
                <Icon name="arrow" className="size-[18px] shrink-0 text-ink/35 transition-transform group-open:rotate-90" />
              </summary>
              <div className="pb-5 ps-9 max-w-2xl">
                <ul className="space-y-2.5 text-[15px] leading-6 text-ink/75">
                  {l.points.map((p, j) => (
                    <li key={j} className="flex gap-3"><span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-ink/30" />{inLang(p, lang)}</li>
                  ))}
                </ul>
                {l.video && <Video v={l.video} />}
              </div>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
