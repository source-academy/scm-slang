import { toResult } from "../../utils/scheme-format";

test("is a String object, not a string", () => {
  expect(toResult(42)).toBeInstanceOf(String);
});

test.each([
  [42, "42"],
  ["a", '"a"'],
  [false, "#f"],
])("writes %p as %s", (value, text) => {
  expect(String(toResult(value))).toBe(text);
});

test("is nothing for no value", () => {
  expect(toResult(undefined)).toBeUndefined();
});
