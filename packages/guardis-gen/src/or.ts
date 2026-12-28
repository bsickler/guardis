/**
 * or.ts - The `.or()` union-spec capability. `.or()` is a real instance
 * method on EVERY constructed guard (unlike `.of()`, which only exists on
 * isArray/isMap/isSet), so this can't be a per-singleton monkeypatch the
 * way modules/*.ts's chain-method patches are -- it has to hook into guard
 * CONSTRUCTION itself, wrapping `.or()` on every guard as it's built.
 *
 * No manual re-patch is needed for chaining (`a.or(b).or(c)`): `.or()`'s
 * result is itself built via `createTypeGuard`, which runs construction
 * hooks for it too, so the SAME hook wraps its `.or()` automatically.
 * @module
 */
import type { ConstructedGuard, Predicate, TypeGuard } from "@spudlabs/guardis";
import { guardSource, registerGen } from "./spec.ts";
import { attachMethod } from "./utilities/attach.ts";

type OrFn = (...branches: Predicate<unknown>[]) => TypeGuard<unknown>;
type OrCarrier = { or?: OrFn };

/**
 * Fires for EVERY guard `createTypeGuard` builds -- wraps its `.or()` so
 * the guard it returns gets a "union" spec registered, one branch per
 * argument plus the guard `.or()` was called on.
 */
export function attachOrSpec(guard: ConstructedGuard): void {
  const originalOr = (guard as unknown as OrCarrier).or;
  if (typeof originalOr !== "function") return;

  attachMethod(guard, "or", (...others: Predicate<unknown>[]) => {
    const child = originalOr(...others);
    registerGen(child, {
      kind: "union",
      branches: [guard as unknown as Predicate<unknown>, ...others].map((branch) =>
        guardSource(branch, ".or() branch")
      ),
    });
    return child;
  });
}
