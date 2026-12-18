import "../styles.css";
import { SiteLayout } from "@/components/site/layout";
import { HomeClock } from "./home-clock";

/** 首页：时钟 + 快捷入口。 */
export function HomePage() {
  return (
    <SiteLayout>
      <HomeClock />
    </SiteLayout>
  );
}
