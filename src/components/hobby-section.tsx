import { PhotoPlaceholder } from "@/components/photo-placeholder";
import type { HobbyEntry } from "@/content/hobbies";

export function HobbySection({ entry }: { entry: HobbyEntry }) {
  return (
    <article className="flex flex-col gap-4">
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className="text-2xl font-medium text-brand-text">{entry.title}</h2>
        {entry.inProgress && (
          <span className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-surface px-2.5 py-0.5 text-xs font-medium text-brand-text-muted">
            <span aria-hidden>🔧</span>
            <span>In progress</span>
          </span>
        )}
      </div>
      <p className="text-brand-text max-w-prose">{entry.body}</p>
      <PhotoPlaceholder label={entry.photoLabel} />
    </article>
  );
}
