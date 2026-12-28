import { assert, assertEquals } from "@std/assert";
import {
  createTypeGuard,
  isEnum,
  isExactly,
  isOneOf,
  isString,
  isTupleOf,
} from "@spudlabs/guardis";
import "./modules/primitives.ts";
import "./object.ts";
import { seed } from "./utilities/rng.ts";

/** Every distinct value seen across enough draws to hit each branch. */
const sample = (generate: () => unknown) => new Set(Array.from({ length: 200 }, generate));

Deno.test("isExactly generates its value", () => {
  assertEquals(isExactly("a").generate(), "a");
  assertEquals(isExactly(42).generate(), 42);
  assertEquals(isExactly(false).generate(), false);
  assertEquals(isExactly(null).generate(), null);
  assertEquals(isExactly(undefined).generate(), undefined);
});

Deno.test("isOneOf generates each of its values", () => {
  const values = ["a", 1, null, undefined] as const;
  assertEquals(sample(() => isOneOf(...values).generate()), new Set(values));
});

Deno.test("isExactly generates as a shape field", () => {
  const guard = createTypeGuard({ a: isExactly("x"), b: isExactly(null) });
  assert(guard(guard.generate()));
});

Deno.test("isExactly.optional generates the value or undefined", () => {
  const guard = isExactly("a").optional;
  assertEquals(sample(() => guard.generate()), new Set(["a", undefined]));
});

Deno.test(".defineGenerator() overrides the literal", () => {
  let calls = 0;
  const guard = isExactly("a").defineGenerator(() => (calls++, "a"));
  guard.generate();
  assertEquals(calls, 1);
});

Deno.test("isTupleOf generates each position", () => {
  const guard = isTupleOf(isExactly("set"), isString, isTupleOf(isExactly(1)));
  for (let i = 0; i < 20; i++) assert(guard(guard.generate()));
});

Deno.test("isTupleOf.optional generates a tuple or undefined", () => {
  const guard = isTupleOf(isExactly("a")).optional;
  for (let i = 0; i < 50; i++) assert(guard(guard.generate()));
});

Deno.test("isOneOf generates its values evenly", () => {
  seed(1);
  const guard = isOneOf("a", "b", "c", "d", "e");
  const counts = new Map<string, number>();
  for (let i = 0; i < 5000; i++) {
    const value = guard.generate();
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  assertEquals(counts.size, 5);
  for (const count of counts.values()) assert(count > 800 && count < 1200, `count ${count}`);
});

Deno.test("isEnum generates its members", () => {
  const guard = isEnum({ A: "a", B: "b" });
  assertEquals(sample(() => guard.generate()), new Set(["a", "b"]));
});
