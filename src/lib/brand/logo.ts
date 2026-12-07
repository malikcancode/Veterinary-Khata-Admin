/**
 * Veterinary Khata mark: a khata (account book) with a medical cross on the
 * cover and ledger lines below it. One source for every icon size.
 */
export const BRAND = {
  tile: "#0e4f54",
  cover: "#ffffff",
  spine: "#2bb3a3",
  cross: "#13877c",
  lines: "#8fd8ce",
} as const;

/** The book drawn on a 64×64 grid, without the background tile. */
export const LOGO_BOOK = `
<rect x="17" y="11" width="31" height="42" rx="5" fill="${BRAND.cover}"/>
<rect x="17" y="11" width="9" height="42" rx="5" fill="${BRAND.spine}"/>
<rect x="22" y="11" width="4" height="42" fill="${BRAND.spine}"/>
<rect x="34" y="18" width="6" height="16" rx="1.5" fill="${BRAND.cross}"/>
<rect x="29" y="23" width="16" height="6" rx="1.5" fill="${BRAND.cross}"/>
<rect x="30" y="40" width="13" height="2.6" rx="1.3" fill="${BRAND.lines}"/>
<rect x="30" y="45" width="9" height="2.6" rx="1.3" fill="${BRAND.lines}"/>`;

/** Full icon as SVG text. `maskable` fills the square and keeps the book in the safe zone. */
export function logoSvg({ maskable = false } = {}) {
  const tile = maskable
    ? `<rect width="64" height="64" fill="${BRAND.tile}"/>`
    : `<rect width="64" height="64" rx="15" fill="${BRAND.tile}"/>`;
  const book = maskable
    ? `<g transform="translate(32 32) scale(0.74) translate(-32 -32)">${LOGO_BOOK}</g>`
    : LOGO_BOOK;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${tile}${book}</svg>`;
}

export const logoDataUri = (opts?: { maskable?: boolean }) =>
  `data:image/svg+xml;base64,${Buffer.from(logoSvg(opts)).toString("base64")}`;
