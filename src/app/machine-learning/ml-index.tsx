"use client";
import Link from "next/link";
import { useT } from "@/i18n";
import { StudioIndex } from "@/components/studio/StudioIndex";

export function MLIndex() {
  const t = useT();
  return (
    <StudioIndex
      studio="machine-learning"
      title={{ en: "Machine Learning Lab", zh: "机器学习实验室" }}
      intro={{
        en: "Experiments are ordered by mathematical dependency: geometry of data first, then learning as optimisation, learning from data, and generalisation. Inspired by the publicly available UBC CPSC 340 materials; this is not an official course resource and makes no claim about any specific semester's syllabus.",
        zh: "实验按数学依赖关系排序：先是数据的几何，再到“学习即优化”、从数据中学习与泛化。灵感来自公开的 UBC CPSC 340 资料；本站并非官方课程资源，也不代表任何学期的具体教学大纲。",
      }}
      aside={
        <Link href="/machine-learning/path" className="group block self-start border border-gold/50 p-4 hover:bg-bg2 md:w-72">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-gold">{t({ en: "Learning path", zh: "学习路径" })}</div>
          <div className="mt-1 font-serif text-[20px] text-ink group-hover:text-gold">CPSC 340 {t({ en: "Learning Path", zh: "学习路径" })} →</div>
          <p className="mt-1 text-[12.5px] text-ink-dim">{t({ en: "Six stages from mathematical refresh to advanced models, with progress tracking.", zh: "从数学复习到高级模型的六个阶段，并可追踪进度。" })}</p>
        </Link>
      }
    />
  );
}
