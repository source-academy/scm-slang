import type { CseContext } from "../cse-machine/context";
import { Scheduler } from "../cse-machine/scheduler";
import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function session(
  options: { concurrent?: boolean } = { concurrent: true }
) {
  let context: CseContext | undefined;
  const output: string[] = [];
  const run = async (code: string): Promise<string> => {
    const result: any = await runInContext(code, context, {
      chapter: 3,
      output: text => output.push(text),
      ...options,
    });
    context = result.context;
    return formatSchemeValue(result.value);
  };
  return { run, output, context: () => context! };
}

// The values that a program gives over many schedules
async function outcomes(program: string, seeds = 400): Promise<string[]> {
  const { run } = await session();
  const found = new Set<string>();
  for (let seed = 0; seed < seeds; seed++) {
    found.add(await run(`(set-schedule-seed! ${seed}) ${program}`));
  }
  return [...found].sort();
}

// As in section 3.4.2 of SICP, built on the test-and-set! that is predefined
const SERIALIZER = `
(define (make-mutex)
  (let ((cell (list false)))
    (define (the-mutex m)
      (cond ((eq? m 'acquire)
             (if (test-and-set! cell)
                 (the-mutex 'acquire)
                 true))
            ((eq? m 'release) (clear! cell))))
    the-mutex))

(define (clear! cell)
  (set-car! cell false))

(define (make-serializer)
  (let ((mutex (make-mutex)))
    (lambda (p)
      (define (serialized-p . args)
        (mutex 'acquire)
        (let ((val (apply p args)))
          (mutex 'release)
          val))
      serialized-p)))
`;

test("unprotected assignments give the five values of the book", async () => {
  expect(
    await outcomes(`
      (define x 10)
      (parallel-execute (lambda () (set! x (* x x)))
                        (lambda () (set! x (+ x 1))))
      x`)
  ).toEqual(["100", "101", "11", "110", "121"]);
});

test("serialized assignments give the two values of the book", async () => {
  expect(
    await outcomes(`
      ${SERIALIZER}
      (define x 10)
      (define s (make-serializer))
      (parallel-execute (s (lambda () (set! x (* x x))))
                        (s (lambda () (set! x (+ x 1)))))
      x`)
  ).toEqual(["101", "121"]);
});

// The book's own test-and-set!, which is not atomic (exercise 3.46)
const NAIVE_MUTEX = `
(define (test-and-set! cell)
  (if (car cell)
      true
      (begin (set-car! cell true)
             false)))
`;

const CRITICAL = `
(define cell (list false))
(define inside 0)
(define most 0)
(define (enter)
  (if (test-and-set! cell)
      (enter)
      (begin (set! inside (+ inside 1))
             (set! most (max most inside))
             (set! inside (- inside 1))
             (set-car! cell false))))
(parallel-execute enter enter)
most
`;

test("the predefined test-and-set! lets one thread in at a time", async () => {
  expect(await outcomes(CRITICAL)).toEqual(["1"]);
});

test("a test-and-set! of the reader's replaces it, and can let both in", async () => {
  expect(await outcomes(NAIVE_MUTEX + CRITICAL)).toContain("2");
});

const COUNTER = (body: string) => `
(define x 0)
(define (add-one ignored) (set! x (+ x 1)))
(define (count) ${body})
(parallel-execute count count)
x
`;

test("a thread can be interrupted inside for-each", async () => {
  expect(await outcomes(COUNTER("(for-each add-one (list 1 2 3))"))).toContain(
    "3"
  );
});

test("without-interrupts keeps other threads out", async () => {
  expect(
    await outcomes(
      COUNTER(
        "(without-interrupts (lambda () (for-each add-one (list 1 2 3))))"
      )
    )
  ).toEqual(["6"]);
});

test("without-interrupts gives the value of its thunk, and ends", async () => {
  expect(
    await outcomes(`
      (define x 10)
      (define (one) (without-interrupts (lambda () 1)))
      (parallel-execute (lambda () (one) (set! x (* x x)))
                        (lambda () (set! x (+ x 1))))
      x`)
  ).toEqual(["100", "101", "11", "110", "121"]);
});

test("apply and map can start threads", async () => {
  const { run } = await session();
  await run(`
    (define x 0)
    (define (f) (without-interrupts (lambda () (set! x (+ x 1)))))`);
  await run("(apply parallel-execute (list f f))");
  await run("(map parallel-execute (list f f))");
  expect(await run("x")).toBe("4");
});

test("parallel-execute waits for its threads, and may be nested", async () => {
  const { run } = await session();
  expect(
    await run(`
      (define done (list))
      (define (note name)
        (lambda () (without-interrupts (lambda () (set! done (cons name done))))))
      (parallel-execute
        (lambda () (parallel-execute (note 'a) (note 'b)) ((note 'c)))
        (note 'd))
      (list (length done) (if (memq 'c (memq 'c done)) 'found 'none))`)
  ).toBe("(4 found)");
  expect(await run("(parallel-execute)")).toBe(await run("(newline)"));
});

test("yield-current-thread does nothing inside without-interrupts", async () => {
  expect(
    await outcomes(`
      (define seen (list))
      (define (note name) (set! seen (cons name seen)))
      (define (alone thunk) (lambda () (without-interrupts thunk)))
      (parallel-execute
        (alone (lambda () (note 'a) (yield-current-thread) (note 'b)))
        (alone (lambda () (note 'c))))
      seen`)
  ).toEqual(["(b a c)", "(c b a)"]);
});

test("a seed repeats its schedule", async () => {
  const { run } = await session();
  const program = `
    (define x 10)
    (parallel-execute (lambda () (set! x (* x x)))
                      (lambda () (set! x (+ x 1))))
    x`;
  await run("(define seed 0)");
  for (let i = 0; i < 20; i++) {
    const first = await run(`(set! seed (schedule-seed)) ${program}`);
    expect(await run(`(set-schedule-seed! seed) ${program}`)).toBe(first);
  }
});

test("a deadlock is reported", async () => {
  const { run, context } = await session();
  await run("1");
  context().scheduler = new Scheduler(10_000);
  await expect(
    run(`
      (define (wait) (wait))
      (parallel-execute wait wait)`)
  ).rejects.toThrow("a deadlock is possible");
  expect(
    await run("(define (f n) (if (= n 0) 'done (f (- n 1)))) (f 100000)")
  ).toBe("done");
});

test("a thread that spins after the others have finished is reported", async () => {
  const { run, context } = await session();
  await run("1");
  context().scheduler = new Scheduler(10_000);
  await expect(
    run(`
      (define cell (list true))
      (define (wait) (if (test-and-set! cell) (wait)))
      (parallel-execute wait (lambda () 0))`)
  ).rejects.toThrow("a deadlock is possible");
});

test("an error in a thread ends the run", async () => {
  const { run } = await session();
  await expect(
    run("(parallel-execute (lambda () (car 1)) (lambda () 2))")
  ).rejects.toThrow();
  expect(await run("(+ 1 2)")).toBe("3");
});

test.each([
  "(without-interrupts (lambda () (parallel-execute (lambda () 1))))",
  "((compose parallel-execute) (lambda () 1))",
  "(parallel-execute 1)",
  "(test-and-set! 1)",
  "(set-schedule-seed! 'a)",
])("%s is an error", async code => {
  const { run } = await session();
  await expect(run(code)).rejects.toThrow();
});

test("the sequential evaluator has none of these names", async () => {
  const { run } = await session({});
  await expect(run("parallel-execute")).rejects.toThrow("Undefined variable");
});
