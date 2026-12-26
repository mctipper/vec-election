import { describe, expect, it } from "vitest";
import type { ElectorateResult } from "#src/election/types.ts";
import { votePathRows, voteSummary, type PathRow } from "#src/my-vote/vote-path-text.ts";
import type { VotePath } from "#src/vote-model/vote-path.ts";
import { ADAMS, BROWN, CHAN, DIAZ, makeElectorate } from "#tests/helpers/electorate.ts";
import { longestPath, pathOf, realPath } from "#tests/helpers/vote-path.ts";

/** The spec's agreed sketch, which exercises every kind of row. */
const sketch = (): VotePath =>
  realPath("albert-park", "BOLGER", "KING", "LINDRUM", "TAYLOR", "SEMMENS", "DRAGWIDGE", "COOK");

/**
 * Tiny counts, so that the singular and the zero turn up.
 *
 * Primary: Adams (LIB) 10, Brown (ALP) 8, Chan (GRN) 1, Diaz (FF) 1.
 * After round 1, Diaz's vote going to Chan: Adams 10, Brown 8, Chan 2.
 * After round 2: Adams 11, Brown 9.
 */
const tiny = (): ElectorateResult =>
  makeElectorate(
    [
      { name: ADAMS, party: "Liberal", primary: 10 },
      { name: BROWN, party: "Australian Labor Party", primary: 8 },
      { name: CHAN, party: "The Greens", primary: 1 },
      { name: DIAZ, party: "Family First", primary: 1 },
    ],
    [
      [DIAZ, { [CHAN]: 1 }],
      [CHAN, { [ADAMS]: 1, [BROWN]: 1 }],
    ],
  );

/** Every piece of text in the rows of one kind. */
const textOf = (path: VotePath, kind: PathRow["kind"]): string[] =>
  votePathRows(path).flatMap((row: PathRow): string[] => {
    if (row.kind !== kind) return [];
    if (row.kind === "candidate") return [row.move];
    return row.kind === "survived" ? [row.text, row.gain] : [row.text];
  });

describe("the summary", (): void => {
  it("says who the vote counted for, what became of number 1 and what was never needed", (): void => {
    expect(voteSummary(sketch())).toEqual({
      headline: "Your vote counted for Semmens (GRN), your number 5.",
      firstChoice: "Bolger (VS), your number 1, was eliminated in round 2.",
      neverNeeded: "Your numbers 6 and 7 were never needed.",
    });
  });

  it.each([
    ["COOK", "Cook (LIB), your number 1, won."],
    ["SEMMENS", "Semmens (GRN), your number 1, finished second."],
  ])("says how number 1 finished when %s never went out", (leader: string, firstChoice: string): void => {
    const summary = voteSummary(realPath("albert-park", leader));
    expect(summary.firstChoice).toBe(firstChoice);
    expect(summary.neverNeeded).toBe("Your numbers 2 to 7 were never needed.");
  });

  it("names a range of numbers never needed", (): void => {
    expect(voteSummary(realPath("footscray", "CALDER", "IBRAHIM", "PEREYRA")).neverNeeded)
      .toBe("Your numbers 4 to 15 were never needed.");
  });

  it("names a single number never needed", (): void => {
    expect(voteSummary(longestPath()).neverNeeded).toBe("Your number 15 was never needed.");
  });

  // A real count always leaves at least the other finalist unused; the spec asks for this form anyway.
  it("leaves the line out when every number was reached", (): void => {
    expect(voteSummary({ ...sketch(), neverNeeded: [] }).neverNeeded).toBeNull();
  });
});

describe("the rows of the agreed sketch", (): void => {
  const path = sketch();
  const [bolger, lindrum, taylor, semmens] = path.stops;
  const [cook] = path.finalTwo;

  it("words every row in order", (): void => {
    expect(votePathRows(path)).toEqual([
      {
        kind: "candidate", number: 1, numberLabel: "Number 1", name: "Bolger (VS)", colour: bolger?.colour,
        move: "Your number 1", noActualVote: false, last: false,
      },
      {
        kind: "survived", colour: bolger?.colour,
        text: "Survived round 1 with 1 796 votes", gain: "gained 31 preference votes",
      },
      { kind: "eliminated", text: "Eliminated in round 2 with 1 827 votes" },
      {
        kind: "skipped", number: 2, numberLabel: "Number 2",
        text: "King (IND): skipped, already eliminated in round 1",
      },
      {
        kind: "candidate", number: 3, numberLabel: "Number 3", name: "Lindrum (ON)", colour: lindrum?.colour,
        move: "37 preferences of 1 827 votes came here", noActualVote: false, last: false,
      },
      {
        kind: "survived", colour: lindrum?.colour,
        text: "Survived round 3 with 4 423 votes", gain: "gained 172 preference votes",
      },
      { kind: "eliminated", text: "Eliminated in round 4 with 4 595 votes" },
      {
        kind: "candidate", number: 4, numberLabel: "Number 4", name: "Taylor (ALP)", colour: taylor?.colour,
        move: "252 preferences of 4 595 votes came here", noActualVote: false, last: false,
      },
      { kind: "eliminated", text: "Eliminated in round 5 with 8 484 votes" },
      {
        kind: "candidate", number: 5, numberLabel: "Number 5", name: "Semmens (GRN)", colour: semmens?.colour,
        move: "7 036 preferences of 8 484 votes came here", noActualVote: false, last: true,
      },
      {
        kind: "final", colour: semmens?.colour, text: "Finished second in the final two",
        bars: [
          { label: "Cook (LIB)", colour: cook.colour, votes: "22 191", share: 1, held: false },
          {
            label: "Semmens (GRN), with your vote", colour: semmens?.colour, votes: "20 418",
            share: 20418 / 22191, held: true,
          },
        ],
      },
    ]);
  });

  it("says so when the holder won", (): void => {
    const path = realPath("albert-park", "COOK");
    expect(textOf(path, "final")).toEqual(["Won in the final two"]);
    expect(votePathRows(path).at(-1)).toMatchObject({
      bars: [{ label: "Cook (LIB), with your vote", held: true }, { label: "Semmens (GRN)", held: false }],
    });
  });
});

describe("wording for 0, 1 and many", (): void => {
  it("words a gain of none and of one, and a single vote held", (): void => {
    expect(textOf(pathOf(tiny(), [ADAMS, BROWN, CHAN, DIAZ]), "survived")).toEqual([
      "Survived round 1 with 10 votes", "gained no preference votes",
      "Survived round 2 with 10 votes", "gained 1 preference vote",
    ]);
    expect(textOf(pathOf(tiny(), [CHAN, ADAMS, BROWN, DIAZ]), "survived")).toEqual([
      "Survived round 1 with 1 vote", "gained 1 preference vote",
    ]);
  });

  it("words an elimination on a single vote", (): void => {
    expect(textOf(pathOf(tiny(), [DIAZ, CHAN, ADAMS, BROWN]), "eliminated")).toEqual([
      "Eliminated in round 1 with 1 vote", "Eliminated in round 2 with 2 votes",
    ]);
  });

  it("words one preference of one vote, and one of several", (): void => {
    expect(textOf(pathOf(tiny(), [DIAZ, CHAN, ADAMS, BROWN]), "candidate")).toEqual([
      "Your number 1", "1 preference of 1 vote came here", "1 preference of 2 votes came here",
    ]);
  });

  it("says when the only vote did not make the move", (): void => {
    expect(textOf(pathOf(tiny(), [DIAZ, ADAMS, BROWN, CHAN]), "candidate")[1]).toBe(
      "None of that 1 vote came here. No actual vote made this move, but yours would have.",
    );
  });

  it("says when none of many votes made the move, and flags it", (): void => {
    const path = realPath("footscray", "CALDER", "IBRAHIM", "PEREYRA");
    expect(textOf(path, "candidate")).toEqual([
      "Your number 1",
      "None of those 86 votes came here. No actual vote made this move, but yours would have.",
      "7 preferences of 87 votes came here",
    ]);
    expect(votePathRows(path).filter((row: PathRow): boolean => row.kind === "candidate" && row.noActualVote))
      .toHaveLength(1);
  });
});
