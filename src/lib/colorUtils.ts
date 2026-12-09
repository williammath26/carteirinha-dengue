export const LIMITE_DISTANCIA_MINIMA = 25;
export const LIMITE_RAZAO_DISTANCIAS = 0.7;

export type ResultadoDengue = "negativo" | "positivo" | "inconclusivo";

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface LAB {
  l: number;
  a: number;
  b: number;
}

export interface ClassificacaoCor {
  resultado: ResultadoDengue | null;
  distanciaNegativo: number | null;
  distanciaPositivo: number | null;
  motivo: "sem_referencias" | "longe_das_referencias" | "entre_referencias" | "classificado";
}

const limitar = (valor: number, minimo: number, maximo: number) =>
  Math.min(maximo, Math.max(minimo, valor));

/** Média aritmética de várias amostras RGB. */
export function mediaRgb(amostras: readonly RGB[]): RGB {
  if (amostras.length === 0) {
    throw new Error("É necessária ao menos uma amostra para calcular a média.");
  }

  const total = amostras.reduce(
    (soma, cor) => ({ r: soma.r + cor.r, g: soma.g + cor.g, b: soma.b + cor.b }),
    { r: 0, g: 0, b: 0 },
  );

  return {
    r: total.r / amostras.length,
    g: total.g / amostras.length,
    b: total.b / amostras.length,
  };
}

/** Média dos canais RGB de um buffer RGBA. O canal alfa é ignorado. */
export function mediaPixelsRgba(pixels: Uint8ClampedArray | readonly number[]): RGB {
  if (pixels.length === 0 || pixels.length % 4 !== 0) {
    throw new Error("O buffer deve conter pixels RGBA completos.");
  }

  let r = 0;
  let g = 0;
  let b = 0;
  const quantidade = pixels.length / 4;

  for (let indice = 0; indice < pixels.length; indice += 4) {
    r += pixels[indice] ?? 0;
    g += pixels[indice + 1] ?? 0;
    b += pixels[indice + 2] ?? 0;
  }

  return { r: r / quantidade, g: g / quantidade, b: b / quantidade };
}

/** Corrige cada canal pelo branco medido, limitando o resultado a 255. */
export function corrigirPorBranco(cor: RGB, branco: RGB | null): RGB {
  if (!branco) return { ...cor };

  const corrigirCanal = (valor: number, referencia: number) => {
    if (referencia <= 0) return valor <= 0 ? 0 : 255;
    return limitar((valor * 255) / referencia, 0, 255);
  };

  return {
    r: corrigirCanal(cor.r, branco.r),
    g: corrigirCanal(cor.g, branco.g),
    b: corrigirCanal(cor.b, branco.b),
  };
}

/** Converte sRGB (0–255) para CIE LAB, iluminante D65. */
export function rgbParaLab(cor: RGB): LAB {
  const linearizar = (canal: number) => {
    const normalizado = limitar(canal, 0, 255) / 255;
    return normalizado <= 0.04045
      ? normalizado / 12.92
      : ((normalizado + 0.055) / 1.055) ** 2.4;
  };

  const r = linearizar(cor.r) * 100;
  const g = linearizar(cor.g) * 100;
  const b = linearizar(cor.b) * 100;

  const x = r * 0.4124564 + g * 0.3575761 + b * 0.1804375;
  const y = r * 0.2126729 + g * 0.7151522 + b * 0.072175;
  const z = r * 0.0193339 + g * 0.119192 + b * 0.9503041;

  const delta = 6 / 29;
  const transformar = (valor: number) =>
    valor > delta ** 3 ? Math.cbrt(valor) : valor / (3 * delta ** 2) + 4 / 29;

  const fx = transformar(x / 95.047);
  const fy = transformar(y / 100);
  const fz = transformar(z / 108.883);

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

/** Distância euclidiana CIE ΔE*76 entre duas cores LAB. */
export function deltaE76(primeira: LAB, segunda: LAB): number {
  return Math.hypot(primeira.l - segunda.l, primeira.a - segunda.a, primeira.b - segunda.b);
}

/**
 * Classifica pela proximidade às referências. Sem ambas, não há resultado clínico
 * e a interface deve mostrar somente a cor medida e pedir calibração.
 */
export function classificarCor(
  cor: LAB,
  referenciaNegativa: LAB | null,
  referenciaPositiva: LAB | null,
): ClassificacaoCor {
  if (!referenciaNegativa || !referenciaPositiva) {
    return {
      resultado: null,
      distanciaNegativo: null,
      distanciaPositivo: null,
      motivo: "sem_referencias",
    };
  }

  const dn = deltaE76(cor, referenciaNegativa);
  const dp = deltaE76(cor, referenciaPositiva);
  const m = Math.min(dn, dp);
  const o = Math.max(dn, dp);

  let resultado: ResultadoDengue;
  let motivo: ClassificacaoCor["motivo"];

  if (m > LIMITE_DISTANCIA_MINIMA) {
    resultado = "inconclusivo";
    motivo = "longe_das_referencias";
  } else if (o === 0 || m / o > LIMITE_RAZAO_DISTANCIAS) {
    resultado = "inconclusivo";
    motivo = "entre_referencias";
  } else {
    resultado = dn < dp ? "negativo" : "positivo";
    motivo = "classificado";
  }

  return {
    resultado,
    distanciaNegativo: dn,
    distanciaPositivo: dp,
    motivo,
  };
}
