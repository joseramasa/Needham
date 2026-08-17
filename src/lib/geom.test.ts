import { describe, expect, it } from 'vitest';
import {
  aberrateCos,
  berryPhase,
  boostEvent,
  clairautConstant,
  estimatedK,
  eulerKappa,
  geodesicArea,
  geodesicCircumference,
  lorentzGamma,
  rapidityToBeta,
  sphericalCapSolidAngle,
  sphericalExcess,
} from './geom';

const close = (a: number, b: number, eps = 1e-10) => expect(a).toBeCloseTo(b, Math.round(-Math.log10(eps)));

describe('geodesicCircumference / geodesicArea', () => {
  it('plano: C = 2πr, A = πr²', () => {
    close(geodesicCircumference(1.2, 0), 2 * Math.PI * 1.2);
    close(geodesicArea(1.2, 0), Math.PI * 1.2 * 1.2);
  });

  it('esfera unidad: C = 2π sin r, A = 2π(1 − cos r)', () => {
    const r = Math.PI / 3;
    close(geodesicCircumference(r, 1), 2 * Math.PI * Math.sin(r));
    close(geodesicArea(r, 1), 2 * Math.PI * (1 - Math.cos(r)));
  });

  it('hiperbólico K=−1: C = 2π sinh r', () => {
    close(geodesicCircumference(0.8, -1), 2 * Math.PI * Math.sinh(0.8));
  });

  it('K estimada recupera K para r pequeño (expansión a orden r²)', () => {
    const r = 0.05;
    close(estimatedK(r, geodesicCircumference(r, 1)), 1, 1e-3);
    close(estimatedK(r, geodesicCircumference(r, -1)), -1, 1e-3);
    close(estimatedK(r, geodesicCircumference(r, 0)), 0, 1e-10);
  });
});

describe('eulerKappa', () => {
  it('fórmula de Euler: κ(φ) = k1 cos²φ + k2 sin²φ', () => {
    close(eulerKappa(2, -1, 0), 2);
    close(eulerKappa(2, -1, Math.PI / 2), -1);
    close(eulerKappa(2, -1, Math.PI / 4), 0.5);
  });
});

describe('aberrateCos', () => {
  it('β=0 no mueve; β→1 aplasta al polo de avance', () => {
    close(aberrateCos(0, 0), 0);
    close(aberrateCos(0.3, 0), 0.3);
    expect(aberrateCos(0, 0.9)).toBeGreaterThan(0.3);
    close(aberrateCos(1, 0.5), 1);
  });
});

describe('Lorentz / rapidez', () => {
  it('β = tanh φ, γ = cosh φ', () => {
    close(rapidityToBeta(0), 0);
    close(lorentzGamma(0), 1);
    const phi = 0.55;
    close(rapidityToBeta(phi), Math.tanh(phi));
    close(lorentzGamma(phi), Math.cosh(phi));
  });

  it('boost conserva el intervalo ct² − x²', () => {
    const { x, ct } = boostEvent(0.9, 1.45, 0.55);
    close(ct * ct - x * x, 1.45 * 1.45 - 0.9 * 0.9);
  });

  it('boost(φ=0) es la identidad', () => {
    const { x, ct } = boostEvent(0.4, 1.1, 0);
    close(x, 0.4);
    close(ct, 1.1);
  });
});

describe('Berry / casquete', () => {
  it('Ω = 2π(1 − cos θ), γ = −Ω/2', () => {
    const theta = Math.PI / 3;
    close(sphericalCapSolidAngle(theta), 2 * Math.PI * (1 - 0.5));
    close(berryPhase(theta), -Math.PI * 0.5);
    close(berryPhase(0), 0);
    close(sphericalCapSolidAngle(Math.PI), 4 * Math.PI);
  });
});

describe('Clairaut', () => {
  it('r · sin ψ en el ecuador con ψ=π/2 es 1', () => {
    close(clairautConstant(1, Math.PI / 2), 1);
    close(clairautConstant(1, 0.45), Math.sin(0.45));
  });
});

describe('Girard', () => {
  it('exceso = α+β+γ − π (área en la esfera unidad)', () => {
    close(sphericalExcess(Math.PI / 2, Math.PI / 2, Math.PI / 2), Math.PI / 2);
    close(sphericalExcess(Math.PI / 3, Math.PI / 3, Math.PI / 3), 0);
  });
});
