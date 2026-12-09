import { describe, expect, it } from "vitest";

import {
  LIMITE_DISTANCIA_MINIMA,
  LIMITE_RAZAO_DISTANCIAS,
  classificarCor,
  corrigirPorBranco,
  deltaE76,
  mediaPixelsRgba,
  mediaRgb,
  rgbParaLab,
  type LAB,
} from "@/lib/colorUtils";

const lab = (l: number): LAB => ({ l, a: 0, b: 0 });
const negativo = lab(0);
const positivo = lab(100);

describe("colorUtils", () => {
  it("calcula a média dos pixels RGB ignorando o alfa", () => {
    expect(mediaPixelsRgba([10, 20, 30, 255, 30, 40, 50, 0])).toEqual({ r: 20, g: 30, b: 40 });
    expect(mediaRgb([{ r: 10, g: 20, b: 30 }, { r: 30, g: 40, b: 50 }])).toEqual({
      r: 20,
      g: 30,
      b: 40,
    });
  });

  it("corrige o branco canal a canal e limita cada canal a 255", () => {
    expect(corrigirPorBranco({ r: 100, g: 50, b: 255 }, { r: 200, g: 100, b: 200 })).toEqual({
      r: 127.5,
      g: 127.5,
      b: 255,
    });
  });

  it("converte branco e preto de sRGB para LAB D65", () => {
    expect(rgbParaLab({ r: 255, g: 255, b: 255 }).l).toBeCloseTo(100, 5);
    expect(rgbParaLab({ r: 0, g: 0, b: 0 })).toEqual({ l: 0, a: 0, b: 0 });
  });

  it("calcula ΔE76 como distância euclidiana", () => {
    expect(deltaE76({ l: 10, a: 20, b: 30 }, { l: 13, a: 24, b: 30 })).toBe(5);
  });

  it("não classifica sem as duas referências", () => {
    expect(classificarCor(lab(10), negativo, null).resultado).toBeNull();
    expect(classificarCor(lab(10), null, positivo).resultado).toBeNull();
  });

  it("retorna inconclusivo quando a menor distância é maior que 25", () => {
    const classificacao = classificarCor(lab(200), negativo, positivo);
    expect(LIMITE_DISTANCIA_MINIMA).toBe(25);
    expect(classificacao).toMatchObject({ resultado: "inconclusivo", motivo: "longe_das_referencias" });
  });

  it("aceita a referência mais próxima quando a menor distância é exatamente 25", () => {
    expect(classificarCor(lab(25), negativo, positivo).resultado).toBe("negativo");
  });

  it("retorna inconclusivo quando m / o é maior que 0.7", () => {
    const classificacao = classificarCor(lab(15), lab(0), lab(35));
    expect(LIMITE_RAZAO_DISTANCIAS).toBe(0.7);
    expect(classificacao).toMatchObject({ resultado: "inconclusivo", motivo: "entre_referencias" });
  });

  it("classifica normalmente quando m / o é exatamente 0.7", () => {
    expect(classificarCor(lab(14), lab(0), lab(34)).resultado).toBe("negativo");
  });

  it("classifica negativo quando dn é menor que dp", () => {
    expect(classificarCor(lab(10), negativo, positivo).resultado).toBe("negativo");
  });

  it("classifica positivo quando dp é menor que dn", () => {
    expect(classificarCor(lab(90), negativo, positivo).resultado).toBe("positivo");
  });
});
