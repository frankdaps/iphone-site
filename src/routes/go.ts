import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/go")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { handleGo } = await import("@/lib/slot.server");
        return handleGo(request);
      },
    },
  },
});
