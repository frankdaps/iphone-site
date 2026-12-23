import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { formatWhen } from "@/lib/copy";
import { checkAdminPassword, deleteChest, getAdmin, getAdminSession, setChestVisibility, setPostVisibility, signOutAdmin } from "@/lib/slot.functions";
import { ErrorNote, Shell } from "@/components/shell";

export const Route = createFileRoute("/admin")({
  loader: async () => {
    const session = await getAdminSession();
    if (!session.authed) {
      const locked = await getAdmin();
      return locked.authed
        ? { authed: false as const, configured: false, posts: [] as const, chests: [] as const }
        : locked;
    }
    return getAdmin();
  },
  head: () => ({ meta: [{ title: "Админ — Зачем iPhone" }] }),
  component: AdminPage,
});

function AdminPage() {
  const data = Route.useLoaderData();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onLogin(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await checkAdminPassword({ data: { password } });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPassword("");
    await router.invalidate();
  }

  async function onLogout() {
    await signOutAdmin();
    await router.invalidate();
  }

  async function onToggle(postId: string) {
    setError(null);
    const result = await setPostVisibility({ data: { postId } });
    if (!result.ok) setError(result.error);
    await router.invalidate();
  }

  async function onToggleChest(chestId: string) {
    setError(null);
    const result = await setChestVisibility({ data: { chestId } });
    if (!result.ok) setError(result.error);
    await router.invalidate();
  }

  async function onDeleteChest(chestId: string) {
    if (!window.confirm("Удалить сундук?")) return;
    setError(null);
    const result = await deleteChest({ data: { chestId } });
    if (!result.ok) setError(result.error);
    await router.invalidate();
  }

  return (
    <Shell>
      <div className="flex flex-col gap-5">
        <div className="flex items-end justify-between gap-4">
          <h1 className="text-4xl font-semibold">Админ</h1>
          {data.authed ? (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-11 items-center rounded-xl border border-line px-3 text-sm"
            >
              Выйти
            </button>
          ) : null}
        </div>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        {!data.authed ? (
          <form onSubmit={onLogin} className="flex flex-col gap-3">
            <label className="flex flex-col gap-2 text-sm font-medium">
              Пароль
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                className="min-h-11 rounded-xl border border-line bg-surface-2 px-3 font-normal"
              />
            </label>
            {!data.configured ? <ErrorNote>Админка не настроена</ErrorNote> : null}
            <button
              type="submit"
              disabled={pending || !data.configured}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink disabled:opacity-60"
            >
              Войти
            </button>
          </form>
        ) : (
          <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-3">
              <h2 className="text-2xl font-semibold">Посты</h2>
              {data.posts.length === 0 ? (
                <p className="text-muted">Постов ещё нет.</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {data.posts.map((post) => (
                    <li key={post.id} className="rounded-2xl border border-line bg-surface p-5">
                      <p className="text-sm text-muted">{post.status === "visible" ? "В ленте" : "Скрыт"}</p>
                      <p className="mt-2 whitespace-pre-wrap break-words">{post.story}</p>
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 block break-all text-sm text-accent"
                      >
                        {post.url}
                      </a>
                      <time className="mt-1 block text-sm text-muted tabular-nums" dateTime={post.createdAt}>
                        {formatWhen(post.createdAt)}
                      </time>
                      <button
                        type="button"
                        onClick={() => onToggle(post.id)}
                        className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-medium"
                      >
                        {post.status === "visible" ? "Скрыть" : "Показать"}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="text-2xl font-semibold">Сундуки</h2>
              {data.chests.length === 0 ? (
                <p className="text-muted">Сундуков ещё нет.</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {data.chests.map((chest) => (
                    <li key={chest.id} className="rounded-2xl border border-line bg-surface p-5">
                      <p className="text-sm text-muted">{chest.status === "visible" ? "Виден" : "Скрыт"}</p>
                      <h3 className="mt-2 text-xl font-semibold">{chest.title}</h3>
                      {chest.description ? (
                        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted">{chest.description}</p>
                      ) : null}
                      <a
                        href={chest.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 block break-all text-sm text-accent"
                      >
                        {chest.url}
                      </a>
                      <time className="mt-1 block text-sm text-muted tabular-nums" dateTime={chest.createdAt}>
                        {formatWhen(chest.createdAt)}
                      </time>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleChest(chest.id)}
                          className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-medium"
                        >
                          {chest.status === "visible" ? "Скрыть" : "Показать"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteChest(chest.id)}
                          className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-medium text-danger"
                        >
                          Удалить
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </Shell>
  );
}
