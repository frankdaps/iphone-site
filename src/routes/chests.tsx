import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/chests")({
  component: () => <Outlet />,
});
