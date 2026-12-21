import { describe, expect, it } from "vitest";
import { aliasesFor, matchTranscript, mentions, normalise } from "@/mic-listener/match";
import { loadFixture } from "@/stats-store";

const wc = loadFixture("2022-wc-final");
const g7 = loadFixture("2016-finals-g7");
const ufc = loadFixture("ufc-205-main-event");

const card = (id: string, text: string, tags: string[]) => ({ id, text, tags });

describe("normalise", () => {
  it("drops accents, case, possessives and punctuation", () => {
    expect(normalise("Mbappé's back!")).toBe("mbappe back");
    expect(normalise("Di María — what a goal")).toBe("di maria what a goal");
  });
});

describe("mentions", () => {
  it("finds players by full, short, first or last name, with or without accents", () => {
    expect(mentions(wc, "and Mbappe again")).toEqual(["kylian-mbappe"]);
    expect(mentions(wc, "Kylian with the shot")).toEqual(["kylian-mbappe"]);
    expect(mentions(wc, "Di Maria is clear")).toEqual(["angel-di-maria"]);
    expect(mentions(wc, "LIONEL MESSI!")).toEqual(["lionel-messi"]);
  });

  it("ignores a surname two players share, but takes the first name", () => {
    expect(mentions(wc, "Martinez gathers")).toEqual([]);
    expect(mentions(wc, "Lautaro Martinez shoots")).toEqual(["lautaro-martinez"]);
    expect(mentions(g7, "Thompson with the rebound")).toEqual([]);
    expect(mentions(g7, "Klay Thompson for three")).toEqual(["klay-thompson"]);
  });

  it("doesn't hear a name in an everyday word", () => {
    expect(mentions(g7, "you have to love this game, green light to shoot")).toEqual([]);
    expect(mentions(g7, "Kevin Love grabs it")).toEqual(["kevin-love"]);
  });

  it("knows the sides, and every alias points at one person", () => {
    expect(mentions(g7, "Cleveland lead by one")).toEqual(["away"]);
    const phrases = aliasesFor(wc).filter((a) => a.id !== "home" && a.id !== "away");
    const clash = phrases.filter((a) => phrases.some((b) => b.phrase === a.phrase && b.id !== a.id));
    expect(clash).toEqual([]);
  });

  it("finds nothing in chatter", () => {
    expect(mentions(ufc, "what an atmosphere here tonight")).toEqual([]);
  });
});

describe("matchTranscript", () => {
  const hatTrick = card("ms:hat-trick-kylian-mbappe", "Hat-trick watch: Mbappé has 2 goals.", ["kylian-mbappe", "away"]);
  const messiGoals = card("e029:wc-goals", "Messi's 13th World Cup goal.", ["lionel-messi", "home"]);
  const shootout = card("ms:shootout-win-e047", "Argentina are 1 kick from winning.", ["home"]);
  const cards = [hatTrick, messiGoals, shootout];

  it("marks a card said when the name and every number are there, in words or digits", () => {
    expect(matchTranscript(wc, "Mbappé has two now, a hat-trick on", cards).factIds).toEqual([hatTrick.id]);
    expect(matchTranscript(wc, "that's the thirteenth World Cup goal for Messi", cards).factIds).toEqual([messiGoals.id]);
    expect(matchTranscript(wc, "Argentina one kick away from glory", cards).factIds).toEqual([shootout.id]);
  });

  it("only cools the topic when the numbers aren't said", () => {
    const heard = matchTranscript(wc, "Messi again, what a player", cards);
    expect(heard.factIds).toEqual([]);
    expect(heard.tags).toEqual(["lionel-messi"]);
  });

  it("doesn't match a card about someone else", () => {
    expect(matchTranscript(wc, "Messi has 2 goals", [hatTrick]).factIds).toEqual([]);
  });

  it("matches a card with no numbers by its words", () => {
    const sub = card("e040:sub", "Montiel comes on for Molina.", ["gonzalo-montiel", "nahuel-molina", "home"]);
    expect(matchTranscript(wc, "Montiel on for Molina", [sub]).factIds).toEqual([]);
    const pen = card("e041:pen", "Penalty to France, handball by Montiel.", ["gonzalo-montiel", "away"]);
    expect(matchTranscript(wc, "it's a penalty, Montiel's handball", [pen]).factIds).toEqual([pen.id]);
  });

  it("returns nothing for silence or chatter", () => {
    expect(matchTranscript(wc, "", cards)).toEqual({ tags: [], factIds: [] });
    expect(matchTranscript(wc, "two minutes of added time", cards)).toEqual({ tags: [], factIds: [] });
  });
});
