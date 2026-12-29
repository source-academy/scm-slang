import { runInContext } from "../runner/schemeRunner";

describe("error", () => {
  test.each([
    ['(error "bad" 1 2)', "bad 1 2"],
    [
      '(error "Unknown expression type" (quote foo))',
      "Unknown expression type foo",
    ],
    ['(error "no key" "a" (list 1 2))', 'no key "a" (1 2)'],
    ["(error (quote oops))", "oops"],
  ])("%s", async (code, message) => {
    await expect(runInContext(code, undefined, {})).rejects.toThrow(
      new Error(message)
    );
  });
});
