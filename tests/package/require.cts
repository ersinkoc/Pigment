import core = require('@oxog/pigment');
import plugins = require('@oxog/pigment/plugins');
import lean = require('@oxog/pigment/core');

const pigment: core.Pigment = core.createPigment({ level: 1 });
const plugin = plugins.baseColorsPlugin();
const instance: core.PigmentInstance = core.createPigment().use(plugins.boxPlugin());
const boxed: string = instance.box('x');
const leanText: string = lean.compose(lean.bold, lean.red)('x');
const isPluginError = (error: unknown): boolean => error instanceof core.PluginError;
export = { pigment, plugin, boxed, leanText, isPluginError };
