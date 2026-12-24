// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DotProduct from "@/components/experiments/foundations/DotProduct";
import VectorsProjection from "@/components/experiments/foundations/VectorsProjection";
import { useResearchMode } from "@/stores/research-mode";
import { useVectorPair } from "@/stores/vector-pair";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }), usePathname: () => "/" }));

const W = 800;
const H = 600;

beforeEach(() => {
  // jsdom has no layout, so give the canvas a fixed size and observe it once
  vi.stubGlobal("ResizeObserver", class {
    constructor(private cb: () => void) {}
    observe() { this.cb(); }
    unobserve() {}
    disconnect() {}
  });
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(W);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(H);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, right: W, bottom: H, width: W, height: H, x: 0, y: 0, toJSON: () => ({}) } as DOMRect);
  // drawing itself is checked in the browser; here only the links between representations matter
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  Element.prototype.scrollIntoView = () => {};
  useVectorPair.setState({ a: [3, 2], b: [2, 1], t: 0.5, locked: null });
});
afterEach(() => {
  cleanup();
  useResearchMode.setState(useResearchMode.getInitialState(), true);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const user = () => userEvent.setup();
const mode = (name: string) => screen.getByRole("tab", { name });
const glyph = (id: string) => document.querySelector(`.formula-main [data-sym="${id}"]`)!;
const canvasSymbol = () => document.querySelector("[data-active-symbol]")!.getAttribute("data-active-symbol");
const handle = (id: string) => document.querySelector<HTMLButtonElement>(`[data-handle="${id}"]`)!;
const equation = () => document.querySelector("[data-equation]")!.textContent!;
const pageText = () => document.body.textContent!;

describe("Dot Product", () => {
  it("highlights the canvas when a formula symbol is hovered, and the formula when a vector is", async () => {
    render(<DotProduct />);
    fireEvent.pointerOver(glyph("a"));
    expect(canvasSymbol()).toBe("a");
    expect(glyph("a").classList.contains("is-active")).toBe(true);
    fireEvent.pointerLeave(glyph("a").closest(".formula")!);

    fireEvent.pointerEnter(handle("b"));
    expect(glyph("b").classList.contains("is-active")).toBe(true);
    expect(glyph("a").classList.contains("is-active")).toBe(false);
  });

  it("links a click on the drawn arrow to its symbol", () => {
    render(<DotProduct />);
    const tip = handle("a").style;
    // halfway along a, away from the draggable tip
    const x = (400 + parseFloat(tip.left)) / 2;
    const y = (300 + parseFloat(tip.top)) / 2;
    fireEvent.click(document.querySelector("canvas")!, { clientX: x, clientY: y });
    expect(canvasSymbol()).toBe("a");
    expect(within(screen.getByTestId("symbol-inspector")).getByText(/Vector a/)).toBeTruthy();
  });

  it("explains a selected symbol, then the subexpression around it", async () => {
    render(<DotProduct />);
    await user().click(mode("Formula"));
    const na = [...document.querySelectorAll('.formula [data-sym="na"] [data-sym="a"]')][0];
    fireEvent.click(na);
    expect(screen.getByTestId("symbol-inspector").textContent).toContain("Vector a");
    fireEvent.click(na);
    expect(screen.getByTestId("symbol-inspector").textContent).toContain("Magnitude of a");
  });

  it("updates every calculation when a component changes", async () => {
    render(<DotProduct />);
    await user().click(mode("Numerical"));
    expect(equation()).toContain("8");
    fireEvent.change(screen.getByLabelText("a₁"), { target: { value: "-7" } });
    expect(useVectorPair.getState().a).toEqual([-7, 2]);
    expect(equation()).toContain("−12");
  });

  it("moves a vector with the arrow keys and respects its lock", async () => {
    render(<DotProduct />);
    handle("a").focus();
    fireEvent.keyDown(handle("a"), { key: "ArrowRight" });
    const moved = useVectorPair.getState().a;
    expect(moved[0]).toBeGreaterThan(3);
    await user().click(screen.getByRole("button", { name: "Lock a" }));
    fireEvent.keyDown(handle("a"), { key: "ArrowRight" });
    expect(useVectorPair.getState().a).toEqual(moved);
  });

  it("keeps the vectors when the mode changes", async () => {
    const u = user();
    render(<DotProduct />);
    fireEvent.change(screen.getByLabelText("b₂"), { target: { value: "4" } });
    for (const m of ["Formula", "Derivation", "Numerical", "Connections", "Visual"]) await u.click(mode(m));
    expect(useVectorPair.getState()).toMatchObject({ a: [3, 2], b: [2, 4] });
  });

  it("walks a derivation step by step and justifies each step", async () => {
    const u = user();
    render(<DotProduct />);
    await u.click(mode("Derivation"));
    const d = screen.getByTestId("derivation");
    const count = () => within(d).getByTestId("step-count").textContent!;
    expect(count()).toMatch(/^0\//);
    await u.click(within(d).getByRole("button", { name: "Next step" }));
    expect(count()).toMatch(/^1\//);
    await u.click(within(d).getByRole("button", { name: "Why is this step valid?" }));
    expect(within(d).getByText(/Rule used/)).toBeTruthy();
    await u.click(within(d).getByRole("button", { name: "Previous step" }));
    expect(count()).toMatch(/^0\//);
    await u.click(within(d).getByRole("button", { name: "Show all steps" }));
    expect(d.querySelectorAll("li").length).toBe(Number(count().split("/")[1]) + 1);
  });

  it("explains a zero vector instead of showing a number", async () => {
    render(<DotProduct />);
    await user().click(mode("Numerical"));
    fireEvent.change(screen.getByLabelText("a₁"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("a₂"), { target: { value: "0" } });
    expect(pageText()).toMatch(/zero vector has no direction/i);
    expect(pageText()).not.toMatch(/NaN|Infinity/);
    expect(pageText()).not.toContain("90°.");
  });
});

describe("Projection Laboratory", () => {
  it("hides the result until a prediction is committed", async () => {
    const u = user();
    render(<VectorsProjection />);
    await u.click(mode("Challenge"));
    expect(document.querySelector("[data-equation='projection'], [data-equation='vector']")).toBeNull();
    const c = screen.getByTestId("challenge");
    expect(within(c).queryByText(/Computed:/)).toBeNull();
    fireEvent.change(within(c).getByLabelText("Predicted x"), { target: { value: "3.2" } });
    fireEvent.change(within(c).getByLabelText("Predicted y"), { target: { value: "1.6" } });
    await u.click(within(c).getByRole("button", { name: "Commit and reveal" }));
    expect(within(c).getByText(/matches the computed result/)).toBeTruthy();
    expect(within(c).getByText(/Computed:/)).toBeTruthy();
  });

  it("returns the learner's own vectors after a challenge", async () => {
    const u = user();
    render(<VectorsProjection />);
    await u.click(mode("Challenge"));
    const start = useVectorPair.getState().a;
    for (let i = 0; i < 4; i++) await u.click(screen.getByRole("button", { name: /Next question/ }));
    await u.click(mode("Visual"));
    expect(useVectorPair.getState().a).toEqual(start);
    expect(useVectorPair.getState().b).toEqual([2, 1]);
  });

  it("shows the same projection through geometry, optimization and matrices", async () => {
    const u = user();
    render(<VectorsProjection />);
    await u.click(mode("Numerical"));
    for (const lens of ["Geometry", "Optimization", "Matrix"]) {
      await u.click(screen.getByRole("radio", { name: lens }));
      if (lens !== "Optimization") expect(equation()).toMatch(/3\.2,\s*1\.6/);
      else expect(pageText()).toContain("t* = 1.6");
    }
    expect(useVectorPair.getState()).toMatchObject({ a: [3, 2], b: [2, 1] });
  });

  it("moves to the minimum of f(t)", async () => {
    const u = user();
    render(<VectorsProjection />);
    await u.click(screen.getByRole("radio", { name: "Optimization" }));
    await u.click(screen.getByRole("button", { name: "Go to the minimum" }));
    expect(useVectorPair.getState().t).toBeCloseTo(1.6, 9);
  });

  it("points the canvas at the symbol of the current derivation step", async () => {
    const u = user();
    render(<VectorsProjection />);
    await u.click(mode("Derivation"));
    await u.click(within(screen.getAllByTestId("derivation")[0]).getByRole("button", { name: "Next step" }));
    expect(canvasSymbol()).toBe("bhat");
  });

  it("explains b = 0 and blocks the derivation", async () => {
    const u = user();
    render(<VectorsProjection />);
    await u.click(screen.getByRole("button", { name: "b = 0" }));
    await u.click(mode("Derivation"));
    expect(screen.getAllByText(/does not apply to the current values/).length).toBeGreaterThan(0);
    expect(pageText()).not.toMatch(/NaN|Infinity/);
  });
});

describe("Research Mode", () => {
  it("is off by default and records nothing", async () => {
    const u = user();
    render(<DotProduct />);
    expect(useResearchMode.getState().enabled).toBe(false);
    await u.click(mode("Challenge"));
    await u.click(screen.getAllByRole("radio")[0]);
    await u.click(screen.getByRole("button", { name: "Commit and reveal" }));
    expect(useResearchMode.getState().records).toEqual([]);
  });
  it("shows a static condition without the canvas", () => {
    act(() => useResearchMode.setState({ enabled: true, condition: "A" }));
    render(<DotProduct />);
    expect(document.querySelector("canvas")).toBeNull();
    expect(document.querySelector(".formula-main")).not.toBeNull();
  });
});
