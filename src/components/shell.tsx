import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

const NAV = [
  { to: "/", label: "Лента" },
  { to: "/chests", label: "Сундуки" },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <div className="min-h-screen bg-bg text-fg">
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-4 px-4 py-4">
          <Link to="/" className="min-h-11 leading-none">
            <span className="font-display text-xl font-semibold tracking-tight">Зачем</span>
            <span className="font-display text-xl font-semibold text-accent"> iPhone</span>
          </Link>
          <nav className="flex items-center gap-1">
            {NAV.map((item) => {
              const active =
                item.to === "/"
                  ? pathname === "/"
                  : pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={
                    "inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-medium " +
                    (active ? "bg-surface-2 text-fg" : "text-muted")
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl px-4 py-8">{children}</main>
      <footer className="mx-auto w-full max-w-xl px-4 pb-10 text-sm text-muted">
        <p>Перейди по ссылке, чтобы открыть слот на пост. Один переход — один пост.</p>
        <Link to="/admin" className="mt-3 inline-flex min-h-11 items-center text-muted">
          Админ
        </Link>
      </footer>
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-fg">
      {children}
    </p>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-danger">
      {children}
    </p>
  );
}
