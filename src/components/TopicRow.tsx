"use client";

import { useOptimistic, useTransition } from "react";
import { deleteTopic, updateTopic } from "@/app/uni/actions";
import { MASTERY_LEVELS, studyMethod } from "@/lib/uni";

type Topic = { id: string; name: string; mastery: number; weight: number };

const levelColor = ["#ef4444", "#f97316", "#eab308", "#84cc16", "#22c55e"];

export default function TopicRow({ topic }: { topic: Topic }) {
  const [pending, start] = useTransition();
  const [t, setOptimistic] = useOptimistic(topic, (cur, patch: Partial<Topic>) => ({ ...cur, ...patch }));
  const method = studyMethod(t.mastery);

  const save = (patch: Partial<Topic>) =>
    start(async () => {
      setOptimistic(patch);
      await updateTopic(topic.id, patch);
    });

  return (
    <li className="grid gap-2 p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center">
      <div className="min-w-0">
        <p className="font-medium">{t.name}</p>
        <p className="text-xs text-black/55 dark:text-white/55">
          <span className="font-medium">{method.phase}:</span> {method.how}
        </p>
      </div>

      <div className="flex gap-1" role="radiogroup" aria-label={`Stand bei ${t.name}`}>
        {MASTERY_LEVELS.map((l) => (
          <button
            key={l.value}
            type="button"
            role="radio"
            aria-checked={t.mastery === l.value}
            title={l.label}
            onClick={() => save({ mastery: l.value })}
            className="size-7 rounded text-xs font-medium tabular-nums transition hover:scale-110 active:scale-95"
            style={
              t.mastery >= l.value
                ? { background: levelColor[t.mastery - 1], color: "white" }
                : { background: "color-mix(in srgb, currentColor 10%, transparent)" }
            }
          >
            {l.value}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 text-sm">
        <label className="flex items-center gap-1" title="Wie viel vom Prüfungsstoff macht das Thema aus?">
          Gewicht
          <select
            value={t.weight}
            onChange={(e) => save({ weight: Number(e.target.value) })}
            className="rounded border border-black/20 bg-transparent px-1 py-0.5 dark:border-white/20"
          >
            {[1, 2, 3, 4, 5].map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={pending}
          onClick={() => confirm(`Thema „${t.name}“ löschen?`) && start(() => deleteTopic(topic.id))}
          className="text-red-600 hover:underline disabled:opacity-50"
          aria-label={`${t.name} löschen`}
        >
          ✕
        </button>
      </div>
    </li>
  );
}
