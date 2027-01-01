import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 4 });
  return formatSchemeValue(result.value);
}

test.each([
  ["(quasiquote (1 2))", "(1 2)"],
  ["(quasiquote (1 (unquote (+ 1 1))))", "(1 2)"],
  ["(quasiquote (1 (unquote-splicing (list 2 3))))", "(1 2 3)"],
  ["`(1 (unquote (+ 1 1)))", "(1 2)"],
  ["`(1 . (unquote (+ 1 1)))", "(1 . 2)"],
  ["(quasiquote x)", "x"],
  ["'(quasiquote (unquote x))", "(quasiquote (unquote x))"],
  ["'(unquote (+ 1 1))", "(unquote (+ 1 1))"],
  ["`(a ',(+ 1 1))", "(a (quote 2))"],
  ["``(a ,(b ,(+ 1 2)))", "(quasiquote (a (unquote (b 3))))"],
  ["`(a `(b ,(+ 1 2)))", "(a (quasiquote (b (unquote (+ 1 2)))))"],
  // From R7RS 4.2.8
  [
    "`(a `(b ,(+ 1 2) ,(foo ,(+ 1 3) d) e) f)",
    "(a (quasiquote (b (unquote (+ 1 2)) (unquote (foo 4 d)) e)) f)",
  ],
  ["`(a `(b ,,(+ 1 2)))", "(a (quasiquote (b (unquote 3))))"],
  ["`(a `(b ,,@(list 1 2)))", "(a (quasiquote (b (unquote 1 2))))"],
  ["`(a `(b ,@(c)))", "(a (quasiquote (b (unquote-splicing (c)))))"],
  ["`(a ,(length `(b ,(+ 1 2))) `,c)", "(a 2 (quasiquote (unquote c)))"],
  ["`#(1 ,(+ 1 1))", "#(1 2)"],
  ["`#(1 ,@(list 2 3) 4)", "#(1 2 3 4)"],
  ["`(a #(b ,(+ 1 1)))", "(a #(b 2))"],
  ["#(1 ,x)", "#(1 (unquote x))"],
  ["'#(1 ,x)", "#(1 (unquote x))"],
  [
    "(eval '(quasiquote (1 (unquote (+ 1 1)))) user-initial-environment)",
    "(1 2)",
  ],
  ["(eval '`#(1 ,(+ 1 1)) user-initial-environment)", "#(1 2)"],
  ["(eval ''(unquote x) user-initial-environment)", "(unquote x)"],
  ["(define unquote 4) (list unquote)", "(4)"],
])("%s", async (code, expected) => {
  expect(await run(code)).toBe(expected);
});

test.each([
  "(unquote 1)",
  "(unquote-splicing (list 1))",
  "(quasiquote (unquote-splicing (list 1)))",
  "`(1 . (unquote-splicing (list 2)))",
  ",x",
])("%s is an error", async code => {
  await expect(run(code)).rejects.toThrow();
});
