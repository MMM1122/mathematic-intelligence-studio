export type V3 = [number, number, number];

export interface LorenzParams {
  sigma: number;
  rho: number;
  beta: number;
}

export const LORENZ_CLASSIC: LorenzParams = { sigma: 10, rho: 28, beta: 8 / 3 };

export function lorenzDerivative([x, y, z]: V3, p: LorenzParams): V3 {
  return [p.sigma * (y - x), x * (p.rho - z) - y, x * y - p.beta * z];
}

/** Classical fourth-order Runge–Kutta step with fixed dt (simulation time, not frame time). */
export function rk4Step(s: V3, dt: number, p: LorenzParams): V3 {
  const k1 = lorenzDerivative(s, p);
  const k2 = lorenzDerivative([s[0] + (dt / 2) * k1[0], s[1] + (dt / 2) * k1[1], s[2] + (dt / 2) * k1[2]], p);
  const k3 = lorenzDerivative([s[0] + (dt / 2) * k2[0], s[1] + (dt / 2) * k2[1], s[2] + (dt / 2) * k2[2]], p);
  const k4 = lorenzDerivative([s[0] + dt * k3[0], s[1] + dt * k3[1], s[2] + dt * k3[2]], p);
  return [
    s[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    s[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    s[2] + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
  ];
}

export function integrateLorenz(s0: V3, p: LorenzParams, dt: number, steps: number): V3[] {
  const out: V3[] = [s0];
  let s = s0;
  for (let i = 0; i < steps; i++) {
    s = rk4Step(s, dt, p);
    out.push(s);
  }
  return out;
}

export function distance3(a: V3, b: V3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
