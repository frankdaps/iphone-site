import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { getReturnState, publishPost } from "@/lib/slot.functions";
import { ErrorNote, Shell } from "@/components/shell";

export const Route = createFileRoute("/new")({
  loader: async () => {
    const state = await getReturnState();
    if (state.posted) throw redirect({ to: "/", search: { notice: "posted" } });
    if (!state.confirmed) {
      if (state.pending) throw redirect({ to: "/return" });
      throw redirect({ href: "/go" });
    }
    return state;
  },
  head: () => ({ meta: [{ title: "Новый пост — Зачем iPhone" }] }),
  component: NewPostPage,
});

function NewPostPage() {
  const navigate = useNavigate();
  const [story, setStory] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const length = story.trim().length;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await publishPost({ data: { story, url } });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await navigate({ to: "/" });
  }

  return (
    <Shell>
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-4xl font-semibold">Новый пост</h1>
          <p className="mt-2 text-muted">Переход уже был. Теперь одна история и одна твоя ссылка.</p>
        </div>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-sm font-medium">
            Почему тебе нужен iPhone
            <textarea
              value={story}
              onChange={(event) => setStory(event.target.value)}
              required
              minLength={10}
              maxLength={2000}
              rows={7}
              className="w-full rounded-xl border border-line bg-surface-2 px-3 py-3 font-normal text-fg"
            />
            <span className="font-normal text-muted tabular-nums">{length} / 2000</span>
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium">
            Твоя ссылка
            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              required
              type="url"
              inputMode="url"
              maxLength={500}
              placeholder="https://"
              className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3 font-normal text-fg"
            />
          </label>
          {error ? <ErrorNote>{error}</ErrorNote> : null}
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink disabled:opacity-60"
          >
            Опубликовать
          </button>
        </form>
      </div>
    </Shell>
  );
}