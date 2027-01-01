// One line for each built-in name: how it is used, then what it does, separated by " | ".
const TABLE = `
(number? v) | Whether v is a number.
(integer? v) | Whether v is an integer.
(rational? v) | Whether v is a rational number.
(real? v) | Whether v is a real number.
(complex? v) | Whether v is a complex number.
(exact? z) | Whether the number z is exact.
(inexact? z) | Whether the number z is inexact.
(+ z ...) | The sum of the numbers.
(- z w ...) | The difference of the numbers, or the negation of a single one.
(* z ...) | The product of the numbers.
(/ z w ...) | The quotient of the numbers, or the reciprocal of a single one.
(= x y ...) | Whether the numbers are equal.
(< x y ...) | Whether the numbers increase.
(<= x y ...) | Whether the numbers do not decrease.
(> x y ...) | Whether the numbers decrease.
(>= x y ...) | Whether the numbers do not increase.
(zero? z) | Whether z is zero.
(positive? x) | Whether x is positive.
(negative? x) | Whether x is negative.
(odd? n) | Whether the integer n is odd.
(even? n) | Whether the integer n is even.
(nan? z) | Whether z is not a number.
(infinity? z) | Whether z is infinite.
(abs x) | The absolute value of x.
(max x y ...) | The largest of the numbers.
(min x y ...) | The smallest of the numbers.
(quotient n m) | The quotient of the integer division of n by m.
(remainder n m) | The remainder of the integer division of n by m, with the sign of n.
(modulo n m) | The remainder of the integer division of n by m, with the sign of m.
(gcd n ...) | The greatest common divisor.
(lcm n ...) | The least common multiple.
(exp z) | e to the power of z.
(log z base) | The natural logarithm of z, or its logarithm to the base, if one is given.
(sqrt z) | The square root of z.
(expt z w) | z to the power of w.
(square z) | z times z.
(sin z) | The sine of z.
(cos z) | The cosine of z.
(tan z) | The tangent of z.
(asin z) | The arc sine of z.
(acos z) | The arc cosine of z.
(atan y x) | The arc tangent of y, or of y / x, if x is given.
(floor x) | The largest integer that is not larger than x.
(ceiling x) | The smallest integer that is not smaller than x.
(truncate x) | The integer part of x.
(round x) | The integer that is closest to x.
(exact z) | The exact number that is closest to z.
(inexact z) | The inexact number that is closest to z.
(exact->inexact z) | z as an inexact number.
(inexact->exact z) | z as an exact number.
(numerator q) | The numerator of q.
(denominator q) | The denominator of q.
(make-rectangular x y) | The complex number x + yi.
(make-polar r angle) | The complex number with magnitude r and the angle.
(real-part z) | The real part of z.
(imag-part z) | The imaginary part of z.
(magnitude z) | The magnitude of z.
(angle z) | The angle of z.
PI | The ratio of the circumference of a circle to its diameter.
E | The base of the natural logarithm.
SQRT2 | The square root of 2.
SQRT1/2 | The square root of 1/2.
LN2 | The natural logarithm of 2.
LN10 | The natural logarithm of 10.
LOG2E | The logarithm of e to the base 2.
LOG10E | The logarithm of e to the base 10.
(boolean? v) | Whether v is a boolean.
(boolean=? a b) | Whether the booleans are equal.
(not v) | #t if v is #f, and #f otherwise.
(and expression ...) | Evaluates from left to right and stops at the first #f.
(or expression ...) | Evaluates from left to right and stops at the first value that is not #f.
(procedure? v) | Whether v is a procedure.
(compose f ...) | The composition of the procedures, which applies the last one first.
(string? v) | Whether v is a string.
(string s ...) | A string made of the arguments.
(make-string k character) | A string of k copies of the character.
(string-length s) | The length of s.
(string-ref s k) | The character of s at index k.
(char? x) | Whether x is a character.
(char=? c d ...) | Whether the characters are equal.
(char<? c d ...) | Whether the characters increase.
(char<=? c d ...) | Whether the characters do not decrease.
(char>? c d ...) | Whether the characters decrease.
(char>=? c d ...) | Whether the characters do not increase.
(char->integer c) | The code of c.
(integer->char n) | The character with the code n.
(char-upcase c) | c in upper case.
(char-downcase c) | c in lower case.
(char-alphabetic? c) | Whether c is a letter.
(char-numeric? c) | Whether c is a digit.
(char-whitespace? c) | Whether c is white space.
(substring s start end) | The part of s from start up to, and not including, end.
(string-append s ...) | The strings, one after the other.
(string-copy s) | A copy of s.
(string=? s t ...) | Whether the strings are equal.
(string<? s t ...) | Whether the strings increase.
(string<=? s t ...) | Whether the strings do not decrease.
(string>? s t ...) | Whether the strings decrease.
(string>=? s t ...) | Whether the strings do not increase.
(string-map f s) | The string of the results of f on each character of s.
(string-for-each f s) | Applies f to each character of s.
(number->string z) | z as a string.
(string->number s) | The number that s shows.
(display value) | Writes the value.
(newline) | Ends the line that display is writing.
(error message value ...) | Stops the program, showing the message and then the values.
(random n) | A number from 0 up to, and not including, n; exact if n is.
(runtime) | The time in microseconds.
true | The boolean #t.
false | The boolean #f.
(cons x y) | A pair of x and y.
(xcons x y) | A pair of y and x.
(car pair) | The first component of the pair.
(cdr pair) | The second component of the pair.
(pair? v) | Whether v is a pair.
(not-pair? v) | Whether v is not a pair.
(null? v) | Whether v is the empty list.
(null-list? list) | Whether the list is empty.
(list? v) | Whether v is a list.
(proper-list? v) | Whether v is a list that ends with the empty list.
(dotted-list? v) | Whether v is a chain of pairs that does not end with the empty list.
(list x ...) | A list of the arguments.
(list* x ... tail) | The arguments before the last, followed by the last as the tail.
(cons* x ... tail) | The arguments before the last, followed by the last as the tail.
(make-list n value) | A list of n copies of the value.
(list-tabulate n f) | The list of (f 0) to (f (- n 1)).
(list-copy list) | A copy of the list.
(length list) | The number of elements of the list.
(length+ list) | The number of elements of the list, or #f if it is circular.
(list-ref xs k) | The element of xs at index k.
(list-tail xs k) | xs without its first k elements.
(last list) | The last element of the list.
(last-pair list) | The last pair of the list.
(first list) | The first element of the list.
(second list) | The second element of the list.
(third list) | The third element of the list.
(fourth list) | The fourth element of the list.
(fifth list) | The fifth element of the list.
(sixth list) | The sixth element of the list.
(seventh list) | The seventh element of the list.
(eighth list) | The eighth element of the list.
(ninth list) | The ninth element of the list.
(tenth list) | The tenth element of the list.
(append list ...) | The lists, one after the other.
(concatenate lists) | The lists in a list of lists, one after the other.
(reverse list) | The list in reverse order.
(take list k) | The first k elements of the list.
(take-right list k) | The last k elements of the list.
(drop list k) | The list without its first k elements.
(drop-right list k) | The list without its last k elements.
(map f xs ...) | The list of the results of f on the elements.
(filter predicate xs) | The elements of xs that satisfy the predicate.
(any predicate xs) | Whether an element of xs satisfies the predicate.
(fold f initial xs ...) | The same as fold-left.
(fold-left f initial xs ...) | Calls (f accumulated x ...) from the left.
(fold-right f initial xs ...) | Calls (f x ... accumulated) from the right.
(reduce f initial list) | Combines the elements of the list with f; initial is the result for the empty list.
(reduce-left f initial list) | Combines the elements of the list with f from the left.
(reduce-right f initial list) | Combines the elements of the list with f from the right.
(list= elements-equal? xs ...) | Whether the lists have equal elements.
(apply f argument ... list) | Calls f with the arguments and the elements of the list.
(list->string list) | The string of the characters in the list.
(string->list s) | The list of the characters of s.
(for-each f xs ...) | Applies f to the elements, in order.
(memq x xs) | The part of xs that starts with x, or #f.
(memv x xs) | Like memq, comparing with eqv?.
(member x xs) | Like memq, comparing with equal?.
(assq key alist) | The first pair in alist whose car is key by eq?, or #f.
(assv key alist) | Like assq, comparing with eqv?.
(assoc key alist) | Like assq, comparing with equal?.
nil | The empty list.
(symbol? v) | Whether v is a symbol.
(symbol=? a b) | Whether the symbols are equal.
(string->symbol s) | The symbol with the name s.
(symbol->string symbol) | The name of the symbol.
(eq? a b) | Whether a and b are the same value.
(eqv? a b) | Whether a and b are the same value.
(equal? a b) | Whether a and b are equal; pairs are compared by their contents.
(set-car! pair value) | Changes the first component of the pair.
(set-cdr! pair value) | Changes the second component of the pair.
(list-set! xs k value) | Changes the element of xs at index k.
(circular-list x ...) | A circular list of the arguments.
(circular-list? v) | Whether v is a circular list.
(vector v ...) | A vector of the arguments.
(make-vector k value) | A vector of k copies of the value.
(vector? v) | Whether v is a vector.
(vector-empty? v) | Whether the vector has no elements.
(vector-length v) | The number of elements of the vector.
(vector-ref v k) | The element of the vector at index k.
(vector-set! v k value) | Changes the element of the vector at index k.
(vector-fill! v value) | Changes every element of the vector to the value.
(vector->list v) | The list of the elements of the vector.
(list->vector list) | The vector of the elements of the list.
(make-promise value) | A promise of the value.
(promise? v) | Whether v is a promise.
(promise-forced? promise) | Whether the promise has been evaluated.
(force promise) | The value of the promise, which is evaluated once.
the-empty-stream | The stream with no elements.
(stream-null? s) | Whether the stream is empty.
(stream-car s) | The first element of the stream.
(stream-cdr s) | The rest of the stream.
(stream-map f s ...) | The stream of the results of f on the elements.
(stream-filter predicate s) | The elements of the stream that satisfy the predicate.
(stream-for-each f s) | Applies f to the elements, in order.
(stream-ref s k) | The element of the stream at index k.
(stream-head s k) | The list of the first k elements of the stream.
(stream-tail s k) | The stream without its first k elements.
(stream-append s1 s2) | The elements of s1 and then those of s2.
(eval expression user-initial-environment) | Evaluates an expression that is given as data, in the global environment.
user-initial-environment | The global environment.
(read) | The next datum that the user types.
`;

export type Documentation = {
  usage: string;
  description: string;
  isProcedure: boolean;
};

const parse = (table: string): [string, Documentation][] =>
  table
    .trim()
    .split("\n")
    .map(line => {
      const [usage, description] = line.split(" | ");
      const isProcedure = usage.startsWith("(");
      const name = isProcedure ? usage.slice(1).split(/[\s)]/)[0] : usage;
      return [name, { usage, description, isProcedure }];
    });

const entries = parse(TABLE);

// caar to cddddr
const paths = (length: number): string[] =>
  length === 1
    ? ["a", "d"]
    : paths(length - 1).flatMap(path => [`a${path}`, `d${path}`]);
for (const path of [2, 3, 4].flatMap(paths)) {
  const steps = [...path].map(letter => `(c${letter}r `).join("");
  entries.push([
    `c${path}r`,
    {
      usage: `(c${path}r pair)`,
      description: `${steps}pair${")".repeat(path.length)}`,
      isProcedure: true,
    },
  ]);
}

export const documentation: ReadonlyMap<string, Documentation> = new Map(
  entries
);

// What the concurrent evaluator adds
const CONCURRENCY = `
(parallel-execute thunk ...) | Runs each thunk in a thread of its own, and returns when all have finished.
(without-interrupts thunk) | Calls thunk without letting another thread run.
(test-and-set! cell) | #t if the car of cell is true; else sets it to true and gives #f, in one step.
(yield-current-thread) | Ends the turn of this thread.
(schedule-seed) | The seed of the schedule of this run.
(set-schedule-seed! n) | Repeats the schedule of seed n.
`;

export const documentationOf = (
  concurrent: boolean
): ReadonlyMap<string, Documentation> =>
  concurrent
    ? new Map([...documentation, ...parse(CONCURRENCY)])
    : documentation;

const escapeHTML = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const toDocHTML = ({ usage, description }: Documentation): string =>
  `<h4>${escapeHTML(usage)}</h4><p>${escapeHTML(description)}</p>`;
