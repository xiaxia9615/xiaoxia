import { createFileRoute } from "@tanstack/react-router";
import { SkillReviewsPage } from "@/features/admin/skill-reviews-page";

export const Route = createFileRoute("/admin/skill-reviews")({
  component: SkillReviewsPage,
});
