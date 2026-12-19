import type { Metadata } from "next";
import { StatusPage } from "@/components/layout/StatusPage";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <StatusPage
      code="404 · ∄ x"
      title={{ en: "This point is outside the domain.", zh: "这个点不在定义域内。" }}
      body={{ en: "The page you were looking for doesn't exist, or the experiment has moved.", zh: "你要找的页面不存在，或者该实验已经移动。" }}
    />
  );
}
