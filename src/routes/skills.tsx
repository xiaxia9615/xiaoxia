import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/lib/auth/guard";
import { SkillPage } from "@/features/skill/skill-page";

export const Route = createFileRoute("/skills")({
  beforeLoad: requireAuth,
  component: SkillPage,
});
