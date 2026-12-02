import type { Style } from '../types.js';
import { generateResetCode } from './ansi.js';

export function applyStyle(text: string, open: string, close: string): string {
  if (text === '') {
    return '';
  }
  return `${open}${text}${close}`;
}

export function applyStyles(text: string, styles: Style[]): string {
  if (styles.length === 0) {
    return text;
  }

  const open = styles.map((style) => style.open).join('');
  const close = [...styles]
    .reverse()
    .map((style) => style.close)
    .join('');
  return `${open}${text}${close}`;
}

export function reset(text: string): string {
  return `${generateResetCode()}${text}`;
}

/**
 * Re-opens a chain's styles where nested text closes one of them, e.g. the
 * `\x1b[39m` that ends `blue('b')` inside `red(...)`. Styles that share a close
 * code are re-opened together, in chain order, so the last one stays in effect
 * (`pigment.red.blue(...)` continues blue, not red).
 */
export function reopenNested(text: string, styles: Style[]): string {
  const reopen = new Map<string, string>();
  for (const style of styles) {
    // An empty close code would split the text between every character
    if (style.close) reopen.set(style.close, (reopen.get(style.close) ?? '') + style.open);
  }
  let result = text;
  for (const [close, open] of reopen) {
    result = result.split(close).join(close + open);
  }
  return result;
}
