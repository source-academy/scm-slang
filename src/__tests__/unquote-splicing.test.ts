import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string, chapter = 4): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter });
  return formatSchemeValue(result.value);
}

test.each([
  ["`(1 ,@(list 2 3))", "(1 2 3)"],
  ["`(,@(list 1) 2)", "(1 2)"],
  ["`(1 ,@(list) 2)", "(1 2)"],
  ["`(,@(list))", "()"],
  ["`(,@(list 1 2) ,@(list 3))", "(1 2 3)"],
  ["`(1 (2 ,@(list 3 4)) 5)", "(1 (2 3 4) 5)"],
  ["`(,@(list 1) . 2)", "(1 . 2)"],
  ["`(0 ,@(list 1) . ,(+ 1 1))", "(0 1 . 2)"],
  ["(define x (list 2 3)) (list `(1 ,@x 4) x)", "((1 2 3 4) (2 3))"],
  ["'(a ,@b)", "(a (unquote-splicing b))"],
  ["(eval '`(1 ,@(list 2 3)) user-initial-environment)", "(1 2 3)"],
  // The book has its readers define append
  ["(define (append x y) 'mine) `(1 ,@(list 2 3))", "(1 2 3)"],
])("%s", async (code, expected) => {
  expect(await run(code)).toBe(expected);
});

test("§2 splices too", async () => {
  expect(await run("`(1 ,@(list 2))", 2)).toBe("(1 2)");
});

test.each([
  "`(1 ,@2)",
  "`(,@(cons 1 2))",
  "`,@(list 1)",
  "`(1 . ,@(list 2))",
  ",@(list 1)",
])("%s is an error", async code => {
  await expect(run(code)).rejects.toThrow();
});
