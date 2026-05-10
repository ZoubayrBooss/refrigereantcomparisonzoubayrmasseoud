import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/Dashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CryoLab — Refrigeration Cycle Simulator" },
      {
        name: "description",
        content:
          "Engineering web application for vapor-compression refrigeration cycle simulation, COP analysis and energy optimization of cold-room systems.",
      },
      { property: "og:title", content: "CryoLab — Refrigeration Cycle Simulator" },
      {
        property: "og:description",
        content:
          "Simulate refrigerants, analyze COP, and optimize energy consumption of cold-room systems.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return <Dashboard />;
}
