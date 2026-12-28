/**
 * tuple.ts - `gen.tuple`, kept for existing callers. Core's `isTupleOf` now
 * takes per-position guards, and `resolveSpec` derives its generator.
 * @module
 */
import { isTupleOf, type TypeGuard } from "@spudlabs/guardis";

/**
 * Same as `isTupleOf(...guards)`.
 *
 * @example
 * ```typescript
 * const isPair = gen.tuple(isString, isNumber);
 * isPair.generate();  // ["kx...", 42]
 * ```
 */
export function tuple<const G extends readonly TypeGuard<unknown>[]>(...guards: G) {
  return isTupleOf(...guards);
}
