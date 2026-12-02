import { createPigment, PluginError, type Pigment, type PigmentInstance } from '@oxog/pigment';
import { baseColorsPlugin, semanticPlugin } from '@oxog/pigment/plugins';

export const pigment: Pigment = createPigment({ level: 1 });
export const plugin = baseColorsPlugin();
export const instance: PigmentInstance = createPigment({ plugins: [semanticPlugin()] });
export const ok: string = instance.success('ok') + instance.bold.red('x');

import { red as coreRed, compose, bold, type Styler } from '@oxog/pigment/core';
const coreStyler: Styler = compose(bold, coreRed);
export const coreText: string = coreStyler('x');

export const missingPlugin = (error: unknown): string | undefined =>
  error instanceof PluginError ? error.code : undefined;
