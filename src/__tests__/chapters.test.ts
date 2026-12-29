import { createGlobalEnvironment } from "../cse-machine/environment";
import { runInContext } from "../runner/schemeRunner";
import { limitedNames } from "../stdlib/chapters";

const run = async (code: string, chapter?: number) =>
  String(
    ((await runInContext(code, undefined, { chapter })) as { value: unknown })
      .value
  );

describe("chapters", () => {
  test("every limited name is built in", () => {
    const { values } = createGlobalEnvironment();
    expect(limitedNames.filter(name => !values.has(name))).toEqual([]);
  });

  test.each([
    ["(car (cons 1 2))", 2],
    ["(car '(1 2))", 2],
    ["(define v (vector 1)) (vector-ref v 0)", 3],
    ["(define p (cons 2 3)) (set-car! p 1) (car p)", 3],
    ["(eval '(+ 0 1) user-initial-environment)", 4],
  ])("%s needs §%i", async (code, chapter) => {
    await expect(run(code, chapter - 1)).rejects.toThrow();
    expect(await run(code, chapter)).toBe("1");
    expect(await run(code)).toBe("1");
  });

  test("square is only in Full Scheme", async () => {
    await expect(run("(square 3)", 4)).rejects.toThrow();
    expect(await run("(square 3)")).toBe("9");
  });

  test.each([1, 2, 3, 4])("§%i has rest parameters", async chapter => {
    expect(await run("(define (f a . rest) a) (f 1 2 3)", chapter)).toBe("1");
  });

  test("a program may define a name of a later chapter", async () => {
    expect(await run("(define (map x) x) (map 1)", 1)).toBe("1");
  });
});
