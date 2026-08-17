/** Fórmulas exactas usadas por las visualizaciones. Puras: testeables sin DOM. */

export function geodesicCircumference(r: number, K: number): number {
  if (Math.abs(K) < 1e-6) return 2 * Math.PI * r;
  if (K > 0) {
    const s = Math.sqrt(K);
    return ((2 * Math.PI) / s) * Math.sin(s * r);
  }
  const s = Math.sqrt(-K);
  return ((2 * Math.PI) / s) * Math.sinh(s * r);
}

export function geodesicArea(r: number, K: number): number {
  if (Math.abs(K) < 1e-6) return Math.PI * r * r;
  if (K > 0) {
    const s = Math.sqrt(K);
    return ((2 * Math.PI) / K) * (1 - Math.cos(s * r));
  }
  const s = Math.sqrt(-K);
  return ((2 * Math.PI) / -K) * (Math.cosh(s * r) - 1);
}

export function estimatedK(r: number, C: number): number {
  if (r <= 0) return 0;
  return (3 * (2 * Math.PI * r - C)) / (Math.PI * r * r * r);
}

export function eulerKappa(k1: number, k2: number, phi: number): number {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  return k1 * c * c + k2 * s * s;
}

export function aberrateCos(cosTheta: number, beta: number): number {
  return (cosTheta + beta) / (1 + beta * cosTheta);
}

export function rapidityToBeta(phi: number): number {
  return Math.tanh(phi);
}

export function lorentzGamma(phi: number): number {
  return Math.cosh(phi);
}

export function boostEvent(x: number, ct: number, phi: number): { x: number; ct: number } {
  const ch = Math.cosh(phi);
  const sh = Math.sinh(phi);
  return { x: x * ch - ct * sh, ct: ct * ch - x * sh };
}

export function sphericalCapSolidAngle(theta: number): number {
  return 2 * Math.PI * (1 - Math.cos(theta));
}

export function berryPhase(theta: number): number {
  return -sphericalCapSolidAngle(theta) / 2;
}

export function clairautConstant(r: number, psi: number): number {
  return r * Math.sin(psi);
}

export function sphericalExcess(alpha: number, beta: number, gamma: number): number {
  return alpha + beta + gamma - Math.PI;
}
