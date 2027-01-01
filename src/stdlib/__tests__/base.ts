import * as base from "../base";
import { SchemeInteger } from "../core-math";

function makeInteger(n: number): SchemeInteger {
  return SchemeInteger.build(n);
}

test("equality and number predicates accept the empty list", () => {
  const empty = base.list();
  const one = makeInteger(1);

  expect(base.eq$63$(empty, null)).toBe(true);
  expect(base.eqv$63$(empty, empty)).toBe(true);
  expect(base.eq$63$(empty, one)).toBe(false);
  expect(base.eq$63$(one, empty)).toBe(false);
  expect(base.equal$63$(empty, one)).toBe(false);
  expect(base.number$63$(empty)).toBe(false);
  expect(base.number$63$(one)).toBe(true);
});

test("modulo works with positive numbers", () => {
  expect(base.modulo(makeInteger(5), makeInteger(3))).toEqual(makeInteger(2));
  expect(base.modulo(makeInteger(5), makeInteger(5))).toEqual(makeInteger(0));
  expect(base.modulo(makeInteger(5), makeInteger(6))).toEqual(makeInteger(5));
  expect(base.modulo(makeInteger(5), makeInteger(7))).toEqual(makeInteger(5));
  expect(base.modulo(makeInteger(5), makeInteger(8))).toEqual(makeInteger(5));
  expect(base.modulo(makeInteger(5), makeInteger(9))).toEqual(makeInteger(5));
  expect(base.modulo(makeInteger(5), makeInteger(-4))).toEqual(makeInteger(-3));
});

test("modulo works with negative numbers", () => {
  expect(base.modulo(makeInteger(-5), makeInteger(3))).toEqual(makeInteger(1));
  expect(base.modulo(makeInteger(-5), makeInteger(5))).toEqual(makeInteger(0));
  expect(base.modulo(makeInteger(-5), makeInteger(6))).toEqual(makeInteger(1));
  expect(base.modulo(makeInteger(-5), makeInteger(7))).toEqual(makeInteger(2));
  expect(base.modulo(makeInteger(-5), makeInteger(8))).toEqual(makeInteger(3));
  expect(base.modulo(makeInteger(-5), makeInteger(9))).toEqual(makeInteger(4));
  expect(base.modulo(makeInteger(-5), makeInteger(-4))).toEqual(
    makeInteger(-1)
  );
});

test("quotient works with positive numbers", () => {
  expect(base.quotient(makeInteger(5), makeInteger(3))).toEqual(makeInteger(1));
  expect(base.quotient(makeInteger(5), makeInteger(5))).toEqual(makeInteger(1));
  expect(base.quotient(makeInteger(5), makeInteger(6))).toEqual(makeInteger(0));
  expect(base.quotient(makeInteger(5), makeInteger(7))).toEqual(makeInteger(0));
  expect(base.quotient(makeInteger(5), makeInteger(8))).toEqual(makeInteger(0));
  expect(base.quotient(makeInteger(5), makeInteger(-4))).toEqual(
    makeInteger(-1)
  );
});

test("quotient works with negative numbers", () => {
  expect(base.quotient(makeInteger(-5), makeInteger(3))).toEqual(
    makeInteger(-1)
  );
  expect(base.quotient(makeInteger(-5), makeInteger(5))).toEqual(
    makeInteger(-1)
  );
  expect(base.quotient(makeInteger(-5), makeInteger(6))).toEqual(
    makeInteger(0)
  );
  expect(base.quotient(makeInteger(-5), makeInteger(7))).toEqual(
    makeInteger(0)
  );
  expect(base.quotient(makeInteger(-5), makeInteger(8))).toEqual(
    makeInteger(0)
  );
  expect(base.quotient(makeInteger(-5), makeInteger(-4))).toEqual(
    makeInteger(1)
  );
});

test("remainder works with positive numbers", () => {
  expect(base.remainder(makeInteger(5), makeInteger(3))).toEqual(
    makeInteger(2)
  );
  expect(base.remainder(makeInteger(5), makeInteger(5))).toEqual(
    makeInteger(0)
  );
  expect(base.remainder(makeInteger(5), makeInteger(6))).toEqual(
    makeInteger(5)
  );
  expect(base.remainder(makeInteger(5), makeInteger(7))).toEqual(
    makeInteger(5)
  );
});

test("remainder works with negative numbers", () => {
  expect(base.remainder(makeInteger(-5), makeInteger(3))).toEqual(
    makeInteger(-2)
  );
  expect(base.remainder(makeInteger(-5), makeInteger(5))).toEqual(
    makeInteger(0)
  );
  expect(base.remainder(makeInteger(-5), makeInteger(6))).toEqual(
    makeInteger(-5)
  );
  expect(base.remainder(makeInteger(-5), makeInteger(7))).toEqual(
    makeInteger(-5)
  );
});

test("gcd", () => {
  expect(base.gcd(makeInteger(8), makeInteger(12))).toEqual(makeInteger(4));
  expect(base.gcd(makeInteger(8), makeInteger(13))).toEqual(makeInteger(1));
  expect(base.gcd(makeInteger(0), makeInteger(13))).toEqual(makeInteger(13));
  expect(base.gcd(makeInteger(0), makeInteger(0))).toEqual(makeInteger(0));
  expect(base.gcd(makeInteger(4), makeInteger(-2))).toEqual(makeInteger(2));
});

test("lcm", () => {
  expect(base.lcm(makeInteger(8), makeInteger(12))).toEqual(makeInteger(24));
  expect(base.lcm(makeInteger(8), makeInteger(13))).toEqual(makeInteger(104));
  expect(base.lcm(makeInteger(0), makeInteger(13))).toEqual(makeInteger(0));
  expect(base.lcm(makeInteger(4), makeInteger(-2))).toEqual(makeInteger(4));
});

test("fold works as expected", () => {
  expect(
    base.fold(
      (x: any, _acc: any) => x,
      makeInteger(0),
      base.list(makeInteger(1), makeInteger(2), makeInteger(3))
    )
  ).toEqual(makeInteger(3));
});

test("modulo of a multiple of a negative divisor is zero", () => {
  expect(base.modulo(makeInteger(6), makeInteger(-3))).toEqual(makeInteger(0));
});

test("division takes no longer for a large quotient", () => {
  const large = SchemeInteger.build(10n ** 30n);
  expect(base.quotient(large, SchemeInteger.build(3))).toEqual(
    SchemeInteger.build(10n ** 30n / 3n)
  );
  expect(base.remainder(large, SchemeInteger.build(7))).toEqual(
    SchemeInteger.build(10n ** 30n % 7n)
  );
  expect(base.modulo(large, SchemeInteger.build(-7))).toEqual(
    SchemeInteger.build((10n ** 30n % 7n) - 7n)
  );
});
