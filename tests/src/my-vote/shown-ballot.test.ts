import { describe, expect, it } from "vitest";
import type { Candidate } from "#src/election/types.ts";
import { ShownBallot } from "#src/my-vote/shown-ballot.ts";
import { overtaking } from "#tests/helpers/electorate.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

const electorate = { ...overtaking(), slug: "testville" };
const names = electorate.candidates.map(({ name }: Candidate): string => name);
const [first = "", second = ""] = names;

describe("the ballot on screen", (): void => {
  it("is blank when an electorate is opened, its candidates in ballot paper order", (): void => {
    const ballot = new ShownBallot();
    expect(ballot.open(electorate).state).toEqual({ candidates: names, numbered: [] });
  });

  it("keeps each change until the next", (): void => {
    const ballot = new ShownBallot();
    ballot.open(electorate);
    ballot.place(first);
    expect(ballot.place(second).state.numbered).toEqual([first, second]);
    expect(ballot.undo().state.numbered).toEqual([first]);
    expect(ballot.reset().state.numbered).toEqual([]);
  });

  it("forgets the numbers when another electorate is opened", (): void => {
    const ballot = new ShownBallot();
    ballot.open(electorate);
    ballot.place(first);
    const other = { ...electorate, slug: "elsewhere" };
    expect(ballot.open(other)).toMatchObject({ electorate: other, state: { numbered: [] } });
  });

  it("holds no ballot once cleared", (): void => {
    const ballot = new ShownBallot();
    ballot.open(electorate);
    ballot.place(first);
    ballot.clear();
    expect(thrownBy((): unknown => ballot.current, Error).message).toBe("No ballot to fill in");
  });

  it("throws if nothing has been opened", (): void => {
    const error = thrownBy((): unknown => new ShownBallot().undo(), Error);
    expect(error.message).toBe("No ballot to fill in");
  });
});
