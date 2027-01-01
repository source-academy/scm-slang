import { runInContext } from "../runner/schemeRunner";
import { keywords } from "../transpiler/lexer/scheme-lexer";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 4 });
  return formatSchemeValue(result.value);
}

const names = [...keywords.keys()].filter(name => name !== ".");

test.each(names)("%s can be the name of a variable", async name => {
  expect(await run(`(define (f ${name}) (+ ${name} 1)) (f 1)`)).toBe("2");
  expect(await run(`(define (f . ${name}) ${name}) (f 1)`)).toBe("(1)");
  expect(await run(`((lambda (${name}) ${name}) 3)`)).toBe("3");
  expect(await run(`(define ${name} 4) ${name}`)).toBe("4");
  expect(await run(`(let ((${name} 5)) ${name})`)).toBe("5");
  expect(await run(`(define (f ${name}) (set! ${name} 6) ${name}) (f 0)`)).toBe(
    "6"
  );
  expect(await run(`(define (${name} x) x) (define g ${name}) (g 7)`)).toBe(
    "7"
  );
});

test("a keyword at the head of a form is still that form", async () => {
  expect(await run("(define (f if) (if #t if 0)) (f 8)")).toBe("8");
  expect(await run("(define (f else) (cond (#f 0) (else else))) (f 9)")).toBe(
    "9"
  );
});

test("a quoted keyword is still a symbol", async () => {
  expect(await run("(list 'if 'define (car '(let)))")).toBe("(if define let)");
});
