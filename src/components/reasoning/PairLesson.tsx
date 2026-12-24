"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useT, type L } from "@/i18n";
import { Btn, Note } from "@/components/controls";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { LearningLayers } from "@/components/learning/LearningLayers";
import type { LearningContent } from "@/components/learning/types";
import { usePlayback } from "@/components/visualizations/useCanvas";
import type { ExperimentMeta } from "@/data/experiment-registry";
import type { V2 } from "@/lib/linear-algebra/maps2d";
import type { Challenge } from "@/lib/reasoning/challenge";
import { vecText } from "@/lib/reasoning/format";
import { CONDITION_PARTS } from "@/lib/reasoning/research-log";
import { autoExtent, type VisualObject } from "@/lib/reasoning/scene";
import type { Derivation, EquationBlock, SymbolRegistry, SymbolValues } from "@/lib/reasoning/types";
import { analyzePair, rotate2, type PairAnalysis, type VectorPair } from "@/lib/reasoning/vector-pair";
import type { Preset } from "@/data/reasoning/dot-product";
import { useDiscoveries } from "@/stores/discoveries";
import { useResearchMode } from "@/stores/research-mode";
import { useVectorPair, type VectorName } from "@/stores/vector-pair";
import { ConnectionsPanel } from "./ConnectionsPanel";
import { DerivationStepper, currentStep, useStepper } from "./DerivationStepper";
import { DiscoveryNote } from "./DiscoveryNote";
import { NumericalComputation } from "./DynamicEquation";
import { SymbolFocusProvider } from "./focus";
import { FormulaParts, InteractiveFormula } from "./InteractiveFormula";
import { ALL_MODES, MathWorkspace, type LearningMode, type WorkspaceSection } from "./MathWorkspace";
import { MathScratchpad } from "./MathScratchpad";
import { PredictionChallenge, useChallenges } from "./PredictionChallenge";
import { ReconstructFromMemory } from "./ReconstructFromMemory";
import { ResearchBanner } from "./ResearchBanner";
import { SymbolInspector } from "./SymbolInspector";
import { VectorCanvas, type CanvasHandle } from "./VectorCanvas";
import { VectorControls } from "./VectorControls";

export interface PairLessonConfig {
  meta: ExperimentMeta;
  concept: string;
  registry: SymbolRegistry;
  values: SymbolValues;
  formulas: { id: string; title: L; tex: string }[];
  blocks: EquationBlock[];
  derivations: Derivation[];
  scene: (ctx: { extent: number; derivation: string | null }) => VisualObject[];
  /** Objects that would give the answer away while the learner is predicting. */
  resultObjects: string[];
  challenges: Challenge[];
  presets: Preset[];
  defaults: VectorPair;
  assumptions: L[];
  counterexamples: string[];
  learning: LearningContent;
  interpretation: L;
  /** Extra numerical state to save alongside the vectors. */
  extraState?: Record<string, unknown>;
  onRestoreExtra?: (s: Record<string, unknown>) => void;
  /** Handles besides the tips of a and b. */
  extraHandles?: CanvasHandle[];
  extraPoints?: V2[];
  /** Rendered above the formulas, for example the choice of viewpoint. */
  lead?: ReactNode;
  /** Synchronised second view, shown under the canvas. */
  companion?: ReactNode;
  extraSections?: WorkspaceSection[];
}

const isV2 = (v: unknown): v is V2 => Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === "number" && Number.isFinite(x));
/** Accept current saves {a, b} and older Dot Product & Projection saves {u, v}, where v was projected onto u. */
export function readSavedPair(s: Record<string, unknown> | undefined): VectorPair | null {
  if (!s) return null;
  if (isV2(s.a) && isV2(s.b)) return { a: s.a, b: s.b };
  if (isV2(s.u) && isV2(s.v)) return { a: s.v, b: s.u };
  return null;
}

/** Discoveries are judged on what the learner did, so presets never trigger them. */
function discoveryFor(before: PairAnalysis, after: PairAnalysis, which: VectorName): string | null {
  if (after.relation === "orthogonal" && before.relation !== "orthogonal") return "orthogonal";
  if (which === "b" && before.nb > 0 && after.nb > 0 && after.dot !== 0) {
    const sameLine = Math.abs(before.b[0] * after.b[1] - before.b[1] * after.b[0]) <= 1e-9 * before.nb * after.nb;
    if (sameLine && Math.abs(before.nb - after.nb) > 1e-6 * before.nb) return "scale-invariance";
  }
  return null;
}

/** Everything a lesson about two vectors shares: one state, six modes, linked representations. */
export function PairLesson(c: PairLessonConfig) {
  const t = useT();
  const { a, b, locked, set, setPair, setLocked } = useVectorPair();
  const q = useMemo(() => analyzePair({ a, b }), [a, b]);
  const [modeRaw, setMode] = useState<LearningMode>("visual");
  const [annotated, setAnnotated] = useState(true);
  const [hiding, setHiding] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [picked, setPicked] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** The learner's own vectors, kept while a challenge uses its own. */
  const own = useRef<VectorPair | null>(null);
  const discover = useDiscoveries((s) => s.discover);
  const research = useResearchMode();
  const parts = research.enabled ? CONDITION_PARTS[research.condition] : CONDITION_PARTS.D;
  const modes: LearningMode[] = parts.reasoning ? ALL_MODES : ["visual", "challenge"];
  const mode = modes.includes(modeRaw) ? modeRaw : "visual";

  const { onRestoreExtra } = c;
  const experimentId = c.meta.id;
  useEffect(() => {
    const s = loadSavedParams<Record<string, unknown>>(experimentId) as Record<string, unknown> | undefined;
    const p = readSavedPair(s);
    if (!s || !p) return;
    setPair(p.a, p.b);
    onRestoreExtra?.(s);
    // run once: the ?load= link is applied when the workspace opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const derivation = c.derivations[Math.min(picked, c.derivations.length - 1)];
  const stepper = useStepper(derivation.id, derivation.steps.length);
  const step = mode === "derivation" ? currentStep(derivation, stepper) : null;
  const ch = useChallenges(experimentId, c.challenges, q, (p) => {
    own.current ??= { a, b };
    setPair(p.a, p.b);
  });
  const masked = mode === "challenge" && !ch.revealed && ch.challenge.kind !== "explain";

  const edit = (w: VectorName, v: V2) => {
    const next = analyzePair({ a, b, [w]: v } as VectorPair);
    set(w, v);
    if (locked !== w && mode !== "challenge") {
      const d = discoveryFor(q, next, w);
      if (d) discover(d);
    }
    research.count("interactions");
  };
  const changeMode = (m: LearningMode) => {
    if (mode === "challenge" && m !== "challenge" && own.current) {
      setPair(own.current.a, own.current.b);
      own.current = null;
    }
    setHiding(false);
    setMode(m);
  };

  const pb = usePlayback((k) => {
    const s = useVectorPair.getState();
    s.set("a", rotate2(s.a, k * 0.01));
  }, 60);
  useSpaceToPlay(pb.toggle);

  const guessing = mode === "challenge" && ch.challenge.kind === "vector";
  const points: V2[] = [a, b, ...(q.p ? [q.p] : []), ...(q.bHat ? [q.bHat] : []), ...(guessing ? [ch.guess] : []), ...(c.extraPoints ?? [])];
  const extent = autoExtent(points);
  const objects = c.scene({ extent, derivation: mode === "derivation" ? derivation.id : null }).filter((o) => !masked || !c.resultObjects.includes(o.id));
  if (guessing) objects.push({ id: "guess", role: "neutral", shape: { type: "arrow", from: [0, 0], to: ch.guess }, dash: [4, 4], width: 2, label: t({ en: "your prediction", zh: "你的预测" }) });

  const tip = (w: VectorName): CanvasHandle => ({
    id: w,
    role: w,
    at: q[w],
    locked: locked === w || (mode === "challenge" && ch.challenge.kind !== "construct" && !ch.revealed),
    label: t({ en: `Vector ${w}, tip at ${vecText(q[w], 2)}${locked === w ? ", locked" : ""}. Arrow keys move it; hold Shift for larger steps.`, zh: `向量 ${w}，端点 ${vecText(q[w], 2)}${locked === w ? "，已锁定" : ""}。方向键移动，按住 Shift 加大步长。` }),
    onMove: (v) => edit(w, v),
  });
  const handles: CanvasHandle[] = [tip("b"), tip("a"), ...(mode === "challenge" ? [] : (c.extraHandles ?? []))];
  if (guessing && !ch.revealed) handles.push({ id: "guess", role: "neutral", at: ch.guess, label: t({ en: `Your prediction, at ${vecText(ch.guess, 2)}. Arrow keys move it.`, zh: `你的预测，位于 ${vecText(ch.guess, 2)}。方向键移动。` }), onMove: ch.setGuess });

  const getState = () => ({ a, b, ...c.extraState });
  const restore = (s: Record<string, unknown>) => {
    const p = readSavedPair(s);
    if (p) setPair(p.a, p.b);
    onRestoreExtra?.(s);
  };

  const showAllFormulas = mode === "visual" || mode === "formula" || mode === "numerical";
  const mainFormulas = (
    <div>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        {c.lead ?? <span />}
        {!hiding && parts.linked && <Btn active={annotated} onClick={() => setAnnotated(!annotated)} title={t({ en: "Formula Anatomy: show or hide annotations", zh: "公式剖析：显示或隐藏注释" })}>{t({ en: "Formula Anatomy", zh: "公式剖析" })}</Btn>}
      </div>
      {hiding ? (
        <p className="border border-dashed border-line-strong px-3 py-6 text-center text-[13.5px] text-ink-dim">{t({ en: "Formulas hidden while you reconstruct one.", zh: "重建公式期间，公式已隐藏。" })}</p>
      ) : (
        <div className="space-y-3">
          {(showAllFormulas ? c.formulas : c.formulas.slice(0, 1)).map((f, i) => (
            <div key={f.id}>
              <div className="text-[12.5px] text-muted">{t(f.title)}</div>
              <InteractiveFormula tex={f.tex} annotated={annotated && parts.linked} main={i === 0} />
              {annotated && mode === "formula" && <FormulaParts tex={f.tex} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const inspector = parts.linked && !hiding && <div className="mt-4 min-h-[88px] border-t border-line pt-3"><SymbolInspector /></div>;
  let body: ReactNode = null;
  if (mode === "visual") body = <>{inspector}{!hiding && <p className="mt-3 border-t border-line pt-3 text-[14px] leading-relaxed text-ink">{t(c.interpretation)}</p>}</>;
  else if (mode === "formula") body = <>{inspector}<div className="mt-4 border-t border-line pt-4"><ReconstructFromMemory key={c.formulas[0].id} formulas={c.formulas} hiding={hiding} onHide={setHiding} /></div></>;
  else if (mode === "derivation")
    body = (
      <div className="mt-4 border-t border-line pt-4">
        {c.derivations.length > 1 && (
          <div className="mb-3 flex flex-wrap gap-1">
            {c.derivations.map((d, i) => <Btn key={d.id} active={i === picked} onClick={() => { setPicked(i); stepper.setReversed(false); }}>{t(d.title)}</Btn>)}
          </div>
        )}
        <DerivationStepper key={derivation.id} derivation={derivation} stepper={stepper} annotated={annotated} />
        {inspector}
      </div>
    );
  else if (mode === "numerical") body = <div className="mt-4 space-y-6 border-t border-line pt-4">{c.blocks.slice(0, 1).map((x) => <NumericalComputation key={x.id} blocks={[x]} />)}</div>;
  else if (mode === "challenge") body = <div className="mt-4 border-t border-line pt-4"><PredictionChallenge api={ch} total={c.challenges.length} q={q} onDemo={(p) => setPair(p.a, p.b)} /></div>;
  else body = <div className="mt-4 border-t border-line pt-4"><ConnectionsPanel concept={c.concept} assumptions={c.assumptions} counterexamples={c.counterexamples} /></div>;

  const textOnly = (
    <div className="space-y-3 text-[15px] leading-relaxed text-ink">
      <p>{t(c.learning.intuition)}</p>
      <p>{t(c.interpretation)}</p>
    </div>
  );
  const panel = (
    <>
      {parts.formulas ? mainFormulas : mode === "challenge" ? null : textOnly}
      {!parts.linked && parts.formulas && mode === "visual" ? <div className="mt-4 border-t border-line pt-4">{textOnly}</div> : body}
    </>
  );

  const sections: WorkspaceSection[] = [];
  // in numerical mode the first calculation is already beside the canvas
  const remaining = mode === "numerical" ? c.blocks.slice(1) : c.blocks;
  if (parts.formulas && !masked && !hiding && remaining.length > 0)
    sections.push({ id: "computation", title: { en: "Numerical computation", zh: "数值计算" }, node: <NumericalComputation blocks={remaining} /> });
  if (parts.reasoning) {
    sections.push(...(c.extraSections ?? []));
    sections.push(
      {
        id: "exercises",
        title: { en: "Exercises", zh: "练习" },
        node: (
          <ul className="grid gap-x-8 gap-y-1 md:grid-cols-2">
            {c.challenges.map((x, i) => (
              <li key={x.id}>
                <button type="button" className="py-1 text-left text-[14px] text-ink underline decoration-line-strong underline-offset-4 hover:text-gold" onClick={() => { changeMode("challenge"); ch.open(i); document.getElementById("mode-challenge")?.scrollIntoView({ block: "center" }); }}>
                  {i + 1}. {t(TASK_LABEL[x.kind])}: {t(EXERCISE_NAME[x.id] ?? x.prompt)}
                </button>
              </li>
            ))}
          </ul>
        ),
      },
      { id: "scratchpad", title: { en: "Scratchpad", zh: "草稿本" }, node: <MathScratchpad workspace={c.meta.id} title={c.meta.title.en} getState={getState} onRestore={restore} /> },
      { id: "layers", title: { en: "Read more", zh: "延伸阅读" }, node: <LearningLayers content={c.learning} /> },
    );
  }

  return (
    <SymbolFocusProvider registry={c.registry} values={c.values} guide={step?.focus} showValues={!masked} linked={parts.linked}>
      <MathWorkspace
        meta={c.meta}
        mode={mode}
        modes={modes}
        onMode={changeMode}
        banner={research.enabled ? <ResearchBanner /> : undefined}
        canvasBoxRef={boxRef}
        compact={!!c.companion && !masked}
        canvas={
          parts.canvas ? (
            <VectorCanvas
              objects={objects}
              handles={handles}
              extent={extent}
              reveal={step?.reveal && !stepper.showAll ? step.reveal : null}
              showGrid={showGrid}
              canvasRef={canvasRef}
              ariaLabel={`${t(c.meta.title)}. a = ${vecText(a, 2)}, b = ${vecText(b, 2)}. ${masked ? "" : t(c.interpretation)}`}
            />
          ) : null
        }
        controls={
          <>
            {!masked && c.companion}
            <VectorControls q={q} locked={locked} onSet={edit} onLock={setLocked} presets={c.presets} onPreset={(p) => { own.current = null; setPair(p.pair.a, p.pair.b); }} showMeasures={!masked} />
            <ExperimentControls
              experimentId={c.meta.id}
              title={t(c.meta.title)}
              playback={{ ...pb, restart: () => setPair(c.defaults.a, c.defaults.b), stepForward: () => set("a", rotate2(a, 0.1)), stepBack: () => set("a", rotate2(a, -0.1)), canBack: true, clock: t({ en: "rotate a", zh: "旋转 a" }) }}
              onReset={() => { setLocked(null); setPair(c.defaults.a, c.defaults.b); }}
              onRandomize={() => {
                const r = () => Math.round((Math.random() * 8 - 4) * 2) / 2;
                setPair(locked === "a" ? a : [r(), r()], locked === "b" ? b : [r(), r()]);
              }}
              toggles={{ grid: [showGrid, setShowGrid] }}
              fullscreenRef={boxRef}
              canvasRef={canvasRef}
              getState={getState}
            />
          </>
        }
        panel={panel}
        sections={sections}
      />
      {q.relation === "zero-vector" && <div className="sr-only" role="status"><Note>{t({ en: "One vector is zero. The angle is undefined.", zh: "有一个向量为零，夹角无定义。" })}</Note></div>}
      <DiscoveryNote />
    </SymbolFocusProvider>
  );
}

const TASK_LABEL: Record<Challenge["kind"], L> = {
  choice: { en: "Predict", zh: "预测" },
  number: { en: "Compute", zh: "计算" },
  vector: { en: "Draw", zh: "作图" },
  construct: { en: "Construct", zh: "构造" },
  explain: { en: "Explain", zh: "解释" },
};
const EXERCISE_NAME: Record<string, L> = {
  sign: { en: "the sign of a dot product", zh: "点积的符号" },
  "obtuse-value": { en: "a dot product with a negative component", zh: "含负分量的点积" },
  doubling: { en: "doubling one vector", zh: "把一个向量加倍" },
  normalise: { en: "normalising one vector", zh: "单位化一个向量" },
  "same-product": { en: "two pairs with one product", zh: "点积相同的两对向量" },
  "angle-only": { en: "changing only the angle", zh: "只改变夹角" },
  "find-error": { en: "the first wrong line", zh: "最先出错的一行" },
  "missing-step": { en: "a missing line in the proof", zh: "证明中缺失的一行" },
  "explain-equivalence": { en: "why the two definitions agree", zh: "两个定义为何一致" },
  draw: { en: "the projected vector", zh: "投影向量" },
  rescale: { en: "rescaling the direction vector", zh: "缩放方向向量" },
  scalar: { en: "a negative or positive scalar projection", zh: "标量投影" },
  "vector-or-scalar": { en: "which expression is a vector", zh: "哪个表达式是向量" },
  assumption: { en: "the violated assumption", zh: "被违反的假设" },
  "construct-behind": { en: "a shadow of length 2 pointing backwards", zh: "长度为 2 的反向投影" },
  "missing-derivative": { en: "the missing derivative", zh: "缺失的导数" },
  twice: { en: "the square of I − P", zh: "I − P 的平方" },
  "explain-closest": { en: "why perpendicular means closest", zh: "为何垂直即最近" },
};
