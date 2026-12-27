import { createFileRoute } from "@tanstack/react-router";
import { SkillPage } from "@/features/skill/skill-page";

export const Route = createFileRoute("/skills")({
  component: SkillPage,
});
