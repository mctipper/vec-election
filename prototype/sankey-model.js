/* PROTOTYPE: pure vote bookkeeping for the sankeys. No rendering in here. */
(function () {
  "use strict";

  const DICT = window.VEC_PARTIES;
  const PARTY_BY_LABEL = new Map(DICT.parties.map((p) => [p.vecLabel, p]));
  const GROUPS = Object.keys(DICT.groups);

  /** Resolves a VEC label to its dictionary entry; throws so an unmapped party cannot slip into OTH. */
  function partyOf(vecLabel) {
    const party = PARTY_BY_LABEL.get(vecLabel);
    if (!party) throw new Error(`Party not in dictionary: ${vecLabel}`);
    return party;
  }

  /**
   * Key a party is tallied under state-wide: its group, or its own abbreviation
   * when OTH is expanded. Minor parties keep the OTH colour either way.
   */
  const unitKey = (vecLabel, expandOther) => {
    const party = partyOf(vecLabel);
    return expandOther && party.group === "OTH" ? party.abbreviation : party.group;
  };

  /** Name and colour for any state-wide key, whether group or minor party. */
  function unitInfo(key) {
    if (DICT.groups[key]) return DICT.groups[key];
    const party = DICT.parties.find((p) => p.abbreviation === key);
    if (!party) throw new Error(`Unknown party key: ${key}`);
    return { name: party.name, colour: groupColour(party.group) };
  }

  /** Display colour of a party group. */
  const groupColour = (group) => DICT.groups[group].colour;

  /** Turns "COOK, Andrew" into "Cook", keeping hyphens and apostrophes capitalised. */
  function surname(name) {
    return name
      .split(",")[0]
      .toLowerCase()
      .replace(/(^|[\s'’-])\p{L}/gu, (match) => match.toUpperCase());
  }

  /**
   * Builds one stage per count: stage 0 is the primary vote, stage N is after round N.
   * Invariant: total = primary + earlier + received, and every stage sums to the
   * electorate's total votes, which is what lets column heights stay constant.
   */
  function electorateStages(electorate) {
    let standing = electorate.candidates.map((candidate, index) => {
      const party = partyOf(candidate.party);
      return {
        name: candidate.name,
        surname: surname(candidate.name),
        abbreviation: party.abbreviation,
        partyName: party.name,
        colour: groupColour(party.group),
        primary: electorate.firstPreferences[index],
        earlier: 0,
        received: 0,
        total: electorate.firstPreferences[index],
      };
    });

    const stages = [];
    for (let i = 0; i <= electorate.rounds.length; i++) {
      const round = electorate.rounds[i] ?? null;
      // The excluded candidate sits last so its transfers always land on the
      // bottom edge of each receiving bar, lining up with the "received" segment.
      const ordered = standing
        .map((c) => ({ ...c, excluded: c.name === round?.excluded }))
        .sort((a, b) => a.excluded - b.excluded || b.total - a.total);
      stages.push({ candidates: ordered, round });
      if (!round) break;

      const votesTo = new Map(round.flows.map((flow) => [flow.to, flow.votes]));
      standing = standing
        .filter((c) => c.name !== round.excluded)
        .map((c) => {
          const received = votesTo.get(c.name) ?? 0;
          return { ...c, earlier: c.earlier + c.received, received, total: c.total + received };
        });
    }
    return stages;
  }

  /** Empty state-wide ledger for one party group. */
  const emptyLedger = () => ({
    primary: 0,
    receivedFrom: {},
    passedTo: {},
    passed: 0,
    passedOwn: 0,
    kept: 0,
    exclusions: 0,
    available: {},
    eligible: {},
  });

  /**
   * Sums every transfer in the state by party group, or by minor party when OTH is expanded.
   * Invariant per group: primary + received = passed + kept.
   * eligible[to] counts only votes passed on while that recipient was still in the count.
   * passedOwn is exact (the excluded candidate's primary votes); where those
   * particular votes went is not knowable, because the VEC reports each
   * exclusion as a single parcel.
   */
  function stateLedgers(electorates, expandOther = false) {
    const keys = expandOther
      ? [...GROUPS.filter((g) => g !== "OTH"), ...DICT.parties.filter((p) => p.group === "OTH").map((p) => p.abbreviation)]
      : GROUPS;
    const ledgers = Object.fromEntries(keys.map((key) => [key, emptyLedger()]));
    const add = (record, key, votes) => { record[key] = (record[key] ?? 0) + votes; };

    for (const electorate of electorates) {
      const groupByName = new Map(
        electorate.candidates.map((c) => [c.name, unitKey(c.party, expandOther)])
      );
      electorate.candidates.forEach((c, i) => {
        const ledger = ledgers[groupByName.get(c.name)];
        ledger.primary += electorate.firstPreferences[i];
        ledger.kept += electorate.finalTotals[i];
      });
      for (const round of electorate.rounds) {
        const from = groupByName.get(round.excluded);
        const index = electorate.candidates.findIndex((c) => c.name === round.excluded);
        ledgers[from].passed += round.ballotPapers;
        ledgers[from].passedOwn += electorate.firstPreferences[index];
        ledgers[from].exclusions += 1;
        for (const flow of round.flows) {
          const to = groupByName.get(flow.to);
          add(ledgers[from].passedTo, to, flow.votes);
          add(ledgers[to].receivedFrom, from, flow.votes);
        }
        for (const to of new Set(round.flows.map((flow) => groupByName.get(flow.to)))) {
          add(ledgers[from].available, to, 1);
          add(ledgers[from].eligible, to, round.ballotPapers);
        }
      }
    }
    return ledgers;
  }

  window.SankeyModel = Object.freeze({ GROUPS, DICT, groupColour, unitInfo, electorateStages, stateLedgers });
})();
