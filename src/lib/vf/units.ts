/** 画布世界单位与毫米的换算。1 画布单位 = 10 mm。 */
export const MM_PER_UNIT = 10;

export function unitsToMm(value: number): number {
  return value * MM_PER_UNIT;
}

export function mmToUnits(value: number): number {
  return value / MM_PER_UNIT;
}

export function areaUnitsToMm2(area: number): number {
  return area * MM_PER_UNIT * MM_PER_UNIT;
}

export function areaMm2ToM2(areaMm2: number): number {
  return areaMm2 / 1_000_000;
}

export function formatArea(areaMm2: number): string {
  const m2 = areaMm2ToM2(areaMm2);
  return `${m2 >= 10 ? m2.toFixed(1) : m2.toFixed(2)} m²`;
}
