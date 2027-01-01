// The threads of the concurrent evaluator, which take turns on the CSE machine. See
// docs/concurrency.md.
import * as core from "../stdlib/core-math";
import { truthy } from "../stdlib/base";
import type { CseContext } from "./context";
import type { Environment } from "./environment";

const MAX_TURN = 20;
const MAX_STEPS_OF_THREADS = 10_000_000;
const MAX_SEED = 1_000_000;

export type Thread = CseContext & {
  scheduler: Scheduler;
  /** The depth of without-interrupts. */
  atomic: number;
  /** The number of unfinished children. */
  waitingFor: number;
  parent: Thread | null;
  yielded: boolean;
};

export function isThread(context: CseContext): context is Thread {
  return "atomic" in context;
}

// mulberry32: small, and the same seed gives the same numbers everywhere
function generator(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Step = (context: CseContext) => Promise<any> | void;

export class Scheduler {
  private readonly queue: Thread[] = [];
  private current!: Thread;
  private turn = 0;
  private steps = 0;
  private random!: () => number;
  seed = 0;

  constructor(private readonly maxSteps: number = MAX_STEPS_OF_THREADS) {}

  setSeed(seed: number): void {
    this.seed = seed;
    this.random = generator(seed);
    this.turn = 0;
  }

  /** Runs the program that is on the control of `context`, and the threads that it starts. */
  run(context: CseContext, step: Step): any {
    this.queue.length = 0;
    this.current = Object.assign(context, {
      scheduler: this,
      atomic: 0,
      waitingFor: 0,
      parent: null,
      yielded: false,
    });
    this.turn = 0;
    this.steps = 0;
    this.setSeed(Math.floor(Math.random() * MAX_SEED));
    return this.loop(step);
  }

  spawn(parent: Thread, thunks: any[]): void {
    for (const thunk of thunks) {
      this.queue.push({
        control: [{ tag: "apply", argCount: 0, spreadMask: [] }],
        stash: [thunk],
        env: parent.env,
        scheduler: this,
        atomic: 0,
        waitingFor: 0,
        parent,
        yielded: false,
      });
    }
    parent.waitingFor = thunks.length;
  }

  private next(): void {
    this.current = this.queue.shift()!;
    this.turn = 0;
  }

  private loop(step: Step): any {
    while (true) {
      const thread = this.current;
      if (thread.waitingFor > 0) {
        this.next();
        continue;
      }
      if (thread.control.length === 0) {
        const { parent } = thread;
        if (!parent) {
          return thread.stash.pop();
        }
        parent.waitingFor--;
        if (parent.waitingFor === 0) {
          this.queue.push(parent);
        }
        this.next();
        continue;
      }

      // The main thread runs only when no other is left
      if (!thread.parent) {
        this.steps = 0;
      } else if (++this.steps > this.maxSteps) {
        throw new Error(
          `The threads have run for ${this.maxSteps} steps: a deadlock is possible`
        );
      }

      const pending = step(thread);
      // A call of a module holds the machine until it is answered
      if (pending) {
        return pending.then(value => {
          thread.stash.push(value);
          return this.loop(step);
        });
      }
      this.endTurn(thread);
    }
  }

  private endTurn(thread: Thread): void {
    const yielded = thread.yielded;
    thread.yielded = false;
    // A thread alone draws no numbers, so that a seed gives the same schedule wherever the
    // threads start
    if (this.queue.length === 0 || thread.waitingFor > 0 || thread.atomic > 0) {
      return;
    }
    if (this.turn === 0) {
      this.turn = 1 + Math.floor(this.random() * MAX_TURN);
    }
    if (yielded || --this.turn === 0) {
      this.queue.push(thread);
      this.next();
    }
  }
}

/** A built-in that acts on the machine, so that it is not a plain function. */
export type MachinePrimitive = ((...args: any[]) => any) & {
  onMachine: (
    context: CseContext,
    args: any[],
    call: (context: CseContext, callee: any, args: any[]) => Promise<any> | void
  ) => Promise<any> | void;
};

export function isMachinePrimitive(value: any): value is MachinePrimitive {
  return typeof value?.onMachine === "function";
}

// parallel-execute, which a nested run of the machine cannot do
const parallelExecute: MachinePrimitive = Object.assign(
  (): never => {
    throw new Error(
      "parallel-execute cannot be used inside compose or a call from a module"
    );
  },
  {
    onMachine(context: CseContext, thunks: any[]) {
      if (!isThread(context)) {
        return parallelExecute();
      }
      if (context.atomic > 0) {
        throw new Error(
          "parallel-execute cannot be used inside without-interrupts"
        );
      }
      context.stash.push(undefined);
      context.scheduler.spawn(context, thunks);
    },
  }
);

// A nested run of the machine cannot be interrupted, so there a call is atomic as it is
const withoutInterrupts: MachinePrimitive = Object.assign(
  (thunk: any): any => thunk(),
  {
    onMachine(
      context: CseContext,
      [thunk]: any[],
      call: Parameters<MachinePrimitive["onMachine"]>[2]
    ) {
      if (isThread(context)) {
        context.atomic++;
        context.control.push({ tag: "end-atomic" });
      }
      return call(context, thunk, []);
    },
  }
);

const yieldCurrentThread: MachinePrimitive = Object.assign(
  (): undefined => undefined,
  {
    onMachine(context: CseContext) {
      if (isThread(context)) {
        context.yielded = true;
      }
      context.stash.push(undefined);
    },
  }
);

// One step of the machine, so no thread comes between the test and the set
function testAndSet(cell: any): boolean {
  if (!Array.isArray(cell) || cell.length !== 2) {
    throw new Error("test-and-set!: expected a pair");
  }
  if (truthy(cell[0])) {
    return true;
  }
  cell[0] = true;
  return false;
}

/** Defines the names that the concurrent evaluator adds to Scheme §3. */
export function defineConcurrency(
  env: Environment,
  scheduler: Scheduler
): void {
  const names: Record<string, any> = {
    "parallel-execute": parallelExecute,
    "without-interrupts": withoutInterrupts,
    "test-and-set!": testAndSet,
    "yield-current-thread": yieldCurrentThread,
    "schedule-seed": () => core.make_number(String(scheduler.seed)),
    "set-schedule-seed!": (seed: any): undefined => {
      if (!core.is_integer(seed)) {
        throw new Error("set-schedule-seed!: expected an integer");
      }
      scheduler.setSeed((seed as any).coerce());
    },
  };
  for (const [name, value] of Object.entries(names)) {
    env.values.set(name, value);
  }
}
