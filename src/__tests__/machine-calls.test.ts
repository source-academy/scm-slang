import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined);
  return formatSchemeValue(result.value);
}

// (down n) calls itself from inside the procedure that a built-in is given. It only gets to the
// bottom if the built-in has that procedure run on the machine, not on JavaScript's stack.
const DOWN = "(down (- n 1))";

test.each([
  ["map", `(car (map (lambda (x) ${DOWN}) (list 1)))`],
  ["for-each", `(begin (for-each (lambda (x) ${DOWN}) (list 1)) 0)`],
  ["filter", `(begin (filter (lambda (x) ${DOWN}) (list 1)) 0)`],
  ["any", `(begin (any (lambda (x) ${DOWN}) (list 1)) 0)`],
  ["fold", `(fold (lambda (a x) ${DOWN}) 0 (list 1))`],
  ["fold-left", `(fold-left (lambda (a x) ${DOWN}) 0 (list 1))`],
  ["fold-right", `(fold-right (lambda (x a) ${DOWN}) 0 (list 1))`],
  ["reduce", `(reduce (lambda (a x) ${DOWN}) 0 (list 1 2))`],
  ["reduce-left", `(reduce-left (lambda (a x) ${DOWN}) 0 (list 1 2))`],
  ["reduce-right", `(reduce-right (lambda (x a) ${DOWN}) 0 (list 1 2))`],
  ["list-tabulate", `(car (list-tabulate 1 (lambda (i) ${DOWN})))`],
  ["list=", `(begin (list= (lambda (a b) ${DOWN}) (list 1) (list 1)) 0)`],
  ["member", `(begin (member 1 (list 1) (lambda (a b) ${DOWN})) 0)`],
  ["assoc", `(begin (assoc 1 (list (list 1)) (lambda (a b) ${DOWN})) 0)`],
  ["string-for-each", `(begin (string-for-each (lambda (c) ${DOWN}) "a") 0)`],
  ["force", `(force (delay ${DOWN}))`],
  ["stream-cdr", `(stream-cdr (cons-stream 1 ${DOWN}))`],
  ["stream-map", `(stream-car (stream-map (lambda (x) ${DOWN}) (stream 1)))`],
  [
    "stream-for-each",
    `(begin (stream-for-each (lambda (x) ${DOWN}) (stream 1)) 0)`,
  ],
  [
    "stream-filter",
    `(begin (stream-filter (lambda (x) ${DOWN}) (stream 1)) 0)`,
  ],
  [
    "a later stream-map",
    `(stream-car (stream-cdr (stream-map (lambda (x) (if (= x 1) 0 ${DOWN})) (stream 1 2))))`,
  ],
  ["apply", `(apply down (list (- n 1)))`],
])("%s runs the procedure on the machine", async (_name, body) => {
  const code = `(define (stream . xs)
      (if (null? xs) '() (cons-stream (car xs) (apply stream (cdr xs)))))
    (define (down n) (if (= n 0) 0 ${body}))
    (down 20000)`;
  expect(await run(code)).toBe("0");
});

test("the built-ins give the same results as before", async () => {
  const code = `(list (map + (list 1 2) (list 10 20)) (reduce + 0 (list 1 2 3))
    (list= equal? (list 1) (list 1) (list 2)) (apply + 1 (list 2 3))
    (apply apply (list + (list 1 2))) (map apply (list +) (list (list 4 5))))`;
  expect(await run(code)).toBe("((11 22) 6 #f 6 3 (9))");
});

test("apply in tail position is a tail call", async () => {
  const code = `(define (loop n) (if (= n 0) 0 (apply loop (list (- n 1)))))
    (loop 600000)`;
  expect(await run(code)).toBe("0");
}, 60000);

test.each([
  ["(list= = (list 1 2) (list 1 2))", "#t"],
  ["(list= = (list 1 2) (list 1 3))", "#f"],
  ["(list= = (list 1) (list 1 2))", "#f"],
  ["(list= = (list 1 2) (list 1))", "#f"],
  ["(list= = (list 1) (list 1) (list 2))", "#f"],
  ["(list= = (list) (list))", "#t"],
  ["(list= = (list 1))", "#t"],
  ["(list= =)", "#t"],
])("%s", async (code, expected) => {
  expect(await run(code)).toBe(expected);
});
