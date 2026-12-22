// Empreinte d'une position (placement, trait, roques), partagée par l'app et scripts/build-eco.mjs.
// La prise en passant est ignorée : deux ordres de coups qui mènent à la même position portent le même nom.
/** @param {string} fen @returns {string} */
export function posHash(fen) {
  const key = fen.split(' ').slice(0, 3).join(' ');
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36).slice(-8);
}
