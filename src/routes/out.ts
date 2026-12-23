import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/out")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { handleOutbound } = await import("@/lib/slot.server");
        return handleOutbound(request);
      },
    },
  },
});
