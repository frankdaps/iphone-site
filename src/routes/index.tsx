import { createFileRoute, Link } from "@tanstack/react-router";
import { cooldownText, formatWhen } from "@/lib/copy";
import { getFeed } from "@/lib/slot.functions";
import { Notice, Shell } from "@/components/shell";

type HomeSearch = {
  notice?: "cooldown" | "posted";
  hours?: number;
};

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): HomeSearch => {
    const result: HomeSearch = {};
    if (search.notice === "cooldown" || search.notice === "posted") result.notice = search.notice;
    const raw =
      typeof search.hours === "string"
        ? Number(search.hours)
        : typeof search.hours === "number"
          ? search.hours
          : Number.NaN;
    if (Number.isFinite(raw)) result.hours = Math.max(1, Math.round(raw));
    return result;
  },
  loader: () => getFeed(),
  head: () => ({ meta: [{ title: "Зачем iPhone" }] }),
  component: FeedPage,
});

function FeedPage() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  const banner =
    data.posted || search.notice === "posted"
      ? "Ты уже разместил ссылку"
      : data.canPost
        ? "Слот открыт — можно опубликовать свою ссылку."
        : data.awaiting
          ? "Сначала был переход. Подтверди его — и откроется форма для твоей ссылки."
          : search.notice === "cooldown" && search.hours
            ? cooldownText(search.hours)
            : (data.cooldownLabel ?? "Сначала перейди по ссылке. Потом можно опубликовать свою.");

  return (
    <Shell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium tracking-wide text-accent uppercase">Один переход — один пост</p>
          <h1 className="text-4xl font-semibold text-fg">Почему тебе нужен iPhone</h1>
          <p className="max-w-prose text-muted">
            Сначала переход по ссылке. Свою ссылку можно оставить только после него. Переход на
            стороне Яндекса не подтверждается нашим сайтом.
          </p>
          {data.posted ? (
            <button
              type="button"
              disabled
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-surface-2 px-4 font-semibold text-muted sm:w-auto"
            >
              Ты уже разместил ссылку
            </button>
          ) : data.canPost ? (
            <Link
              to="/new"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink sm:w-auto"
            >
              Опубликовать свою ссылку
            </Link>
          ) : data.awaiting ? (
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                to="/return"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink sm:w-auto"
              >
                Я перешёл
              </Link>
              <a
                href="/go"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-line px-4 font-semibold text-fg sm:w-auto"
              >
                Открыть ссылку ещё раз
              </a>
            </div>
          ) : (
            <a
              href="/go"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink sm:w-auto"
            >
              Перейти по ссылке
            </a>
          )}
          <Notice>{banner}</Notice>
        </div>

        {data.posts.length === 0 ? (
          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-xl font-semibold">Пока тихо</h2>
            <ol className="mt-4 flex flex-col gap-3 text-sm">
              <li className="flex gap-3">
                <span className="font-display text-accent">01</span>
                <span>Сначала перейди по ссылке. Форма для своей ссылки ещё закрыта.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-display text-accent">02</span>
                <span>Подтверди переход и напиши историю от 10 символов.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-display text-accent">03</span>
                <span>Один человек — один пост.</span>
              </li>
            </ol>
          </section>
        ) : (
          <ul className="flex flex-col gap-3">
            {data.posts.map((post) => (
              <li key={post.id} className="rounded-2xl border border-line bg-surface p-5">
                <p className="whitespace-pre-wrap break-words text-fg">{post.story}</p>
                <div className="mt-4 flex flex-col gap-1 text-sm">
                  <a
                    href={`/out?post=${post.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all font-medium text-accent"
                  >
                    {post.url}
                  </a>
                  <time className="text-muted tabular-nums" dateTime={post.createdAt}>
                    {formatWhen(post.createdAt)}
                  </time>
                  {post.expiresAt ? (
                    <p className="text-muted">Удалится {formatWhen(post.expiresAt)}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Shell>
  );
}
