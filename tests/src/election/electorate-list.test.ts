import { describe, expect, it } from "vitest";
import { buildElectorateList, slugFromPath } from "#src/election/electorate-list.ts";
import type { Electorate } from "#src/election/types.ts";
import { ElectorateValidationError } from "#src/election/validation-error.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { overtaking } from "#tests/helpers/electorate.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

describe("buildElectorateList", (): void => {
  it("sorts by electorate name and takes each slug from its file name", (): void => {
    const list = buildElectorateList(
      {
        "/data/zed.json": { ...overtaking(), electorate: "Zed" },
        "/data/ash.json": { ...overtaking(), electorate: "Ash" },
      },
      PARTY_DICTIONARY,
    );
    expect(list.map(({ slug, electorate }: Electorate): string[] => [slug, electorate])).toEqual([["ash", "Ash"], ["zed", "Zed"]]);
  });

  it("fails as a whole on one bad file, naming it", (): void => {
    const files = { "good.json": overtaking(), "data/broken.json": {} };
    const error = thrownBy((): unknown => buildElectorateList(files, PARTY_DICTIONARY), ElectorateValidationError);
    expect(error.electorate).toBe("broken");
    expect(error.rule).toBe("schema");
  });

  it("removes only the directory and the .json extension", (): void => {
    expect(slugFromPath("/src/data/bendigo-east.json")).toBe("bendigo-east");
    expect(slugFromPath("notes.json.bak")).toBe("notes.json.bak");
  });
});
