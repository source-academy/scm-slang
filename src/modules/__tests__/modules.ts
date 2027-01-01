import { DataType, type TypedValue } from "@sourceacademy/conductor/types";
import type { CseContext } from "../../cse-machine/context";
import { runInContext } from "../../runner/schemeRunner";
import { formatSchemeValue } from "../../utils/scheme-format";
import { SchemeDataHandler } from "../dataHandler";
import { createModules } from "../importModules";

type Value = TypedValue<DataType>;

const number = (value: number) => ({ type: DataType.NUMBER as const, value });

// A stand-in for a module, written as real ones are: async generators over the data handler
async function testModule(
  handler: SchemeDataHandler,
  shown: string[],
  later: TypedValue<DataType.CLOSURE>[]
) {
  const opaque = (name: string) =>
    handler.opaque_make({ name, toReplString: () => `<${name}>` }, true);
  const name = async (value: Value) =>
    (await handler.opaque_get(value as TypedValue<DataType.OPAQUE>)).name;

  const define = async (
    symbol: string,
    arity: number,
    func: (...args: any[]) => AsyncGenerator<void, Value, undefined>
  ) => ({
    symbol,
    value: await handler.closure_make(
      { returnType: DataType.ANY, args: Array(arity).fill(DataType.ANY) },
      func
    ),
  });

  return [
    { symbol: "heart", value: await opaque("heart") },
    await define("show", 1, async function* (rune) {
      shown.push(await name(rune));
      return rune;
    }),
    await define("flip_vert", 1, async function* (rune) {
      return opaque(`flipped ${await name(rune)}`);
    }),
    await define("double", 1, async function* (x) {
      return number(x.value * 2);
    }),
    await define("positive", 1, async function* (x) {
      return { type: DataType.BOOLEAN, value: x.value > 0 };
    }),
    await define("twice", 2, async function* (f, x) {
      const once = yield* handler.closure_call(f, [x], DataType.ANY);
      return yield* handler.closure_call(f, [once], DataType.ANY);
    }),
    await define("adder", 1, async function* (n) {
      return (
        await define("add", 1, async function* (x) {
          return number(x.value + n.value);
        })
      ).value;
    }),
    await define("reverse_list", 1, async function* (xs) {
      const elements = await handler.list_to_vec(xs);
      return handler.list(...elements.reverse());
    }),
    await define("same", 1, async function* (x) {
      return x;
    }),
    await define("later", 1, async function* (f) {
      later.push(f);
      return { type: DataType.VOID, value: undefined };
    }),
  ];
}

function setup() {
  const handler = new SchemeDataHandler();
  const shown: string[] = [];
  const output: string[] = [];
  const later: TypedValue<DataType.CLOSURE>[] = [];
  let exports: ReturnType<typeof testModule> | undefined;
  const modules = createModules(async name => {
    if (name !== "test") throw new Error("not found");
    return { exports: await (exports ??= testModule(handler, shown, later)) };
  }, handler);
  let context: CseContext | undefined;
  const run = async (code: string) => {
    const result: any = await runInContext(code, context, {
      modules,
      output: text => output.push(text),
    });
    context = result.context;
    return formatSchemeValue(result.value);
  };
  return { run, handler, shown, output, later };
}

const names =
  "heart show flip_vert double positive twice adder reverse_list same later";
const imports = `(import "test" (${names}))\n`;

test("calls a module function on a module value", async () => {
  const { run, shown } = setup();
  expect(await run(`${imports}(show heart)`)).toBe("<heart>");
  expect(shown).toEqual(["heart"]);
});

test("keeps imports for later chunks", async () => {
  const { run, shown } = setup();
  await run(imports);
  await run("(define h (flip_vert heart))");
  await run("(show h)");
  expect(shown).toEqual(["flipped heart"]);
});

test.each([
  ["(+ (double 3) 1)", "7"],
  ["(double 2.5)", "5"],
  ["(exact? (double 2.5))", "#t"],
  ["(define (f x) (double (double x))) (f 5)", "20"],
  ["((adder 3) 4)", "7"],
  ["(reverse_list (list 1 (list 2 3) 'a))", undefined],
  ["(reverse_list (list 1 (list 2 3) 4))", "(4 (2 3) 1)"],
  ["(vector-ref (same (vector 1 2)) 1)", "2"],
  ["(same '())", "()"],
  ["(same (cons 1 2))", "(1 . 2)"],
  ['(same "a")', '"a"'],
  ["(eq? heart (same heart))", "#t"],
  ["(define (f) 1) (eq? double (same double))", "#f"],
])("%s", async (code, expected) => {
  const { run } = setup();
  if (expected === undefined) {
    await expect(run(imports + code)).rejects.toThrow(
      "Cannot pass a to a module function"
    );
  } else {
    expect(await run(imports + code)).toBe(expected);
  }
});

test.each([
  ["(twice (lambda (x) (* x x)) 3)", "81"],
  ["(define (inc x) (+ x 1)) (twice inc 3)", "5"],
  ["(twice double 3)", "12"],
  ["(twice (lambda (x) (double x)) 3)", "12"],
  ["(twice (lambda args (car args)) 3)", "3"],
])("passes a procedure to a module: %s", async (code, expected) => {
  const { run } = setup();
  expect(await run(imports + code)).toBe(expected);
});

test.each([
  ["(map double (list 1 2 3))", "(2 4 6)"],
  ["(map (lambda (x) (double x)) (list 1 2))", "(2 4)"],
  ["(filter positive (list -1 2 -3 4))", "(2 4)"],
  ["(any positive (list -1 2))", "#t"],
  ["(fold (lambda (x acc) (+ acc (double x))) 0 (list 1 2))", "6"],
  [
    "(fold-right (lambda (x acc) (cons (double x) acc)) '() (list 1 2))",
    "(2 4)",
  ],
  ["(reduce + 0 (map double (list 1 2 3)))", "12"],
  ["(apply double (list 4))", "8"],
  ["(for-each double (list 1 2))", "undefined"],
  ["(list-tabulate 3 double)", "(0 2 4)"],
  [
    "(stream-ref (stream-map double (cons-stream 1 (cons-stream 2 '()))) 1)",
    "4",
  ],
  [
    "(stream-car (stream-filter positive (cons-stream -1 (cons-stream 2 '()))))",
    "2",
  ],
  ["(force (delay (double 4)))", "8"],
])("calls a module function from a built-in: %s", async (code, expected) => {
  const { run } = setup();
  expect(await run(imports + code)).toBe(expected);
});

test("waits for module calls in order, and shows what was displayed", async () => {
  const { run, output } = setup();
  await run(
    `${imports}(for-each (lambda (x) (display (double x)) (newline)) (list 1 2))`
  );
  expect(output).toEqual(["2", "4"]);
});

test("runs a procedure that a module calls after the program", async () => {
  const { run, handler, output, later } = setup();
  await run(`${imports}(later (lambda (x) (display (double x)) x))`);
  const call = handler.closure_call(later[0], [number(21)], DataType.ANY);
  await call.next();
  expect(output).toEqual(["42"]);
});

test("sends the output of a later call after a first program that failed", async () => {
  const { run, handler, output, later } = setup();
  await expect(run(`${imports}(car 1)`)).rejects.toThrow();
  await run(`${imports}(later (lambda (x) (display x) x))`);
  await handler.closure_call(later[0], [number(1)], DataType.ANY).next();
  expect(output).toEqual(["1"]);
});

test("lets a module read a pair as a vector, and a vector as a pair", async () => {
  const handler = new SchemeDataHandler();
  const pair: any = await handler.pair_make(number(1), number(2));
  expect(await handler.array_length(pair)).toBe(2);
  await handler.array_set(pair, 1, number(3));
  expect(await handler.pair_tail(pair)).toEqual(number(3));
  const array: any = await handler.array_make(DataType.NUMBER, 2, number(4));
  expect(await handler.pair_head(array)).toEqual(number(4));
});

test("does not lose its place after an error in a module call", async () => {
  const { run } = setup();
  await run(`${imports}(define x 1)`);
  await expect(run("(define (f x) (show x)) (f 2)")).rejects.toThrow(
    "expected module value, got number"
  );
  expect(await run("x")).toBe("1");
});

test("eval calls a module function", async () => {
  expect(await setup().run(`${imports}(eval '(double 1))`)).toBe("2");
});

test.each([
  ['(import "nothing" (x))', 'Cannot load module "nothing": not found'],
  ['(import "test" (x))', 'Module "test" has no export "x"'],
  [`${imports}(double 1 2)`, "Expected 1 arguments, got 2"],
])("rejects %s", async (code, message) => {
  await expect(setup().run(code)).rejects.toThrow(message);
});

test("says so when there are no modules", async () => {
  await expect(
    runInContext('(import "rune" (show))', undefined)
  ).rejects.toThrow('Cannot import "rune": modules are not available here');
});
