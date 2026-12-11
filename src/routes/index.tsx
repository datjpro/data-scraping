import { createFileRoute } from "@tanstack/react-router";
import { HarvestDesk } from "@/components/harvest-desk";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return <HarvestDesk />;
}
