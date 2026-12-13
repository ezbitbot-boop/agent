import { createRequire } from "node:module";
import type { Ajv, Options } from "ajv";

type AjvConstructor = new (options?: Options) => Ajv;

const require = createRequire(import.meta.url);
let ajvCtor: AjvConstructor | undefined;

function isAjvConstructor(value: unknown): value is AjvConstructor {
  return typeof value === "function";
}

function resolveAjvConstructor(loaded: unknown): AjvConstructor | undefined {
  if (isAjvConstructor(loaded)) return loaded;
  if (typeof loaded === "object" && loaded !== null) {
    if ("Ajv" in loaded && isAjvConstructor(loaded.Ajv)) return loaded.Ajv;
    if ("default" in loaded && isAjvConstructor(loaded.default)) return loaded.default;
  }
  return undefined;
}

/** Load Ajv on first schema compilation so connect-only callers pay zero Ajv startup cost. */
export function createAjv(options: Options): Ajv {
  if (!ajvCtor) {
    const loaded: unknown = require("ajv");
    ajvCtor = resolveAjvConstructor(loaded);
    if (!ajvCtor) {
      throw new Error("failed to resolve Ajv constructor");
    }
  }
  return new ajvCtor(options);
}
