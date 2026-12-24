import { describe, expect, it } from "vitest";
import { ShownCount } from "#src/electorate/shown-count.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { electorateStages } from "#src/vote-model/electorate-stages.ts";
import { overtaking } from "#tests/helpers/electorate.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

const electorate = { ...overtaking(), slug: "testville" };
const stages = electorateStages(electorate, PARTY_DICTIONARY);

describe("the electorate on screen", (): void => {
  it("moves through its own count as the buttons ask", (): void => {
    const count = new ShownCount();
    expect(count.open(electorate, stages).state).toEqual({ rounds: 2, step: 0 });
    expect(count.press("next").state.step).toBe(1);
    expect(count.press("next").state.step).toBe(2);
    expect(count.press("previous").state.step).toBe(1);
    expect(count.press("reset").state.step).toBe(0);
  });

  it("returns to the overview when an electorate is opened", (): void => {
    const count = new ShownCount();
    count.open(electorate, stages);
    count.press("next");
    const other = { ...electorate, slug: "elsewhere" };
    expect(count.open(other, stages)).toMatchObject({ electorate: other, state: { step: 0 } });
  });

  it("throws if a button is pressed with nothing on screen", (): void => {
    const error = thrownBy((): unknown => new ShownCount().press("next"), Error);
    expect(error.message).toBe("No electorate to step through");
  });
});
