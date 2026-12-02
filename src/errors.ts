/**
 * One class per process for each error, shared by every copy of this module: the
 * root, `/plugins` and `/core` entry points are bundled separately (and an app may
 * load the ESM and CommonJS builds side by side), so without this a PluginError
 * thrown by an instance from `/plugins` would not be `instanceof` the root export.
 * The calls are pure, so an entry point bundles only the classes it uses.
 */
function shared<T>(name: string, define: () => T): T {
  const registry = globalThis as typeof globalThis & Record<symbol, T | undefined>;
  return (registry[Symbol.for(`@oxog/pigment.${name}`)] ??= define());
}

export const PigmentError = /* @__PURE__ */ shared(
  'PigmentError',
  () =>
    class PigmentError extends Error {
      code: string;

      constructor(message: string, code: string) {
        super(message);
        this.name = 'PigmentError';
        this.code = code;
        Error.captureStackTrace(this, PigmentError);
      }
    }
);
export type PigmentError = InstanceType<typeof PigmentError>;

export const PluginError = /* @__PURE__ */ shared(
  'PluginError',
  () =>
    class PluginError extends PigmentError {
      constructor(pluginName: string, message: string) {
        super(`[${pluginName}] ${message}`, 'PLUGIN_ERROR');
        this.name = 'PluginError';
      }
    }
);
export type PluginError = InstanceType<typeof PluginError>;

export const ColorError = /* @__PURE__ */ shared(
  'ColorError',
  () =>
    class ColorError extends PigmentError {
      constructor(message: string) {
        super(message, 'COLOR_ERROR');
        this.name = 'ColorError';
      }
    }
);
export type ColorError = InstanceType<typeof ColorError>;

export const EnvironmentError = /* @__PURE__ */ shared(
  'EnvironmentError',
  () =>
    class EnvironmentError extends PigmentError {
      constructor(message: string) {
        super(message, 'ENVIRONMENT_ERROR');
        this.name = 'EnvironmentError';
      }
    }
);
export type EnvironmentError = InstanceType<typeof EnvironmentError>;

export const KernelError = /* @__PURE__ */ shared(
  'KernelError',
  () =>
    class KernelError extends PigmentError {
      constructor(message: string) {
        super(message, 'KERNEL_ERROR');
        this.name = 'KernelError';
      }
    }
);
export type KernelError = InstanceType<typeof KernelError>;

export const StyleError = /* @__PURE__ */ shared(
  'StyleError',
  () =>
    class StyleError extends PigmentError {
      constructor(message: string) {
        super(message, 'STYLE_ERROR');
        this.name = 'StyleError';
      }
    }
);
export type StyleError = InstanceType<typeof StyleError>;
