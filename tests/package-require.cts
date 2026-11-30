import core = require('@oxog/pigment');
import plugins = require('@oxog/pigment/plugins');

const pigment: core.Pigment = core.createPigment({ level: 1 });
const plugin = plugins.baseColorsPlugin();
export = { pigment, plugin };
