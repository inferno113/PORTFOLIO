/** Typefaces as canvas knows them. Kept apart from the 3D code, which plain pages do not load. */
export const FONT = {
  serif: '"Cormorant Garamond", Georgia, serif',
  sans: '"DM Sans", system-ui, sans-serif',
  /** Lining figures: Cormorant's old-style 1 reads as a capital I. */
  figures: '"Instrument Serif", Georgia, serif',
  script: '"Pinyon Script", cursive',
  /** The editor's typeface, for small technical marks. */
  mono: '"JetBrains Mono", ui-monospace, Consolas, monospace',
} as const;
