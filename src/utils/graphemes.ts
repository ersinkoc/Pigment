/**
 * Splits text into user-perceived characters (grapheme clusters), so emoji with
 * modifiers or ZWJ sequences (👨‍👩‍👧) and flags (🇹🇷) stay whole. Falls back
 * to code points where `Intl.Segmenter` is missing.
 */
export function splitGraphemes(text: string): string[] {
  if (typeof Intl === 'undefined' || typeof Intl.Segmenter !== 'function') {
    return Array.from(text);
  }
  return Array.from(
    new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text),
    (part) => part.segment
  );
}
