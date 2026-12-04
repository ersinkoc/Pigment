import type { Pigment, Plugin, PigmentContext, PigmentKernel } from '../types.js';
import { PluginError } from '../errors.js';

/**
 * Methods that optional plugins add to a pigment instance, keyed by the
 * instance's kernel. Plugins register here on install; the instance proxy reads
 * from here, so `createPigment({ plugins: [gradientPlugin()] }).gradient` and
 * `pigment.use(gradientPlugin())` both work.
 *
 * @internal
 */
interface Registry {
  apis: WeakMap<object, Map<string, unknown>>;
  /** Root (unstyled) proxy of each instance, for plugins that need to style text. */
  roots: WeakMap<object, Pigment>;
}

// One registry per process, shared by every copy of this module: the root and
// `/plugins` entry points are bundled separately, and an app may load the ESM
// and CommonJS builds side by side.
const REGISTRY_KEY = Symbol.for('@oxog/pigment.plugin-api');
const globalRegistry = globalThis as typeof globalThis & { [REGISTRY_KEY]?: Registry };
const registry: Registry = (globalRegistry[REGISTRY_KEY] ??= {
  apis: new WeakMap(),
  roots: new WeakMap(),
});
const { apis, roots } = registry;

/** Which plugin provides each instance method. */
export const PLUGIN_API_PROVIDERS = {
  gradient: 'gradientPlugin',
  rainbow: 'gradientPlugin',
  theme: 'themePlugin',
  success: 'semanticPlugin',
  error: 'semanticPlugin',
  warning: 'semanticPlugin',
  info: 'semanticPlugin',
  debug: 'semanticPlugin',
  box: 'boxPlugin',
  template: 'templatePlugin',
} as const satisfies Readonly<Record<string, string>>;

/** A method name that an optional plugin adds to an instance. */
export type PluginApiName = keyof typeof PLUGIN_API_PROVIDERS;

export function isPluginApiName(name: string | symbol): name is PluginApiName {
  return Object.prototype.hasOwnProperty.call(PLUGIN_API_PROVIDERS, name);
}

export function registerPluginApi(kernel: object, name: string, value: unknown): void {
  let api = apis.get(kernel);
  if (!api) {
    api = new Map();
    apis.set(kernel, api);
  }
  api.set(name, value);
}

export function getPluginApi(kernel: object, name: string): unknown {
  return apis.get(kernel)?.get(name);
}

export function registerRoot(kernel: object, root: Pigment): void {
  roots.set(kernel, root);
}

export function getRoot(kernel: object): Pigment | undefined {
  return roots.get(kernel);
}

/**
 * Stand-in for a plugin method whose plugin is not installed: calling it (or,
 * for `theme`, one of its members) explains which plugin to add.
 */
export function missingPluginApi(name: PluginApiName): unknown {
  const plugin = PLUGIN_API_PROVIDERS[name];
  const fail = (): never => {
    throw new PluginError(
      plugin,
      `pigment.${name} needs ${plugin}(): createPigment({ plugins: [${plugin}()] }) or pigment.use(${plugin}())`
    );
  };

  if (name === 'theme') {
    return {
      keyword: fail,
      string: fail,
      number: fail,
      comment: fail,
      error: fail,
      success: fail,
      warning: fail,
      info: fail,
    };
  }

  return fail;
}

/**
 * Install a plugin on an instance's kernel and run its `onInit` hook.
 *
 * Instances never call `kernel.init()`: it is asynchronous, and while it runs
 * the kernel refuses new plugins, so `createPigment().use(plugin)` right after
 * creation would throw. `onInit` hooks run on the next microtask instead, the
 * same timing `init()` gave them. A failing `onInit` does not break the
 * instance: nobody awaits it, so the error goes to the plugin's `onError`, or
 * to `console.error` when it has none (or when `onError` itself throws).
 */
export function installPlugin(kernel: PigmentKernel, plugin: Plugin<PigmentContext>): void {
  kernel.use(plugin);
  if (plugin.onInit) {
    Promise.resolve()
      .then(() => plugin.onInit?.(kernel.getContext()))
      .catch((error: unknown) => reportInitError(plugin, error));
  }
}

function reportInitError(plugin: Plugin<PigmentContext>, error: unknown): void {
  const err = error instanceof Error ? error : new Error(String(error));
  if (!plugin.onError) {
    console.error(`[@oxog/pigment] onInit of plugin "${plugin.name}" failed:`, err);
    return;
  }
  try {
    plugin.onError(err);
  } catch (onErrorFailure) {
    console.error(`[@oxog/pigment] onError of plugin "${plugin.name}" threw:`, onErrorFailure);
  }
}
