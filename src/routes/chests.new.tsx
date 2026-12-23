import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { getChestForm, publishChest } from "@/lib/slot.functions";
import { ErrorNote, Shell } from "@/components/shell";

export const Route = createFileRoute("/chests/new")({
  loader: () => getChestForm(),
  head: () => ({ meta: [{ title: "Новый сундук — Зачем iPhone" }] }),
  component: NewChestPage,
});

function NewChestPage() {
  const navigate = useNavigate();
  const { mine, hasPost } = Route.useLoaderData();
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await publishChest({ data: { title, url, description } });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await navigate({ to: "/chests" });
  }

  return (
    <Shell>
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-4xl font-semibold">Новый сундук</h1>
          <p className="mt-2 text-muted">
            Сундук можно добавить только после поста. Ссылка не должна совпадать со ссылкой из поста.
            Пост удалится через 10 минут после первого перехода по ссылке.
          </p>
        </div>
        {!hasPost ? (
          <div className="flex flex-col gap-4">
            <p className="rounded-xl border border-line bg-surface px-4 py-3 text-sm">Сначала размести пост</p>
            <Link to="/" className="inline-flex min-h-11 items-center font-medium text-accent">
              К ленте
            </Link>
          </div>
        ) : mine ? (
          <div className="flex flex-col gap-4">
            <p className="rounded-xl border border-line bg-surface px-4 py-3 text-sm">Ты уже разместил сундук</p>
            <Link to="/chests" className="inline-flex min-h-11 items-center font-medium text-accent">
              К сундукам
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-2 text-sm font-medium">
              Название
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                minLength={3}
                maxLength={120}
                className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3 font-normal text-fg"
              />
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium">
              Ссылка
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
              <span className="font-normal text-muted">
                Ссылка сундука не должна совпадать со ссылкой из твоего поста.
              </span>
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium">
              Описание
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={500}
                rows={4}
                className="w-full rounded-xl border border-line bg-surface-2 px-3 py-3 font-normal text-fg"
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
        )}
      </div>
    </Shell>
  );
}
