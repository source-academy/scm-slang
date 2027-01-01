// A module function answers with a promise. Everything else stays synchronous, so whatever
// calls a procedure waits only when it is handed one.

export function isPromise(value: any): value is Promise<any> {
  return typeof value?.then === "function";
}

export function andThen(value: any, next: (value: any) => any): any {
  return isPromise(value) ? value.then(next) : next(value);
}

/** A call that a built-in asks for: whoever runs the built-in makes it. */
export type Call = { procedure: any; args: any[] };

export type Steps = Generator<Call, any, any>;

export function call(procedure: any, ...args: any[]): Call {
  return { procedure, args };
}

/** A built-in that calls procedures. The CSE machine takes its steps one by one. */
export type Procedural<A extends any[] = any[]> = ((...args: A) => any) & {
  steps: (...args: A) => Steps;
};

export function isProcedural(value: any): value is Procedural {
  return typeof value?.steps === "function";
}

// For a caller other than the machine, such as another built-in or a module
function drive(steps: Steps, step: IteratorResult<Call, any>): any {
  while (!step.done) {
    const result = step.value.procedure(...step.value.args);
    if (isPromise(result)) {
      return result.then(
        value => drive(steps, steps.next(value)),
        error => drive(steps, steps.throw(error))
      );
    }
    step = steps.next(result);
  }
  return step.value;
}

/** Makes a built-in of steps that yield each call to receive its result. */
export function procedural<A extends any[]>(
  body: (...args: A) => Steps
): Procedural<A> {
  return Object.assign(
    (...args: A): any => {
      const steps = body(...args);
      return drive(steps, steps.next());
    },
    { steps: body }
  );
}
