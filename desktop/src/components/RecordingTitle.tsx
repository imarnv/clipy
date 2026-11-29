import { useId, useRef, useState } from "react";
import { useTranslations } from "use-intl";

/** Longest name `rename_local_recording` accepts, in characters. */
export const MAX_TITLE_CHARS = 200;

/**
 * A local recording's name, or `fallback` (its date) when it has none, with
 * an inline rename. Enter or leaving the field saves, Escape cancels, and an
 * empty name clears it so the date shows again.
 */
export function RecordingTitle({
  title,
  fallback,
  onRename,
  canRename = true,
  className = "",
}: {
  title: string | null | undefined;
  fallback: string;
  /** Saves the name; rejects with a message to show. */
  onRename: (title: string) => Promise<void>;
  /** False while the recording is still processing (Rust refuses then too). */
  canRename?: boolean;
  className?: string;
}) {
  const t = useTranslations("desktop.local.rename");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Enter saves and then blurs the field; the blur must not save a second time.
  const done = useRef(false);
  const noteId = useId();

  const finish = async (value: string | null) => {
    if (done.current) return;
    done.current = true;
    if (value === null || value.trim() === (title ?? "").trim()) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onRename(value);
      setEditing(false);
    } catch (err) {
      setError(String(err));
      // Leave the field open with what was typed, so it can be fixed.
      done.current = false;
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <div className="min-w-0">
        <input
          autoFocus
          type="text"
          defaultValue={title ?? ""}
          placeholder={fallback}
          maxLength={MAX_TITLE_CHARS}
          disabled={saving}
          aria-label={t("label")}
          aria-invalid={error ? true : undefined}
          aria-describedby={noteId}
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void finish(e.currentTarget.value);
            } else if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              void finish(null);
            }
          }}
          onBlur={(e) => void finish(e.currentTarget.value)}
          className={`w-full min-w-0 rounded-md border border-strong bg-surface px-1.5 py-0.5 text-ink-text outline-none focus:border-flash-500 focus:ring-2 focus:ring-flash-500/25 ${className}`}
        />
        {error ? (
          <p id={noteId} role="alert" className="mt-1 text-[11px] font-normal text-flash-600">
            {error}
          </p>
        ) : (
          <p id={noteId} className="mt-1 text-[11px] font-normal text-ink-secondary">
            {t("hint")}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-baseline gap-2">
      <span className={`min-w-0 truncate ${className}`} title={title || fallback}>
        {title || fallback}
      </span>
      {canRename && (
        <button
          type="button"
          onClick={() => {
            done.current = false;
            setError(null);
            setEditing(true);
          }}
          aria-label={t("button", { name: title || fallback })}
          className="shrink-0 text-[11px] font-normal text-flash-600 hover:underline"
        >
          {t("action")}
        </button>
      )}
    </div>
  );
}
