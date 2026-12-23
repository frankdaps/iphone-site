import { createFileRoute, Link } from "@tanstack/react-router";
import { formatWhen } from "@/lib/copy";
import { getChests } from "@/lib/slot.functions";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/chests/")({
  loader: () => getChests(),
  head: () => ({ meta: [{ title: "Сундуки — Зачем iPhone" }] }),
  component: ChestsPage,
});

function ChestsPage() {
  const data = Route.useLoaderData();

  return (
    <Shell>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <h1 className="text-4xl font-semibold">Сундуки</h1>
          <p className="text-muted">
            Своя ссылка на сундук. Она не должна совпадать со ссылкой из твоего поста.
          </p>
          {!data.hasPost ? (
            <button
              type="button"
              disabled
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-surface-2 px-4 font-semibold text-muted sm:w-auto"
            >
              Сначала размести пост
            </button>
          ) : data.mine ? (
            <button
              type="button"
              disabled
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-surface-2 px-4 font-semibold text-muted sm:w-auto"
            >
              Ты уже разместил сундук
            </button>
          ) : (
            <Link
              to="/chests/new"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink sm:w-auto"
            >
              Добавить сундук
            </Link>
          )}
        </div>
        {data.chests.length === 0 ? (
          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-xl font-semibold">Пока пусто</h2>
            <p className="mt-2 text-sm text-muted">Сундуки появятся здесь в случайном порядке.</p>
          </section>
        ) : (
          <ul className="flex flex-col gap-3">
            {data.chests.map((chest) => (
              <li key={chest.id} className="rounded-2xl border border-line bg-surface p-5">
                <h2 className="text-2xl font-semibold">{chest.title}</h2>
                {chest.description ? (
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted">{chest.description}</p>
                ) : null}
                <div className="mt-4 flex flex-col gap-1 text-sm">
                  <a
                    href={`/out?chest=${chest.id}`}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="break-all font-medium text-accent"
                  >
                    {chest.url}
                  </a>
                  <time className="text-muted tabular-nums" dateTime={chest.createdAt}>
                    {formatWhen(chest.createdAt)}
                  </time>
                  {chest.expiresAt ? (
                    <p className="text-muted">Пост удалится {formatWhen(chest.expiresAt)}</p>
                  ) : (
                    <p className="text-muted">Пост удалится через 10 минут после первого перехода по ссылке.</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Shell>
  );
}
