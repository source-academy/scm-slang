// A module function answers with a promise. Everything else stays synchronous, so whatever
// calls a procedure waits only when it is handed one.

export function isPromise(value: any): value is Promise<any> {
  return typeof value?.then === "function";
}

export function andThen(value: any, next: (value: any) => any): any {
  return isPromise(value) ? value.then(next) : next(value);
}

function drive(
  steps: Generator<any, any, any>,
  step: IteratorResult<any>
): any {
  while (!step.done) {
    if (isPromise(step.value)) {
      return step.value.then(
        value => drive(steps, steps.next(value)),
        error => drive(steps, steps.throw(error))
      );
    }
    step = steps.next(step.value);
  }
  return step.value;
}

/** A built-in that calls procedures: it yields the result of each call to receive its value. */
export function procedural<A extends any[]>(
  body: (...args: A) => Generator<any, any, any>
): (...args: A) => any {
  return (...args: A) => {
    const steps = body(...args);
    return drive(steps, steps.next());
  };
}
