/**
 * Regression tests for fixes after 1.3.3. Each block failed against 1.3.3.
 */
import { describe, it, expect } from 'vitest';
import { createPigment } from '../../src/index';
import { generateAnsi256Code } from '../../src/core/ansi';

describe('ansi256() with a fractional index', () => {
  it('rounds the index at every color level, like rgb() channels', () => {
    expect(createPigment({ level: 3 }).ansi256(1.5)('x')).toBe('\x1b[38;5;2mx\x1b[39m');
    expect(createPigment({ level: 3 }).bgAnsi256(196.2)('x')).toBe('\x1b[48;5;196mx\x1b[49m');
    // Downgraded to 16 colors: index 2 is green (32), never "31.5"
    expect(createPigment({ level: 1 }).ansi256(1.5)('x')).toBe('\x1b[32mx\x1b[39m');
    expect(generateAnsi256Code(254.6).open).toBe('\x1b[38;5;255m');
  });

  it('keeps integer indexes and range errors as they were', () => {
    expect(createPigment({ level: 3 }).ansi256(196)('x')).toBe('\x1b[38;5;196mx\x1b[39m');
    expect(() => generateAnsi256Code(255.4)).toThrow(/between 0 and 255/);
    expect(() => generateAnsi256Code(Number.NaN)).toThrow(/between 0 and 255/);
  });
});
