import * as es from "estree";
import { decode } from "..";
import { apply, truthy } from "../stdlib/base";
import { vector$45$$62$list } from "../stdlib/core-list";
import { isProcedural, isPromise, type Steps } from "../stdlib/procedure";
import type { CseContext } from "./context";
import {
  createEnvironment,
  type Environment,
  createGlobalEnvironment,
  defineVariable,
  lookupVariable,
  setVariable,
} from "./environment";
import { datumToProgram } from "./datum";
import { isMachinePrimitive, type Thread } from "./scheduler";
import { expandNode } from "./instrCreator";
import type { Closure, ControlItem, Instruction } from "./types";
import { isInstruction } from "./types";

function isClosure(value: any): value is Closure {
  return typeof value === "function" && (value as any).tag === "closure";
}

function applyFunction(func: any, args: any[]): any {
  if (typeof func === "function") {
    return func(...args);
  }
  if (func && typeof func === "object" && (func as any).__call__) {
    return (func as any).__call__(...args);
  }
  throw new Error(`Not a function: ${func}`);
}

function evaluateInNewEnv(
  node: es.Program | es.BlockStatement | es.Expression,
  env: ReturnType<typeof createEnvironment>
): any {
  const context: CseContext = {
    control: [node],
    stash: [],
    env,
  };
  return runContext(context);
}

function checkArity({ params, schemeName }: Closure, count: number): void {
  const rest = params.findIndex(param => param.type === "RestElement");
  const required = rest === -1 ? params.length : rest;
  if (count === required || (rest !== -1 && count > required)) {
    return;
  }
  const atLeast = rest === -1 ? "" : "at least ";
  const plural = required === 1 ? "" : "s";
  throw new Error(
    `${schemeName ?? "procedure"}: expected ${atLeast}${required} argument${plural}, but got ${count}`
  );
}

function extendEnv(closure: Closure, args: any[]): Environment {
  checkArity(closure, args.length);
  const funcEnv = createEnvironment(closure.env);
  for (let i = 0; i < closure.params.length; i++) {
    const param = closure.params[i];
    if (param.type === "Identifier") {
      defineVariable(param.name, args[i], funcEnv);
    } else if (param.type === "RestElement") {
      const restName = (param.argument as es.Identifier).name;
      defineVariable(restName, vector$45$$62$list(args.slice(i)), funcEnv);
      break;
    }
  }
  return funcEnv;
}

// A call from outside the machine, such as from compose or a module.
function applyClosure(closure: Closure, args: any[]): any {
  return evaluateInNewEnv(closure.body, extendEnv(closure, args));
}

interface Eval {
  (expression: unknown, env?: Environment): any;
  tag: "eval";
  globalEnv: Environment;
}

function isEval(value: any): value is Eval {
  return typeof value === "function" && value.tag === "eval";
}

// The machine runs eval on its own control; other callers, such as compose, call it as a function.
export function makeEval(globalEnv: Environment): Eval {
  return Object.assign(
    (expression: unknown, env: Environment = globalEnv): any =>
      evaluateInNewEnv(datumToProgram(expression), env),
    { tag: "eval" as const, globalEnv }
  );
}

// Bounds the memory that a recursion without end takes before it is stopped
const MAX_CONTROL_LENGTH = 1_000_000;

function topTag(context: CseContext): string | undefined {
  const item = context.control[context.control.length - 1];
  return item && isInstruction(item) ? item.tag : undefined;
}

// Drops what is left to do in the current procedure.
function unwind(context: CseContext): void {
  while (context.control.length > 0 && topTag(context) !== "restore") {
    context.control.pop();
  }
}

// Enters a procedure body, or the expression of an eval, on the machine's own control, so that
// JavaScript's stack does not grow.
function enter(
  context: CseContext,
  env: Environment,
  body: es.Program | es.BlockStatement | es.Expression
): void {
  // A tail call: nothing is left to do here but to return what the callee returns
  if (topTag(context) === "return") {
    unwind(context);
  }
  if (topTag(context) !== "restore") {
    if (context.control.length > MAX_CONTROL_LENGTH) {
      throw new Error("Maximum recursion depth exceeded");
    }
    context.control.push({ tag: "restore", env: context.env });
  }
  context.env = env;
  context.control.push(body);
}

function makeClosure(
  params: es.Pattern[],
  body: es.BlockStatement | es.Expression,
  env: Environment
): Closure {
  const closure: Closure = Object.assign(
    (...args: any[]): any => applyClosure(closure, args),
    { tag: "closure" as const, params, body, env }
  );
  return closure;
}

// Calls on the machine's own control whatever can run there: a closure, eval, apply, a built-in
// that calls procedures and one that acts on the machine. Returns the promise of a call that has to be waited for.
function call(
  context: CseContext,
  callee: any,
  args: any[]
): Promise<any> | void {
  if (isClosure(callee)) {
    enter(context, extendEnv(callee, args), callee.body);
  } else if (isEval(callee)) {
    const [expression, env = callee.globalEnv] = args;
    enter(context, env, datumToProgram(expression));
  } else if (callee === apply) {
    const [procedure, ...rest] = args;
    return call(context, procedure, apply.spread(rest));
  } else if (isMachinePrimitive(callee)) {
    return callee.onMachine(context, args, call);
  } else if (isProcedural(callee)) {
    return resume(context, callee.steps(...args));
  } else {
    return deliver(context, applyFunction(callee, args));
  }
}

function deliver(context: CseContext, result: any): Promise<any> | void {
  if (isPromise(result)) {
    return result;
  }
  context.stash.push(result);
}

// Runs a built-in up to the next call that it asks for, and comes back to it with the result
function resume(
  context: CseContext,
  steps: Steps,
  value?: any
): Promise<any> | void {
  const next = steps.next(value);
  if (next.done) {
    return deliver(context, next.value);
  }
  context.control.push({ tag: "resume", steps });
  return call(context, next.value.procedure, next.value.args);
}

// Returns the promise of a call that has to be waited for
function executeInstruction(
  context: CseContext,
  instr: Instruction
): Promise<any> | void {
  switch (instr.tag) {
    case "apply": {
      const args: any[] = [];
      for (let i = 0; i < instr.argCount; i++) {
        args.unshift(context.stash.pop());
      }
      const callee = context.stash.pop();

      const spreadAdjusted = args.map((arg, index) => {
        if (instr.spreadMask[index]) {
          return Array.isArray(arg) ? arg : [arg];
        }
        return arg;
      });

      let finalArgs = spreadAdjusted;
      if (
        instr.argCount === 1 &&
        instr.spreadMask[0] &&
        Array.isArray(spreadAdjusted[0])
      ) {
        finalArgs = [...spreadAdjusted[0]];
      }

      return call(context, callee, finalArgs);
    }

    case "and": {
      const value = context.stash.pop();
      if (!truthy(value)) {
        context.stash.push(false);
        return;
      }
      if (instr.operands.length === 0) {
        context.stash.push(value);
        return;
      }
      const [next, ...rest] = instr.operands;
      // The last operand is in tail position, and its value is the value of the whole
      if (rest.length > 0) {
        context.control.push({ tag: "and", operands: rest });
      }
      context.control.push(next);
      return;
    }

    case "or": {
      const value = context.stash.pop();
      if (truthy(value)) {
        context.stash.push(value);
        return;
      }
      if (instr.operands.length === 0) {
        context.stash.push(false);
        return;
      }
      const [next, ...rest] = instr.operands;
      // The last operand is in tail position, and its value is the value of the whole
      if (rest.length > 0) {
        context.control.push({ tag: "or", operands: rest });
      }
      context.control.push(next);
      return;
    }

    case "define": {
      const value = context.stash.pop();
      if (isClosure(value)) {
        value.schemeName ??= decode(instr.name);
      }
      defineVariable(instr.name, value, context.env);
      context.stash.push(undefined);
      return;
    }

    case "assign": {
      const value = context.stash.pop();
      const result = setVariable(instr.name, value, context.env);
      context.stash.push(result);
      return;
    }

    case "branch": {
      const test = context.stash.pop();
      if (truthy(test)) {
        context.control.push(instr.consequent);
      } else if (instr.alternate) {
        context.control.push(instr.alternate);
      } else {
        context.stash.push(undefined);
      }
      return;
    }

    case "build-array": {
      const values: any[] = [];
      for (let i = 0; i < instr.spreadMask.length; i++) {
        values.unshift(context.stash.pop());
      }
      const result = values.map((value, index) => {
        if (instr.spreadMask[index]) {
          return Array.isArray(value) ? value : [value];
        }
        return value;
      });
      context.stash.push(result);
      return;
    }

    case "push":
      context.stash.push(instr.value);
      return;

    case "pop":
      context.stash.pop();
      return;

    case "return":
      unwind(context);
      return;

    case "restore":
      context.env = instr.env;
      return;

    case "resume":
      return resume(context, instr.steps, context.stash.pop());

    // Only a thread pushes it
    case "end-atomic":
      (context as Thread).atomic--;
      return;
  }
}

function dispatchNode(context: CseContext, node: es.Node): void {
  if (expandNode(context.control, node)) {
    return;
  }

  switch (node.type) {
    case "Identifier":
      context.stash.push(lookupVariable(node.name, context.env));
      return;

    case "Literal":
      context.stash.push((node as es.Literal).value);
      return;

    case "ArrowFunctionExpression": {
      const arrow = node as es.ArrowFunctionExpression;
      const closure = makeClosure(arrow.params, arrow.body, context.env);
      context.stash.push(closure);
      return;
    }

    default:
      throw new Error(`Unsupported node type: ${node.type}`);
  }
}

// Runs the next item of the control, which must not be empty. A promise is the result of a
// call that has to be waited for: push its value on the stash before the next step.
export function step(context: CseContext): Promise<any> | void {
  const item = context.control.pop() as ControlItem;
  if (isInstruction(item)) {
    return executeInstruction(context, item);
  }
  dispatchNode(context, item as es.Node);
}

function runContext(context: CseContext): any {
  while (context.control.length > 0) {
    const pending = step(context);
    if (pending) {
      return pending.then(value => {
        context.stash.push(value);
        return runContext(context);
      });
    }
  }

  return context.stash.pop();
}

export function runWithContext(program: es.Program, context: CseContext): any {
  context.control = [program];
  context.stash = [];
  const { env } = context;
  // An error inside a procedure leaves the machine in that procedure's scope
  const finish = () => {
    context.env = env;
    env.flush?.();
  };
  let value: any;
  try {
    value = context.scheduler
      ? context.scheduler.run(context, step)
      : runContext(context);
  } catch (error) {
    finish();
    throw error;
  }
  if (isPromise(value)) {
    return value.finally(finish);
  }
  finish();
  return value;
}

export function evaluate(
  program: es.Program,
  output?: (text: string) => void
): any {
  const context: CseContext = {
    control: [],
    stash: [],
    env: createGlobalEnvironment(output),
  };
  return runWithContext(program, context);
}
