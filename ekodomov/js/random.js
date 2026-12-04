// Vracia ďalší stav generátora aj číslo. Obnovenie hry pokračuje z rovnakého miesta.
export function mulberry32(seed) {
  const nextSeed = (seed + 0x6D2B79F5) >>> 0;
  let t = Math.imul(nextSeed ^ (nextSeed >>> 15), nextSeed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { seed: nextSeed, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

export function newSeed() {
  return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
}
