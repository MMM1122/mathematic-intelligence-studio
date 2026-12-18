import { describe, expect, it } from "vitest";
import { texToPlainText } from "@/lib/a11y/tex-label";

describe("texToPlainText", () => {
  it("names Greek letters and keeps \\text content", () => {
    expect(texToPlainText("\\eta \\text{ (learning rate)}")).toBe("eta (learning rate)");
    expect(texToPlainText("\\beta")).toBe("beta");
  });
  it("flattens subscripts, operators and functions", () => {
    expect(texToPlainText("\\log_{10}\\lambda")).toBe("log 10 lambda");
    expect(texToPlainText("\\lambda_{\\text{ridge}}")).toBe("lambda ridge");
    expect(texToPlainText("\\operatorname{Re} c")).toBe("Re c");
    expect(texToPlainText("\\theta_1(0)")).toBe("theta 1(0)");
    expect(texToPlainText("\\Delta t")).toBe("Delta t");
  });
});
