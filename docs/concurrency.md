# Concurrent evaluator (design)

An evaluator for SICP section 3.4: Scheme §3 plus threads that take turns on the
CSE machine. The other evaluators do not change in behaviour.

## Language

Scheme §3, plus:

| Name | Meaning |
| --- | --- |
| `(parallel-execute thunk ...)` | runs each thunk in a thread of its own and returns when all have finished |
| `(without-interrupts thunk)` | calls `thunk` without letting another thread run |
| `(test-and-set! cell)` | returns `#t` if `(car cell)` is true; else sets it to true and returns `#f`, in one step |
| `(yield-current-thread)` | ends this thread's turn; does nothing inside `without-interrupts` |
| `(schedule-seed)` | the seed of the current run |
| `(set-schedule-seed! n)` | repeats the schedule of seed `n` |

`without-interrupts` is the primitive means of synchronization, as in the book's
MIT Scheme footnote. `test-and-set!` is predefined because the book's mutex needs
it to be atomic; a reader's own definition replaces it, so the non-atomic one of
the text still fails as exercise 3.46 describes. Serializers and mutexes are not
built in.

`parallel-execute` waits, unlike the book's, so that the next expression sees the
result. It may be nested. Calling it inside `without-interrupts` is an error.

## Machine

A thread has its own control, stash and current environment:

```ts
type Thread = {
  control: Control;
  stash: Stash;
  env: Environment;
  atomic: number; // depth of without-interrupts
  waitingFor: number; // unfinished children
  parent: Thread | null;
};
```

Environment frames are shared: threads see each other's `set!`.

The interpreter gets a `step(thread)` function that runs one item of the control.
The existing loop calls it until the control is empty. The scheduler calls it for
one thread after another:

1. Pick the next thread of a round-robin queue.
2. Give it a random number of steps from 1 to 20. Do not switch while
   `atomic > 0`.
3. If it has finished, tell its parent; the last child puts the parent back in
   the queue. Otherwise put it at the end of the queue.

Reading a variable, applying a procedure and assigning are separate steps, so
`(set! x (* x x))` can be interrupted between them.

`parallel-execute`, `without-interrupts` and `yield-current-thread` act on the
machine, so they are values that the `apply` instruction recognises, not
JavaScript functions. `test-and-set!` is a JavaScript function, which is atomic
as it runs in one step.

## Built-ins that call procedures

A procedure that a built-in calls runs in a nested loop, which the scheduler
cannot interrupt. That would make a thread that uses `for-each` atomic without
saying so.

- The `procedural` built-ins (`map`, `for-each`, `force`, the stream operations
  and others) yield a request, `{ procedure, args }`, instead of calling. The
  ordinary driver calls it as now. The machine enters the procedure on the
  thread's control, below which a `resume` instruction continues the built-in.
- `apply` and `eval` put the call or the expression on the thread's control.
- Procedures composed with `compose` stay atomic.

## Scheduling

The seed of a run is random unless `set-schedule-seed!` sets it, so that running
a program again can give another outcome.

A busy-waiting mutex turns a deadlock into a loop. While there is more than one
thread, the run stops after 10 million steps with an error that says a deadlock
is possible.

## Errors and modules

An error in one thread ends the whole run. A thread that calls a module function
holds the machine until the module answers.

## Packaging

- Bundle `dist/scm-slang-evaluator-3-concurrent.js`, built from the same sources.
- In the language directory, a second evaluator of Scheme §3. The sequential one
  stays the default.

## Tests

Over many seeds, each program of section 3.4 gives exactly the outcomes the book
lists. For `x` starting at 10, with `(* x x)` and `(+ x 1)`:

| Program | Values of `x` |
| --- | --- |
| unprotected | 11, 100, 101, 110, 121 |
| both serialized | 101, 121 |

Also: the deadlock of `serialized-exchange` is reported, a seed repeats its run,
and `for-each` can be interrupted.

## Order of work

1. `step(thread)`, with no change in behaviour.
2. Requests from the built-ins, also with no change in behaviour.
3. Scheduler, the new names and the evaluator bundle.
4. Language directory entry and the specification.

The programs of section 3.4.2 in SICP define `parallel-execute` with MIT Scheme's
threads. Running them here needs a version without that definition.
