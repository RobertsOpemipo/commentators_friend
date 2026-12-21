import { describe, expect, it } from "vitest";
import { listFixtures, loadFixture } from "@/stats-store";
import { factsForEvent } from "@/trigger-engine";
import { checkNumbers, numbersIn } from "@/phraser/guard";

describe("numbersIn", () => {
  it.each([
    ["Messi scores his 26th World Cup goal.", [26]],
    ["Argentina 3–3 France", [3, 3]],
    ["The first points by either team in 3:46.", [1, 3, 46]],
    ["Kyrie gives Cleveland the lead with 53 seconds left.", [53]],
    ["twenty-three points and four rebounds", [4, 23]],
    ["his forty second goal", [42]],
    ["Hat-trick for Mbappé!", [3]],
    ["LeBron's triple-double", [3]],
    ["a 1,000th game", [1000]],
    ["xG of 0.78", [0.78]],
    ["90+5'", [5, 90]],
    ["one of the best, and no one saw it coming", []],
    ["Half-time: Golden State 49–42 Cleveland.", [42, 49]],
    ["Q4 under way", [4]],
    ["He scored twice", [2]],
  ])("%s", (text, expected) => {
    expect(numbersIn(text)).toEqual(expected);
  });
});

describe("checkNumbers: rewrites that must pass", () => {
  it.each([
    ["Messi scores his 26th World Cup goal.", "Goal number 26 at a World Cup for Messi."],
    ["Mbappé now has 4 goals in World Cup finals, more than anyone in history.", "Four goals in World Cup finals: nobody has more than Mbappé."],
    ["Kyrie gives Cleveland the lead with 53 seconds left.", "Kyrie puts Cleveland ahead with 53 seconds to go!"],
    ["Cleveland lead by 4 with 10 seconds left.", "Ten seconds left, Cleveland up four."],
    ["Argentina 3–3 France", "It's 3–3 between Argentina and France."],
  ])("%s → %s", (source, rewrite) => {
    expect(checkNumbers(source, rewrite)).toEqual({ ok: true });
  });
});

describe("checkNumbers: rewrites that must be rejected", () => {
  it.each([
    ["changed", "Messi scores his 26th World Cup goal.", "Messi scores his 27th World Cup goal."],
    ["changed in words", "Mbappé now has 4 goals in World Cup finals.", "Mbappé now has five goals in World Cup finals."],
    ["added", "Kyrie gives Cleveland the lead.", "Kyrie gives Cleveland a 3-point lead."],
    ["added in words", "Draymond has 30 points.", "Draymond has 30 points, his second-best game."],
    ["dropped", "Golden State need a three to tie, with 53 seconds left.", "Golden State need a three to tie, late on."],
    ["rounded", "xG of 0.78 for the penalty.", "xG of 0.8 for the penalty."],
    ["rounded up", "The fight lasted 8:04.", "The fight lasted about 8 minutes."],
    ["swapped score", "Argentina 3–2 France", "Argentina 3–3 France"],
    ["duplicated", "Draymond has 30 points.", "30 points, 30! for Draymond."],
    ["implied by a word", "Mbappé scores again.", "Hat-trick for Mbappé!"],
    ["spelled out and changed", "LeBron has 11 assists.", "LeBron has twelve assists."],
    ["year changed", "Cleveland has not won a title since 1964.", "Cleveland has not won a title since 1965."],
  ])("%s", (_kind, source, rewrite) => {
    const r = checkNumbers(source, rewrite);
    expect(r.ok).toBe(false);
  });
});

describe("every fact the rules produce passes against itself", () => {
  for (const { id } of listFixtures()) {
    it(id, () => {
      const store = loadFixture(id);
      for (let i = 0; i < store.fixture.events.length; i++) {
        for (const f of factsForEvent(store, i)) expect(checkNumbers(f.text, f.text)).toEqual({ ok: true });
      }
    });
  }
});
