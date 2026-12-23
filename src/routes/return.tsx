import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { confirmReturn, getReturnState } from "@/lib/slot.functions";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/return")({
  loader: async () => {
    const state = await getReturnState();
    if (state.posted) throw redirect({ to: "/", search: { notice: "posted" } });
    if (state.confirmed) throw redirect({ to: "/new" });
    return state;
  },
  head: () => ({ meta: [{ title: "Подтверждение — Зачем iPhone" }] }),
  component: ReturnPage,
});

function ReturnPage() {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);

  async function onConfirm() {
    setPending(true);
    const result = await confirmReturn();
    if (result.dest === "home") {
      await navigate({ to: "/", search: { notice: "posted" } });
      return;
    }
    if (result.dest === "go") {
      window.location.href = "/go";
      return;
    }
    await navigate({ to: "/new" });
  }

  return (
    <Shell>
      <div className="flex flex-col gap-4">
        <h1 className="text-4xl font-semibold">Подтверди переход</h1>
        <p className="text-muted">
          Форма для своей ссылки откроется только после этой кнопки. Переход на стороне Яндекса не
          подтверждается нашим сайтом.
        </p>
        <button
          type="button"
          onClick={onConfirm}
          disabled={pending}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink disabled:opacity-60 sm:w-auto"
        >
          Я перешёл
        </button>
      </div>
    </Shell>
  );
}