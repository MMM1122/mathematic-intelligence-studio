import { hexToRgb, type Palette, type View } from "./canvas";

const rgb = (c: string, fb: [number, number, number]): [number, number, number] => (c.startsWith("#") ? hexToRgb(c) : fb);

/**
 * Paint P(y = 1 | x) on a coarse grid (class 0 → c2, class 1 → gold, alpha ∝ confidence)
 * and trace the p = 0.5 boundary. Returns the offscreen canvas for reuse.
 */
export function drawProbabilityField(ctx: CanvasRenderingContext2D, v: View, pal: Palette, proba: (x: number, y: number) => number, cell = 6): Float32Array {
  const cols = Math.ceil(v.w / cell);
  const rows = Math.ceil(v.h / cell);
  const P = new Float32Array(cols * rows);
  const c0 = rgb(pal.c2, [143, 184, 201]);
  const c1 = rgb(pal.gold, [214, 183, 122]);
  const img = ctx.createImageData(cols, rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [x, y] = v.toWorld((c + 0.5) * cell, (r + 0.5) * cell);
      const p = proba(x, y);
      P[r * cols + c] = p;
      const col = p >= 0.5 ? c1 : c0;
      const a = Number.isFinite(p) ? Math.min(1, Math.abs(p - 0.5) * 2) : 0;
      const k = 4 * (r * cols + c);
      img.data[k] = col[0];
      img.data[k + 1] = col[1];
      img.data[k + 2] = col[2];
      img.data[k + 3] = Math.round(25 + 70 * a);
    }
  }
  const off = document.createElement("canvas");
  off.width = cols;
  off.height = rows;
  off.getContext("2d")!.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(off, 0, 0, cols * cell, rows * cell);
  ctx.restore();
  // boundary: cell edges where the predicted class changes
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const a = P[r * cols + c] >= 0.5;
      if (c + 1 < cols && a !== P[r * cols + c + 1] >= 0.5) {
        ctx.moveTo((c + 1) * cell, r * cell);
        ctx.lineTo((c + 1) * cell, (r + 1) * cell);
      }
      if (r + 1 < rows && a !== P[(r + 1) * cols + c] >= 0.5) {
        ctx.moveTo(c * cell, (r + 1) * cell);
        ctx.lineTo((c + 1) * cell, (r + 1) * cell);
      }
    }
  ctx.stroke();
  return P;
}

export function drawLabelledPoints(ctx: CanvasRenderingContext2D, v: View, pal: Palette, X: [number, number][], y: number[], hollow = false, r = 4) {
  for (let i = 0; i < X.length; i++) {
    const [px, py] = v.toPx(X[i][0], X[i][1]);
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    const col = y[i] ? pal.gold : pal.c2;
    if (hollow) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}
