import { createPigment, type Pigment } from '@oxog/pigment';
import { baseColorsPlugin } from '@oxog/pigment/plugins';

export const pigment: Pigment = createPigment({ level: 1 });
export const plugin = baseColorsPlugin();
