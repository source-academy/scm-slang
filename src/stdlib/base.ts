import * as core from "./core";
import { andThen, call, procedural, type Steps } from "./procedure";
import { formatSchemeValue } from "../utils/scheme-format";

// error definition follows sicp package
export const error: Function = (message: any, ...irritants: any[]) => {
  // As in MIT Scheme: the message as written, then each value, quoted if a string
  throw new Error(
    [
      formatSchemeValue(message, { quoteStrings: false }),
      ...irritants.map(value => formatSchemeValue(value)),
    ].join(" ")
  );
};

// delay and force operations

// in scm-slang, we will represent promises as a list, consisting of a promise tag
// and a pair of whether the promise has already been evaluated and the thunk itself.
// this is similar to the way promises are implemented in chibi-scheme.
// the boolean will be used to check if the promise has previously been forced.
// currently based on SRFI 155.

export const make$45$promise: Function = (thunk: Function) => {
  return list(cons(false, thunk), new _Symbol("promise"));
};

export const promise$63$: Function = (p: any) => {
  return (
    pair$63$(p) &&
    pair$63$(cdr(p)) &&
    symbol$61$$63$(cadr(p), new _Symbol("promise"))
  );
};

export const force: Function = procedural(function* (p: any) {
  if (!promise$63$(p)) {
    error("force: expected promise");
  }

  // get the pair of the promise
  const promise_pair = car(p);

  // if previously forced
  if (car(promise_pair)) {
    return cdr(promise_pair);
  }

  // else force the promise
  const result = yield call(cdr(promise_pair));

  // and update the promise
  set$45$car$33$(promise_pair, true);
  set$45$cdr$33$(promise_pair, result);
  return result;
});

export const promise$45$forced$63$: Function = (p: any) => {
  if (!promise$63$(p)) {
    return false;
  }
  return caar(p);
};

// procedural operations

const identity: Function = (x: any) => x;
export const compose: Function = (...fs: Function[]) => {
  return fs.reduce((f, g) => (x: any) => andThen(g(x), y => f(y)), identity);
};

// The arguments of the procedure that apply is given: its own, with the last, a list, spread out
const applyArguments = (args: any[]): any[] => {
  const lastList = args[args.length - 1];
  if (!list$63$(lastList)) {
    error("apply: last argument must be a list");
  }
  const allArgs = args.slice(0, -1);
  for (let current = lastList; current !== null; current = cdr(current)) {
    allArgs.push(car(current));
  }
  return allArgs;
};

// The machine spreads the arguments itself, so that apply in tail position is a tail call
export const apply = Object.assign(
  (fun: Function, ...args: any[]): any => fun(...applyArguments(args)),
  { spread: applyArguments }
);

export const procedure$63$: Function = (p: any) => typeof p === "function";

// boolean operations

export const boolean$63$: (a: any) => boolean = core.is_boolean;
export const truthy: (a: any) => boolean = core.truthy;
const atomic_or: (a: any, b: any) => boolean = core.atomic_or;
const atomic_and: (a: any, b: any) => boolean = core.atomic_and;

export const not: Function = core.atomic_not;
export const and: Function = (...args: any[]) => args.reduce(atomic_and, true);
export const or: Function = (...args: any[]) => args.reduce(atomic_or, false);
export const boolean$61$$63$: Function = (p1: any, p2: any) =>
  and(boolean$63$(p1), boolean$63$(p2), or(and(p1, p2), not(or(p1, p2))));

// math operations

export const make_number: Function = core.make_number;
export const number$63$: Function = core.is_number;
export const integer$63$: Function = core.is_integer;
export const rational$63$: Function = core.is_rational;
export const real$63$: Function = core.is_real;
export const complex$63$: Function = core.is_complex;
export const exact$63$: Function = core.is_exact;
export const inexact$63$: Function = core.is_inexact;
const atomic_negate: Function = core.atomic_negate;
const atomic_inverse: Function = core.atomic_inverse;
const atomic_less_than: Function = core.atomic_less_than;
const atomic_less_than_or_equals: Function = core.atomic_less_than_or_equals;
const atomic_greater_than: Function = core.atomic_greater_than;
const atomic_greater_than_or_equals: Function =
  core.atomic_greater_than_or_equals;
const atomic_equals: (a: core.SchemeNumber, b: core.SchemeNumber) => boolean =
  core.atomic_equals;
const atomic_add: (
  a: core.SchemeNumber,
  b: core.SchemeNumber
) => core.SchemeNumber = core.atomic_add;
const atomic_subtract: (
  a: core.SchemeNumber,
  b: core.SchemeNumber
) => core.SchemeNumber = core.atomic_subtract;
const atomic_multiply: (
  a: core.SchemeNumber,
  b: core.SchemeNumber
) => core.SchemeNumber = core.atomic_multiply;
const atomic_divide: (
  a: core.SchemeNumber,
  b: core.SchemeNumber
) => core.SchemeNumber = core.atomic_divide;

export const $61$: Function = (
  first: core.SchemeNumber,
  second: core.SchemeNumber,
  ...rest: core.SchemeNumber[]
) => {
  if (rest.length === 0) {
    return atomic_equals(first, second);
  }

  return atomic_equals(first, second) && $61$(second, ...rest);
};

export const $60$: Function = (
  first: core.SchemeNumber,
  second: core.SchemeNumber,
  ...rest: core.SchemeNumber[]
) => {
  if (rest.length === 0) {
    return atomic_less_than(first, second);
  }

  return atomic_less_than(first, second) && $60$(second, ...rest);
};

export const $60$$61$: Function = (
  first: core.SchemeNumber,
  second: core.SchemeNumber,
  ...rest: core.SchemeNumber[]
) => {
  if (rest.length === 0) {
    return atomic_less_than_or_equals(first, second);
  }

  return atomic_less_than_or_equals(first, second) && $60$$61$(second, ...rest);
};

export const $62$: Function = (
  first: core.SchemeNumber,
  second: core.SchemeNumber,
  ...rest: core.SchemeNumber[]
) => {
  if (rest.length === 0) {
    return atomic_greater_than(first, second);
  }

  return atomic_greater_than(first, second) && $62$(second, ...rest);
};

export const $62$$61$: Function = (
  first: core.SchemeNumber,
  second: core.SchemeNumber,
  ...rest: core.SchemeNumber[]
) => {
  if (rest.length === 0) {
    return atomic_greater_than_or_equals(first, second);
  }

  return (
    atomic_greater_than_or_equals(first, second) && $62$$61$(second, ...rest)
  );
};

export const zero$63$: Function = (n: core.SchemeNumber) =>
  $61$(n, make_number(0));
export const infinity$63$: Function = (n: core.SchemeNumber) =>
  $61$(n, core.SchemeReal.INFINITY) || $61$(n, core.SchemeReal.NEG_INFINITY);
export const nan$63$: Function = (n: core.SchemeNumber) =>
  n === core.SchemeReal.NAN;
export const positive$63$: Function = (n: core.SchemeNumber) =>
  $62$(n, make_number(0));
export const negative$63$: Function = (n: core.SchemeNumber) =>
  $60$(n, make_number(0));
export const max: Function = (
  first: core.SchemeNumber,
  ...args: core.SchemeNumber[]
) =>
  args.reduce(
    (max, current, index, array) =>
      atomic_greater_than(current, max) ? current : max,
    first
  );
export const min: Function = (
  first: core.SchemeNumber,
  ...args: core.SchemeNumber[]
) =>
  args.reduce(
    (min, current, index, array) =>
      atomic_less_than(current, min) ? current : min,
    first
  );
export const $43$: Function = (...args: core.SchemeNumber[]) =>
  args.reduce(atomic_add, make_number(0));
export const $45$: Function = (
  first: core.SchemeNumber,
  ...args: core.SchemeNumber[]
) =>
  args.length === 0
    ? atomic_negate(first)
    : atomic_subtract(first, $43$(...args));
export const $42$: Function = (...args: core.SchemeNumber[]) =>
  args.reduce(atomic_multiply, make_number(1));
export const $47$: Function = (
  first: core.SchemeNumber,
  ...args: core.SchemeNumber[]
) =>
  args.length === 0
    ? atomic_inverse(first)
    : atomic_divide(first, $42$(...args));
export const abs: Function = (n: core.SchemeNumber[]) =>
  negative$63$(n) ? atomic_negate(n) : n;

export const quotient: Function = (
  a: core.SchemeInteger,
  b: core.SchemeInteger
) => {
  if (!integer$63$(a) || !integer$63$(b)) {
    error("quotient: expected integers");
  }
  if (atomic_equals(b, make_number(0))) {
    error("quotient: division by zero");
  }

  let remainder = modulo(a, b);

  let quotient = atomic_divide(
    atomic_subtract(a, remainder),
    b
  ) as core.SchemeInteger;

  if (atomic_equals(remainder, make_number(0))) {
    return quotient;
  }

  // if both a and b are same-signed, we are done
  if (
    atomic_less_than(a, make_number(0)) &&
    atomic_less_than(b, make_number(0))
  ) {
    return quotient;
  }

  if (
    atomic_greater_than(a, make_number(0)) &&
    atomic_greater_than(b, make_number(0))
  ) {
    return quotient;
  }

  // if a is negative, we need to increment the quotient
  // to account for the remainder
  if (atomic_less_than(a, make_number(0))) {
    quotient = atomic_add(quotient, make_number(1)) as core.SchemeInteger;
  }

  // if b is negative, we need to decrement the quotient
  // to account for the remainder
  if (atomic_less_than(b, make_number(0))) {
    quotient = atomic_add(quotient, make_number(1)) as core.SchemeInteger;
  }

  return quotient;
};

export const remainder: Function = (
  a: core.SchemeInteger,
  b: core.SchemeInteger
) => {
  if (!integer$63$(a) || !integer$63$(b)) {
    error("remainder: expected integers");
  }
  if (atomic_equals(b, make_number(0))) {
    error("remainder: division by zero");
  }

  let q = quotient(a, b);

  let remainder = atomic_subtract(
    a,
    atomic_multiply(q, b)
  ) as core.SchemeInteger;

  return remainder;
};

export const modulo: Function = (
  a: core.SchemeInteger,
  b: core.SchemeInteger
) => {
  if (!integer$63$(a) || !integer$63$(b)) {
    error("modulo: expected integers");
  }
  if (atomic_equals(b, make_number(0))) {
    error("modulo: division by zero");
  }

  let working = a;

  while (atomic_greater_than_or_equals(abs(working), abs(b))) {
    if (atomic_less_than(working, make_number(0))) {
      if (atomic_less_than(b, make_number(0))) {
        working = atomic_subtract(working, b) as core.SchemeInteger;
      } else {
        working = atomic_add(working, b) as core.SchemeInteger;
      }
    } else {
      if (atomic_less_than(b, make_number(0))) {
        working = atomic_add(working, b) as core.SchemeInteger;
      } else {
        working = atomic_subtract(working, b) as core.SchemeInteger;
      }
    }
  }

  // we need to deal with the sign of the result
  // in 4 separate cases
  if (atomic_less_than(working, make_number(0))) {
    if (atomic_less_than(b, make_number(0))) {
      // both are negative
      // do nothing
      return working;
    } else {
      // b is positive
      // result needs to be positive - add b to the working
      return atomic_add(working, b) as core.SchemeInteger;
    }
  } else {
    if (atomic_less_than(b, make_number(0))) {
      // b is negative
      // result needs to be negative - add b to the working
      return atomic_add(working, b) as core.SchemeInteger;
    } else {
      // both are positive
      // do nothing
      return working;
    }
  }
};

function atomic_gcd(
  a: core.SchemeInteger,
  b: core.SchemeInteger
): core.SchemeInteger {
  if (atomic_equals(b, make_number(0))) {
    return abs(a);
  }
  return abs(atomic_gcd(b, remainder(a, b)));
}

export const gcd: Function = (...vals: core.SchemeInteger[]) => {
  if (vals.length === 0) {
    return core.SchemeInteger.EXACT_ZERO;
  }

  if (vals.length === 1) {
    return vals[0];
  }

  return vals.reduce(atomic_gcd);
};

function atomic_lcm(
  a: core.SchemeInteger,
  b: core.SchemeInteger
): core.SchemeInteger {
  return abs(atomic_multiply(quotient(a, gcd(a, b)), b)) as core.SchemeInteger;
}

export const lcm: Function = (...vals: core.SchemeInteger[]) => {
  if (vals.length === 0) {
    return core.SchemeInteger.build(1);
  }

  if (vals.length === 1) {
    return vals[0];
  }

  return vals.reduce(atomic_lcm);
};

export const odd$63$: Function = core.odd$63$;
export const even$63$: Function = core.even$63$;

export const numerator: Function = core.numerator;
export const denominator: Function = core.denominator;
export const exact: Function = core.exact;
export const inexact: Function = core.inexact;
export const exact$45$$62$inexact: Function = core.inexact;
export const inexact$45$$62$exact: Function = core.exact;

export const square: Function = (n: core.SchemeNumber) => $42$(n, n);
export const expt: Function = core.expt;
export const exp: Function = core.exp;
export const log: Function = core.log;
export const sqrt: Function = core.sqrt;
export const sin: Function = core.sin;
export const cos: Function = core.cos;
export const tan: Function = core.tan;
export const asin: Function = core.asin;
export const acos: Function = core.acos;
export const atan: Function = core.atan;
export const floor: Function = core.floor;
export const ceiling: Function = core.ceiling;
export const truncate: Function = core.truncate;
export const round: Function = core.round;
export const make$45$rectangular: Function = core.make$45$rectangular;
export const make$45$polar: Function = core.make$45$polar;
export const real$45$part: Function = core.real$45$part;
export const imag$45$part: Function = core.imag$45$part;
export const magnitude: Function = core.magnitude;
export const angle: Function = core.angle;

export const PI = core.PI;
export const E = core.E;
export const SQRT2 = core.SQRT2;
export const SQRT1$47$2 = core.SQRT1_2;
export const LN2 = core.LN2;
export const LN10 = core.LN10;
export const LOG2E = core.LOG2E;
export const LOG10E = core.LOG10E;

// pair operations

export const cons: Function = core.pair;
export const xcons: Function = (x: any, y: any) => core.pair(y, x);

// low level, but it works.
// follows SICP's implementation.
const array_test: Function = (p: any) => {
  if (Array.isArray === undefined) {
    return p instanceof Array;
  }
  return Array.isArray(p);
};
export const pair$63$: Function = (p: any) =>
  array_test(p) && p.length === 2 && p.pair === true;
export const not$45$pair$63$: Function = compose(not, pair$63$);
export const set$45$car$33$: Function = (p: core.Pair | core.List, v: any) => {
  if (pair$63$(p)) {
    (p as core.Pair)[0] = v;
    return;
  }
  error("set-car!: expected pair");
};
export const set$45$cdr$33$: Function = (p: core.Pair | core.List, v: any) => {
  if (pair$63$(p)) {
    (p as core.Pair)[1] = v;
    return;
  }
  error("set-cdr!: expected pair");
};

// cxr operations

export const car: (p: core.Pair | core.List) => any = (
  p: core.Pair | core.List
) => {
  if (pair$63$(p)) {
    return (p as core.Pair)[0];
  }
  error("car: expected pair");
};
export const cdr: (p: core.Pair | core.List) => any = (
  p: core.Pair | core.List
) => {
  if (pair$63$(p)) {
    return (p as core.Pair)[1];
  }
  error("cdr: expected pair");
};
export const caar: Function = compose(car, car);
export const cadr: Function = compose(car, cdr);
export const cdar: Function = compose(cdr, car);
export const cddr: Function = compose(cdr, cdr);
export const caaar: Function = compose(car, caar);
export const caadr: Function = compose(car, cadr);
export const cadar: Function = compose(car, cdar);
export const caddr: Function = compose(car, cddr);
export const cdaar: Function = compose(cdr, caar);
export const cdadr: Function = compose(cdr, cadr);
export const cddar: Function = compose(cdr, cdar);
export const cdddr: Function = compose(cdr, cddr);
export const caaaar: Function = compose(car, caaar);
export const caaadr: Function = compose(car, caadr);
export const caadar: Function = compose(car, cadar);
export const caaddr: Function = compose(car, caddr);
export const cadaar: Function = compose(car, cdaar);
export const cadadr: Function = compose(car, cdadr);
export const caddar: Function = compose(car, cddar);
export const cadddr: Function = compose(car, cdddr);
export const cdaaar: Function = compose(cdr, caaar);
export const cdaadr: Function = compose(cdr, caadr);
export const cdadar: Function = compose(cdr, cadar);
export const cdaddr: Function = compose(cdr, caddr);
export const cddaar: Function = compose(cdr, cadaar);
export const cddadr: Function = compose(cdr, cadadr);
export const cdddar: Function = compose(cdr, caddar);
export const cddddr: Function = compose(cdr, cadddr);

// list operations (SRFI-1)

// A loop over an array: a long list must neither use up the stack nor be passed as arguments
const listOf = (values: any[]): any => {
  let result: any = null;
  for (let i = values.length - 1; i >= 0; i--) {
    result = cons(values[i], result);
  }
  return result;
};
export const list: Function = (...args: any[]) => listOf(args);
export const null$63$: Function = (xs: core.List) => xs === null;
export const list$42$: Function = (curr: any, ...rest: any[]) =>
  rest.length === 0 ? curr : cons(curr, list$42$(...rest));
export const cons$42$: Function = list$42$;
export const make$45$list: Function = (
  n: core.SchemeNumber,
  v: any = make_number(0)
) =>
  $61$(n, make_number(0))
    ? null
    : cons(v, make$45$list(atomic_subtract(n, make_number(1)), v));
export const list$45$tabulate: Function = procedural(function* (
  n: core.SchemeNumber,
  f: (a: core.SchemeNumber) => any
) {
  const values: any[] = [];
  while (!$61$(n, make_number(0))) {
    values.push(yield call(f, n));
    n = atomic_subtract(n, make_number(1));
  }
  return listOf(values);
});

export const list$45$tail: Function = (xs: core.List, k: core.SchemeNumber) =>
  $61$(k, make_number(0)) ? xs : list$45$tail(cdr(xs), $45$(k, make_number(1)));
export const list$45$ref: Function = (xs: core.List, k: core.SchemeNumber) =>
  car(list$45$tail(xs, k));

export const last: Function = (xs: core.List) =>
  null$63$(xs)
    ? error("last: empty list")
    : null$63$(cdr(xs))
      ? car(xs)
      : last(cdr(xs));
export const last$45$pair: Function = (xs: core.List) =>
  null$63$(xs)
    ? error("last-pair: empty list")
    : null$63$(cdr(xs))
      ? xs
      : last$45$pair(cdr(xs));

export const circular$45$list: Function = (...args: any[]) => {
  const normal_list = list(...args);
  if (null$63$(normal_list)) {
    return normal_list;
  }
  // else set the last pair to the list
  set$45$cdr$33$(last$45$pair(normal_list), normal_list);
  return normal_list;
};

export const first: Function = car;
export const second: Function = cadr;
export const third: Function = caddr;
export const fourth: Function = cadddr;
export const fifth: Function = compose(car, cddddr);
export const sixth: Function = compose(cadr, cddddr);
export const seventh: Function = compose(caddr, cddddr);
export const eighth: Function = compose(cadddr, cddddr);
export const ninth: Function = compose(car, cddddr, cddddr);
export const tenth: Function = compose(cadr, cddddr, cddddr);

export const list$45$set$33$: Function = (
  xs: core.List,
  k: core.SchemeNumber,
  v: any
) => set$45$car$33$(list$45$tail(xs, k), v);

export const circular$45$list$63$: Function = (cxs: any) => {
  function c_list_helper(xs: core.List, ys: core.List): boolean {
    // we shall do this with the fast and slow pointer method
    if (null$63$(xs) || null$63$(ys)) {
      return false;
    }

    if (not$45$pair$63$(xs) || not$45$pair$63$(ys)) {
      return false;
    }

    if (not$45$pair$63$(cdr(ys))) {
      return false;
    }

    if (xs === ys) {
      return true;
    }

    return c_list_helper(cdr(xs), cddr(ys));
  }

  if (null$63$(cxs) || not$45$pair$63$(cxs)) {
    return false;
  }

  return c_list_helper(cxs, cdr(cxs));
};

export const proper$45$list$63$: Function = (pxs: any) => {
  function is_list(xs: core.List): boolean {
    if (null$63$(xs)) {
      return true;
    }
    if (not$45$pair$63$(xs)) {
      return false;
    }
    return is_list(cdr(xs));
  }
  return !circular$45$list$63$(pxs) && is_list(pxs);
};
export const dotted$45$list$63$: Function = (dxs: any) =>
  !proper$45$list$63$(dxs) && !circular$45$list$63$(dxs);

export const null$45$list$63$: Function = null$63$;

export const list$63$: Function = proper$45$list$63$;

export const filter: Function = procedural(function* (
  pred: Function,
  xs: core.List
) {
  const kept: any[] = [];
  while (!null$63$(xs)) {
    if (yield call(pred, car(xs))) {
      kept.push(car(xs));
    }
    xs = cdr(xs);
  }
  return listOf(kept);
});

export const any: Function = procedural(function* (
  pred: Function,
  xs: core.List
) {
  while (!null$63$(xs)) {
    if (yield call(pred, car(xs))) {
      return true;
    }
    xs = cdr(xs);
  }
  return false;
});

// The argument lists of a call for each element, up to the end of the shortest list
const rows = (lists: core.List[]): any[][] => {
  const result: any[][] = [];
  while (!lists.some(xs => xs === null)) {
    result.push(lists.map(car));
    lists = lists.map(cdr);
  }
  return result;
};

export const map: Function = procedural(function* (
  f: Function,
  xs: core.List,
  ...rest: core.List[]
) {
  const values: any[] = [];
  for (const row of rows([xs, ...rest])) {
    values.push(yield call(f, ...row));
  }
  return listOf(values);
});

export const fold: Function = procedural(function* (
  f: Function,
  acc: any,
  xs: core.List,
  ...rest: core.List[]
) {
  for (const row of rows([xs, ...rest])) {
    acc = yield call(f, acc, ...row);
  }
  return acc;
});

export const fold$45$left: Function = fold;

export const fold$45$right: Function = procedural(function* (
  f: Function,
  acc: any,
  xs: core.List,
  ...rest: core.List[]
) {
  for (const row of rows([xs, ...rest]).reverse()) {
    acc = yield call(f, ...row, acc);
  }
  return acc;
});

export const reduce: Function = procedural(function* (
  f: Function,
  ridentity: any,
  xs: core.List
) {
  return null$63$(xs) ? ridentity : yield call(fold, f, car(xs), cdr(xs));
});

export const reduce$45$left: Function = reduce;

export const reduce$45$right: Function = procedural(function* (
  f: Function,
  ridentity: any,
  xs: core.List
) {
  return null$63$(xs)
    ? ridentity
    : yield call(fold$45$right, f, car(xs), cdr(xs));
});

// As in SRFI 1: each list is compared with the next, element by element
export const list$61$: Function = procedural(function* (
  elt: (x: any, y: any) => boolean,
  ...lists: core.List[]
): Steps {
  for (let i = 1; i < lists.length; i++) {
    let xs = lists[i - 1];
    let ys = lists[i];
    while (xs !== null && ys !== null) {
      if (!truthy(yield call(elt, car(xs), car(ys)))) return false;
      xs = cdr(xs);
      ys = cdr(ys);
    }
    // One list is longer than the other
    if (xs !== ys) return false;
  }
  return true;
});

export const list$45$copy: Function = (xs: core.List) =>
  fold$45$right(cons, null, xs);

export const length: Function = (xs: core.List) =>
  fold$45$left(
    (acc: core.SchemeNumber, _: any) => atomic_add(acc, make_number(1)),
    make_number(0),
    xs
  );

export const length$43$: Function = (xs: core.List) =>
  circular$45$list$63$(xs) ? error("length: infinite list") : length(xs);

export const append: Function = (...xss: core.List[]) => {
  if (xss.length === 0) {
    return null;
  }

  const first = xss[0];
  const rest = xss.slice(1);

  if (null$63$(first)) {
    return append(...rest);
  }

  return cons(car(first), append(cdr(first), ...rest));
};

export const concatenate: Function = (xss: core.List) => apply(append, xss);

export const reverse: Function = (xs: core.List) =>
  fold$45$left(xcons, null, xs);

export const take: Function = (xs: core.List, i: core.SchemeNumber) => {
  if ($61$(i, make_number(0))) {
    return null;
  } else {
    return cons(car(xs), take(cdr(xs), atomic_subtract(i, make_number(1))));
  }
};

export const take$45$right: Function = (
  xs: core.List,
  i: core.SchemeNumber
) => {
  const reversed_list = reverse(xs);
  return reverse(take(reversed_list, i));
};

export const drop: Function = (xs: core.List, i: core.SchemeNumber) => {
  if ($61$(i, make_number(0))) {
    return xs;
  } else {
    return drop(cdr(xs), atomic_subtract(i, make_number(1)));
  }
};

export const drop$45$right: Function = (
  xs: core.List,
  i: core.SchemeNumber
) => {
  const reversed_list = reverse(xs);
  return reverse(drop(reversed_list, i));
};

// splice resolution

class SpliceMarker {
  value: core.List;
  constructor(value: core.List) {
    this.value = value;
  }
}

export const $36$make$45$splice: Function = (xs: core.List) =>
  new SpliceMarker(xs);

// at runtime, splices the list into the parent list.
export const $36$resolve$45$splice: Function = (xs: core.List) => {
  if (null$63$(xs)) {
    return null;
  }

  const first = car(xs);
  const rest = cdr(xs);

  if (first instanceof SpliceMarker) {
    if (!list$63$(first.value)) {
      error("splice: expected list");
    }
    return append(first.value, $36$resolve$45$splice(rest));
  } else {
    return cons(first, $36$resolve$45$splice(rest));
  }
};

// vectors (SRFI-133)

export const make$45$vector: Function = (
  size: core.SchemeNumber,
  fill: any = make_number(0)
) => new Array(core.coerce_to_number(size)).fill(fill);

export const vector: Function = (...args: any[]) => args;

// vector-unfold

// vector-unfold-right

// vector-copy

// vector-append

// vector-concatenate

// vector-append-subvectors

export const vector$63$: Function = (v: any) => Array.isArray(v);

export const vector$45$empty$63$: Function = (v: any[]) =>
  vector$63$(v) && v.length === 0;

// vector=

export const vector$45$ref: Function = (v: any[], i: core.SchemeNumber) => {
  const index = core.coerce_to_number(i);
  if (index < 0 || index >= v.length) {
    error("vector-ref: index out of bounds");
  }
  return v[index];
};

export const vector$45$length: Function = (v: any[]) => make_number(v.length);

// all iteration functions not implemented yet

// all search functions not implemented yet

export const vector$45$set$33$: Function = (
  v: any[],
  i: core.SchemeNumber,
  x: any
) => {
  const index = core.coerce_to_number(i);
  if (index < 0 || index >= v.length) {
    error("vector-set!: index out of bounds");
  }
  v[index] = x;
};

export const vector$45$$62$list = core.vector$45$$62$list;

export const list$45$$62$vector = (l: core.List) => {
  const arr: any[] = [];
  let current = l;
  while (current !== null) {
    arr.push(car(current));
    current = cdr(current);
  }
  return arr;
};

export const vector$45$fill$33$: Function = (
  v: any[],
  fill: any,
  start?: core.SchemeNumber,
  end?: core.SchemeNumber
) => {
  const s = start === undefined ? 0 : core.coerce_to_number(start);
  const e = end === undefined ? v.length : core.coerce_to_number(end);
  v.fill(fill, s, e);
};

// symbols

export class _Symbol {
  sym: string;
  constructor(sym: string) {
    this.sym = sym;
  }

  toString() {
    return this.sym;
  }

  equals(other: any) {
    return other instanceof _Symbol && this.sym === other.sym;
  }
}

export const symbol$63$ = function (s: any): boolean {
  return s instanceof _Symbol;
};

export const symbol$61$$63$ = function (s1: any, s2: any): boolean {
  return s1 instanceof _Symbol && s2 instanceof _Symbol && s1.equals(s2);
};

export const string$45$$62$symbol = (s: string) => new _Symbol(s);

// equality predicates

export const eq$63$ = function (x: any, y: any): boolean {
  if (symbol$63$(x) && symbol$63$(y)) {
    return x.sym === y.sym;
  } else if (number$63$(x) && number$63$(y)) {
    return $61$(x, y);
  } else {
    return x === y;
  }
};

export const eqv$63$ = eq$63$;

export const equal$63$ = function (x: any, y: any): boolean {
  if (x === y) {
    return true;
  } else if (number$63$(x) && number$63$(y)) {
    return $61$(x, y);
  } else if (pair$63$(x) && pair$63$(y)) {
    return equal$63$(car(x), car(y)) && equal$63$(cdr(x), cdr(y));
  } else if (symbol$63$(x) && symbol$63$(y)) {
    return x.sym === y.sym;
  } else if (vector$63$(x) && vector$63$(y)) {
    if (vector$45$length(x) !== vector$45$length(y)) {
      return false;
    }
    for (let i = 0; i < vector$45$length(x); i++) {
      if (!equal$63$(x[i], y[i])) {
        return false;
      }
    }
    return true;
  } else {
    return false;
  }
};

// string operations

export const string$63$: Function = (s: any) => typeof s === "string";

export const make$45$string: Function = (
  n: core.SchemeNumber,
  ch: string = " "
) => {
  // make sure that the character is a single character
  if (ch.length !== 1) {
    error("make-string: expected single character");
  }

  let result = "";

  for (let i = 0; i < core.coerce_to_number(n); i++) {
    result += ch;
  }

  return result;
};

export const string = (...args: string[]) => args.join("");

export const string$45$length: Function = (s: string) =>
  make_number(String(s.length));

export const string$45$ref: Function = (s: string, i: core.SchemeNumber) => {
  const index = core.coerce_to_number(i);
  if (index < 0 || index >= s.length) {
    error("string-ref: index out of bounds");
  }
  return s[index];
};

export const string$61$$63$: Function = (s1: string, s2: string) => s1 === s2;

export const string$60$$63$: Function = (s1: string, s2: string) => s1 < s2;

export const string$62$$63$: Function = (s1: string, s2: string) => s1 > s2;

export const string$60$$61$$63$: Function = (s1: string, s2: string) =>
  s1 <= s2;

export const string$62$$61$$63$: Function = (s1: string, s2: string) =>
  s1 >= s2;

export const substring: Function = (
  s: string,
  start: core.SchemeNumber,
  end?: core.SchemeNumber
) => {
  const s_start = core.coerce_to_number(start);
  const s_end = end === undefined ? s.length : core.coerce_to_number(end);
  if (s_start < 0 || s_end > s.length || s_start > s_end) {
    error("substring: index out of bounds");
  }
  return s.substring(s_start, s_end);
};

export const string$45$append: Function = string;

export const string$45$copy: Function = (s: string) => s;

export const string$45$map: Function = procedural(function* (
  f: Function,
  s: string
) {
  let result = "";
  for (let i = 0; i < s.length; i++) {
    result += yield call(f, s[i]);
  }
  return result;
});

export const string$45$for$45$each: Function = procedural(function* (
  f: Function,
  s: string
) {
  for (let i = 0; i < s.length; i++) {
    yield call(f, s[i]);
  }
});

export const string$45$$62$number: Function = (s: string) => {
  try {
    return make_number(s);
  } catch (e) {
    error("string->number: invalid number");
  }
};

export const number$45$$62$string: Function = (n: core.SchemeNumber) =>
  n.toString();

export const string$45$$62$list: Function = (s: string) => {
  let result = null;
  for (let i = s.length - 1; i >= 0; i--) {
    result = cons(s[i], result);
  }
  return result;
};

export const list$45$$62$string: Function = (l: core.List) => {
  let result = "";
  let current = l;
  while (current !== null) {
    result += String(car(current));
    current = cdr(current);
  }
  return result;
};

// Names that the book uses, beyond R7RS as well as within it

export const nil = null;

/** A random number from 0 up to n, exact if n is. */
export const random: Function = (n: core.SchemeNumber) => {
  const limit = core.coerce_to_number(n);
  return exact$63$(n)
    ? make_number(String(Math.floor(Math.random() * limit)))
    : core.SchemeReal.build(Math.random() * limit);
};

/** Microseconds, as in MIT Scheme. */
export const runtime: Function = () =>
  make_number(String(Math.round(performance.now() * 1000)));

export const symbol$45$$62$string: Function = (s: _Symbol) => {
  if (!symbol$63$(s)) {
    error("symbol->string: expected symbol, got", s);
  }
  return s.sym;
};

export const memq: Function = (x: any, xs: core.List) => {
  let current: any = xs;
  while (current !== null && !eq$63$(x, car(current))) {
    current = cdr(current);
  }
  return current === null ? false : current;
};

export const memv: Function = (x: any, xs: core.List) => {
  let current: any = xs;
  while (current !== null && !eqv$63$(x, car(current))) {
    current = cdr(current);
  }
  return current === null ? false : current;
};

// member and assoc take the equality to use as an optional last argument
export const member: Function = procedural(function* (
  x: any,
  xs: core.List,
  same: Function = equal$63$
) {
  let current: any = xs;
  while (current !== null && (yield call(same, x, car(current))) === false) {
    current = cdr(current);
  }
  return current === null ? false : current;
});

function* search(
  key: any,
  alist: core.List,
  same: Function
): Generator<any, any, any> {
  let current: any = alist;
  while (current !== null) {
    const entry: any = car(current);
    if ((yield call(same, key, car(entry))) !== false) return entry;
    current = cdr(current);
  }
  return false;
}

export const assq: Function = procedural(function* (k: any, xs: core.List) {
  return yield* search(k, xs, eq$63$);
});
export const assv: Function = procedural(function* (k: any, xs: core.List) {
  return yield* search(k, xs, eqv$63$);
});
export const assoc: Function = procedural(function* (
  k: any,
  xs: core.List,
  same: Function = equal$63$
) {
  return yield* search(k, xs, same);
});

export const for$45$each: Function = procedural(function* (
  f: Function,
  ...lists: core.List[]
) {
  for (const row of rows(lists)) {
    yield call(f, ...row);
  }
});

// Streams, as in section 3.5: a pair of the head and a promise of the rest

export const the$45$empty$45$stream = null;
export const stream$45$null$63$: Function = (s: any) => s === null;
export const stream$45$car: Function = (s: any) => car(s);
export const stream$45$cdr: Function = procedural(function* (s: any) {
  return yield call(force, cdr(s));
});

const stream = (head: any, tail: () => any) =>
  cons(head, make$45$promise(tail));

export const stream$45$map: Function = procedural(function* (
  f: Function,
  ...streams: any[]
): Generator<any, any, any> {
  if (streams.some(s => s === null)) {
    return null;
  }
  const head = yield call(f, ...streams.map(s => car(s)));
  return stream(
    head,
    procedural(function* () {
      const tails: any[] = [];
      for (const s of streams) {
        tails.push(yield call(stream$45$cdr, s));
      }
      return yield call(stream$45$map, f, ...tails);
    })
  );
});

export const stream$45$filter: Function = procedural(function* (
  pred: Function,
  s: any
): Generator<any, any, any> {
  // A loop: a long run of rejected elements must not use up the stack
  while (s !== null && !truthy(yield call(pred, car(s)))) {
    s = yield call(stream$45$cdr, s);
  }
  return s === null
    ? null
    : stream(
        car(s),
        procedural(function* () {
          const tail = yield call(stream$45$cdr, s);
          return yield call(stream$45$filter, pred, tail);
        })
      );
});

export const stream$45$for$45$each: Function = procedural(function* (
  f: Function,
  s: any
) {
  while (s !== null) {
    yield call(f, car(s));
    s = yield call(stream$45$cdr, s);
  }
});

export const stream$45$tail: Function = procedural(function* (s: any, k: any) {
  let current = s;
  for (let i = 0; i < core.coerce_to_number(k); i++) {
    current = yield call(stream$45$cdr, current);
  }
  return current;
});

export const stream$45$head: Function = procedural(function* (s: any, k: any) {
  const items: any[] = [];
  let current = s;
  for (let i = 0; i < core.coerce_to_number(k); i++) {
    // the tail of the last element asked for stays unforced
    if (i > 0) current = yield call(stream$45$cdr, current);
    items.push(car(current));
  }
  return list(...items);
});

export const stream$45$ref: Function = procedural(function* (
  s: any,
  n: core.SchemeNumber
) {
  for (let i = core.coerce_to_number(n); i > 0; i--) {
    s = yield call(stream$45$cdr, s);
  }
  return car(s);
});

export const stream$45$append: Function = (s1: any, s2: any): any =>
  s1 === null
    ? s2
    : stream(
        car(s1),
        procedural(function* () {
          const tail = yield call(stream$45$cdr, s1);
          return stream$45$append(tail, s2);
        })
      );
