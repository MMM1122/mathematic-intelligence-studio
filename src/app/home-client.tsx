"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { HeroCanvas } from "@/components/visualizations/HeroCanvas";
import { useT } from "@/i18n";
import { EXPERIMENTS } from "@/data/experiment-registry";

const STUDIOS = [
  { n: "01", href: "/foundations", title: { en: "Mathematical Foundations", zh: "数学基础" }, text: { en: "Linear algebra, multivariable calculus, probability and Bayes, optimizers, information theory, cryptography and a quantum canvas — the language everything else is written in.", zh: "线性代数、多元微积分、概率与贝叶斯、优化器、信息论、密码学和量子画布——其余一切所用的语言。" }, glyph: "⟨u, v⟩" },
  { n: "02", href: "/machine-learning", title: { en: "Machine Learning", zh: "机器学习" }, text: { en: "Gradient descent, SVD, PCA, regression, regularisation, classifiers, clustering, neural networks and generalisation — derived, animated and stress-tested.", zh: "梯度下降、SVD、PCA、回归、正则化、分类器、聚类、神经网络与泛化——推导、动画与压力测试。" }, glyph: "∇L(w)" },
  { n: "03", href: "/equations", title: { en: "Equation Studio", zh: "方程工作室" }, text: { en: "Type explicit, parametric or polar equations and watch them move, with every parameter a slider.", zh: "输入显式、参数或极坐标方程，看它们运动；每个参数都是滑块。" }, glyph: "r(θ)" },
  { n: "04", href: "/art", title: { en: "Generative Art", zh: "生成艺术" }, text: { en: "Fourier epicycles, chaos, fractals, emergence and a probability universe — art made only of rules.", zh: "傅里叶本轮、混沌、分形、涌现与概率宇宙——只由规则构成的艺术。" }, glyph: "Σ cₖeⁱᵏᵗ" },
  { n: "05", href: "/research", title: { en: "Research Playground", zh: "研究实验场" }, text: { en: "Controlled, reproducible comparisons of algorithms with seeds, trials and exportable data.", zh: "带种子、试验次数和可导出数据的可复现算法比较。" }, glyph: "H₀ : μ₁ = μ₂" },
  { n: "06", href: "/composer", title: { en: "Math Composer", zh: "数学作曲器" }, text: { en: "Layer curves and chaotic systems on a timeline with keyframes, per-layer timing, seeds and optional sound.", zh: "在时间线上叠加曲线与混沌系统：关键帧、逐层时间、种子，并可选声音。" }, glyph: "∫ f(t) dt" },
];

export function HomeClient() {
  const t = useT();
  const [scene, setScene] = useState({ name: "", formula: "" });
  const available = EXPERIMENTS.filter((e) => e.status === "available").length;
  return (
    <main>
      <section className="relative h-[calc(100vh-56px)] min-h-[560px] overflow-hidden border-b border-line">
        <HeroCanvas onScene={(name, formula) => setScene({ name, formula })} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-bg via-bg/70 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-[1800px] flex-col justify-center px-6 md:px-12">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: "easeOut" }} className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-gold">Mathematical Intelligence Studio</p>
            <h1 className="mt-4 font-serif text-[56px] leading-[1.02] text-ink md:text-[84px]">Math in Motion</h1>
            <p className="mt-5 font-serif text-[24px] italic text-sage md:text-[28px]">See the invisible. Understand the abstract.</p>
            <p className="mt-4 max-w-lg text-[15.5px] leading-relaxed text-ink-dim">{t({ en: "A living laboratory for mathematics, machine intelligence, and creative discovery.", zh: "一个关于数学、机器智能与创造性发现的活实验室。" })}</p>
            <div className="pointer-events-auto mt-9 flex flex-wrap gap-3">
              <Link href="/foundations" className="bg-gold px-5 py-2.5 text-[14px] font-medium text-bg hover:brightness-110">
                {t({ en: "Start Exploring", zh: "开始探索" })}
              </Link>
              <Link href="/machine-learning" className="border border-line-strong px-5 py-2.5 text-[14px] text-ink hover:border-gold hover:text-gold">
                {t({ en: "Open Machine Learning Lab", zh: "打开机器学习实验室" })}
              </Link>
            </div>
          </motion.div>
          <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-2 md:left-12 md:right-12">
            <div className="font-mono text-[11.5px] text-muted">
              <span className="text-ink-dim">{scene.name}</span>
              <span className="mx-2">·</span>
              {scene.formula}
            </div>
            <div className="font-mono text-[11px] text-muted">{t({ en: "computed live in your browser", zh: "在浏览器中实时计算" })}</div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-6 py-20 md:px-12">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-serif text-[34px] text-ink">{t({ en: "Six studios", zh: "六个工作室" })}</h2>
          <p className="max-w-md text-[14px] text-ink-dim">
            {t({ en: "Rule → representation → experiment → intuition → algorithm → discovery.", zh: "规则 → 表示 → 实验 → 直觉 → 算法 → 发现。" })} <span className="font-mono text-[12px] text-muted">({available} {t({ en: "live experiments", zh: "个实时实验" })})</span>
          </p>
        </div>
        <ul className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
          {STUDIOS.map((s) => (
            <li key={s.href} className="bg-bg">
              <Link href={s.href} className="group flex h-full flex-col p-7 transition-colors hover:bg-bg2">
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-[11px] text-muted">{s.n}</span>
                  <span className="font-serif text-[18px] italic text-sage/70 group-hover:text-gold">{s.glyph}</span>
                </div>
                <h3 className="mt-8 font-serif text-[24px] text-ink group-hover:text-gold">{t(s.title)}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-dim">{t(s.text)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-y border-line bg-bg2">
        <div className="mx-auto grid max-w-[1400px] gap-8 px-6 py-16 md:grid-cols-[1fr_1.2fr] md:px-12">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">{t({ en: "Learning path", zh: "学习路径" })}</p>
            <h2 className="mt-3 font-serif text-[34px] leading-tight text-ink">CPSC 340 {t({ en: "Learning Path", zh: "学习路径" })}</h2>
            <p className="mt-4 text-[14.5px] leading-relaxed text-ink-dim">
              {t({
                en: "Six stages from a mathematical refresh to advanced models. Every concept explains why it exists, what it solves, how to derive it, how it fails — and ends with a transfer question. Built from publicly available course materials; not an official syllabus.",
                zh: "从数学复习到高级模型的六个阶段。每个概念都说明它为何存在、解决什么、如何推导、如何失败，并以一个迁移问题结束。基于公开课程资料构建，并非官方大纲。",
              })}
            </p>
            <Link href="/machine-learning/path" className="mt-6 inline-block border border-gold px-5 py-2.5 text-[14px] text-gold hover:bg-gold hover:text-bg">
              {t({ en: "Begin the path →", zh: "开始学习路径 →" })}
            </Link>
          </div>
          <ol className="grid grid-cols-2 gap-px self-center bg-line text-[13.5px] sm:grid-cols-3">
            {[
              { en: "Mathematical refresh", zh: "数学复习" },
              { en: "Learning as optimization", zh: "学习即优化" },
              { en: "Learning from data", zh: "从数据中学习" },
              { en: "Generalization", zh: "泛化" },
              { en: "Representation", zh: "表示" },
              { en: "Advanced models", zh: "高级模型" },
            ].map((s, i) => (
              <li key={s.en} className="bg-bg2 p-4">
                <span className="font-mono text-[11px] text-gold">{i + 1}</span>
                <div className="mt-1 text-ink">{t(s)}</div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-6 py-16 md:px-12">
        <div className="grid gap-8 md:grid-cols-3">
          {[
            { h: { en: "Real computation", zh: "真实计算" }, p: { en: "Every animation is produced by the mathematics it depicts — no pre-recorded videos, no predetermined results.", zh: "每个动画都由其所描绘的数学生成——没有预录视频，没有预设结果。" } },
            { h: { en: "Learning layers", zh: "分层学习" }, p: { en: "Follow intuition through mechanisms, mathematics, code and experiments. Selected topics add reconstruction and transfer.", zh: "从直觉出发，理解机制、数学、实现和实验。部分主题还可独立重建与迁移。" } },
            { h: { en: "Yours, locally", zh: "本地属于你" }, p: { en: "No accounts or servers. Saved work lives in your browser and exports as JSON.", zh: "无需账户或服务器。保存的内容存于浏览器，可导出为 JSON。" } },
          ].map((x) => (
            <div key={x.h.en} className="border-t border-line-strong pt-4">
              <h3 className="font-serif text-[20px] text-ink">{t(x.h)}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-dim">{t(x.p)}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-wrap gap-6 text-[13.5px]">
          <Link href="/knowledge-map" className="text-ink-dim underline decoration-line-strong underline-offset-4 hover:text-gold">
            {t({ en: "Explore the knowledge map", zh: "浏览知识图谱" })} →
          </Link>
          <Link href="/library" className="text-ink-dim underline decoration-line-strong underline-offset-4 hover:text-gold">
            {t({ en: "Open your library", zh: "打开个人库" })} →
          </Link>
        </div>
      </section>
    </main>
  );
}
