/**
 * The names that a program declares, read tolerantly: the text in the editor usually does not
 * parse while it is being typed, so this only needs the parentheses, as far as they go.
 */

type Atom = { from: number; to: number; text: string; data?: boolean };
type List = { from: number; to: number; items: Node[]; data?: boolean };
type Node = Atom | List;

const TOKEN =
  /(\s+|;[^\n]*|#\|[\s\S]*?(?:\|#|$))|("(?:[^"\\]|\\[\s\S])*(?:\\?$|")|\|[^|]*(?:\||$))|([()[\]])|('|`|,@|,|#;|#(?=[([]))|([^\s()[\];"|'`,]+)/g;

const isList = (node: Node): node is List => "items" in node;

/**
 * The lists and names of the code. What `#;` comments out is left out; what is
 * quoted, or written as a vector, is marked as data, except where it is unquoted.
 */
function read(code: string): { root: List; names: Atom[] } {
  const root: List = { from: 0, to: code.length, items: [] };
  const names: Atom[] = [];
  const open: { list: List; commented: boolean }[] = [
    { list: root, commented: false },
  ];
  let comments = 0;
  let data: boolean | undefined;

  // The prefixes apply to the datum that follows them
  const take = (node: Node): boolean => {
    const parent = open[open.length - 1];
    const commented = parent.commented || comments > 0;
    if (comments > 0) comments--;
    node.data = data ?? parent.list.data;
    data = undefined;
    if (!commented) parent.list.items.push(node);
    return commented;
  };

  for (const match of code.matchAll(TOKEN)) {
    const [token, , string, paren, prefix, atom] = match;
    const from = match.index!;
    const to = from + token.length;
    if (paren === "(" || paren === "[") {
      const list: List = { from, to: code.length, items: [] };
      open.push({ list, commented: take(list) });
    } else if (paren) {
      if (open.length > 1) open.pop()!.list.to = to;
      comments = 0;
      data = undefined;
    } else if (prefix === "#;") {
      comments++;
    } else if (prefix) {
      data = prefix !== "," && prefix !== ",@";
    } else if (atom) {
      const node: Atom = { from, to, text: atom };
      if (!take(node)) names.push(node);
    } else if (string) {
      take({ from, to, text: string });
    }
  }
  return { root, names };
}

export type Declaration = { name: string; isProcedure: boolean };

const textOf = (node: Node | undefined): string | undefined =>
  node && !isList(node) ? node.text : undefined;

const variables = (nodes: Node[]): Declaration[] =>
  nodes.flatMap(node => {
    const name = textOf(node);
    return name && name !== "." ? [{ name, isProcedure: false }] : [];
  });

const isData = (node: Node): boolean =>
  !!node.data ||
  (isList(node) &&
    (textOf(node.items[0]) === "quote" ||
      textOf(node.items[0]) === "quasiquote"));

/** What `(define name ...)` or `(define (name parameter ...) ...)` declares where it stands. */
function definedBy(node: Node): Declaration[] {
  if (!isList(node) || isData(node)) return [];
  // `begin` has no scope of its own
  if (textOf(node.items[0]) === "begin") return node.items.flatMap(definedBy);
  if (textOf(node.items[0]) !== "define") return [];
  const target = node.items[1];
  if (!target) return [];
  if (!isList(target)) return variables([target]);
  const name = textOf(target.items[0]);
  return name ? [{ name, isProcedure: true }] : [];
}

const contains = (node: Node, offset: number): boolean =>
  node.from <= offset && offset < node.to;

/**
 * The bindings of a `let` that are visible at `offset`: all of them in the body;
 * in an initial value, those before it for `let*`, all for `letrec` and none for
 * `let`. A name that is being bound is one of them where it stands.
 */
function boundByLet({ items }: List, offset: number): Declaration[] {
  const head = textOf(items[0]);
  const named = textOf(items[1]);
  const bindings = named ? items[2] : items[1];
  if (!bindings || !isList(bindings)) return [];
  const pairs = bindings.items.filter(isList);
  const names = pairs.flatMap(pair => pair.items.slice(0, 1));
  if (!contains(bindings, offset)) {
    const self = named ? [{ name: named, isProcedure: true }] : [];
    return [...self, ...variables(names)];
  }
  if (head === "letrec") return variables(names);
  const current = pairs.findIndex(pair => contains(pair, offset));
  const earlier =
    head === "let*" && current >= 0 ? names.slice(0, current) : [];
  const own = names.filter(name => contains(name, offset));
  return variables([...earlier, ...own]);
}

/** What a list declares for the code inside it, as seen at `offset`. */
function declaredWithin(list: List, offset: number): Declaration[] {
  const head = textOf(list.items[0]);
  const second = list.items[1];
  if (head === "lambda" && second) {
    return variables(isList(second) ? second.items : [second]);
  }
  if (head === "define" && second && isList(second)) {
    return variables(second.items.slice(1));
  }
  if (head === "let" || head === "let*" || head === "letrec") {
    return boundByLet(list, offset);
  }
  return [];
}

/** The declarations that are visible at `offset`, those of the innermost scope first. */
export function declarationsAt(code: string, offset: number): Declaration[][] {
  const levels: Declaration[][] = [];
  let list: List | undefined = read(code).root;
  while (list) {
    if (!isData(list)) {
      levels.unshift([
        ...declaredWithin(list, offset),
        ...list.items.flatMap(definedBy),
      ]);
    }
    list = list.items.filter(isList).find(item => contains(item, offset));
  }
  return levels;
}

/** The name that `offset` is on: not text of a string or a comment, nor quoted. */
export function nameAt(
  code: string,
  offset: number
): { name: string; from: number; to: number } | undefined {
  const atom = read(code).names.find(n => contains(n, offset) && !n.data);
  return atom && { name: atom.text, from: atom.from, to: atom.to };
}
