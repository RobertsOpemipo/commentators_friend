/**
 * The numeric guard: an AI rewrite of a fact may change words, never numbers.
 *
 * Both texts are reduced to the multiset of numeric values they state, in digits
 * ("26", "3.5", "3:46" → 3 and 46) or words ("two", "twenty-three", "first", "26th").
 * The rewrite passes only if the two multisets are identical: nothing added, dropped,
 * changed or rounded. Writing a number out in words is fine ("4" ↔ "four").
 */

const UNITS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const ORDINALS: Record<string, number> = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9,
  tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15,
  sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20, thirtieth: 30,
  fortieth: 40, fiftieth: 50,
};
/** Words that state a number without looking like one. */
const OTHER: Record<string, number> = {
  once: 1, twice: 2, thrice: 3, single: 1, double: 2, treble: 3, triple: 3, dozen: 12,
  pair: 2, hundred: 100, thousand: 1000, brace: 2,
  "hat-trick": 3, "hat trick": 3, "triple-double": 3, "double-double": 2,
};
/** Uses of number words that are names, not quantities. */
const NOT_NUMBERS = [/\bone of\b/g, /\bno one\b/g, /\bsecond half\b/g, /\bsecond yellow\b/g];

const WORD = Object.keys({ ...UNITS, ...TENS, ...ORDINALS, ...OTHER })
  .sort((a, b) => b.length - a.length)
  .map((w) => w.replace("-", "[- ]"))
  .join("|");
// A tens word optionally followed by a unit or ordinal ("twenty-three", "forty second"), or any single number word.
const COMPOUND = new RegExp(
  `\\b(?:(${Object.keys(TENS).join("|")})[- ](${[...Object.keys(UNITS), ...Object.keys(ORDINALS)].join("|")})|(${WORD}))\\b`,
  "g",
);
// Digits: 1,000 / 3.5 / 26th. Clock times split on ":" into separate numbers.
const DIGITS = /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g;

/** Every numeric value a text states, sorted. */
export function numbersIn(text: string): number[] {
  let t = text.toLowerCase().replace(/[‐-―]/g, "-");
  for (const re of NOT_NUMBERS) t = t.replace(re, " ");
  const out: number[] = [];

  t = t.replace(DIGITS, (m) => {
    out.push(Number(m.replace(/,/g, "")));
    return " ";
  });
  t.replace(COMPOUND, (_m, tens: string | undefined, unit: string | undefined, single: string | undefined) => {
    if (tens && unit) out.push(TENS[tens] + (UNITS[unit] ?? ORDINALS[unit]));
    else if (single) {
      const w = single.replace(" ", "-");
      out.push(UNITS[w] ?? TENS[w] ?? ORDINALS[w] ?? OTHER[w] ?? OTHER[single]);
    }
    return " ";
  });
  return out.sort((a, b) => a - b);
}

export type GuardResult = { ok: true } | { ok: false; reason: string };

/** Does `candidate` state exactly the same numbers as `source`? */
export function checkNumbers(source: string, candidate: string): GuardResult {
  const want = numbersIn(source);
  const got = numbersIn(candidate);
  if (want.length === got.length && want.every((n, i) => n === got[i])) return { ok: true };
  return { ok: false, reason: `numbers differ: source [${want.join(", ")}], rewrite [${got.join(", ")}]` };
}
