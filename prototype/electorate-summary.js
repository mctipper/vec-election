/* PROTOTYPE: the plain-English result line under the electorate sankey. */
(function () {
  "use strict";

  const M = window.SankeyModel;
  const { fmt, pct1 } = window.VECHelpers;

  const named = (c) => `${c.surname} (${c.abbreviation})`;
  const gained = (c) => c.total - c.primary;

  /**
   * Says who won and what preferences had to do with it.
   * The final two are compared with each other; a third candidate is only mentioned if they
   * led the primary vote and were still eliminated, as preferences then decided who was left.
   */
  function electorateSummary(electorate) {
    const stages = M.electorateStages(electorate);
    const [winner, runnerUp] = stages.at(-1).candidates;
    const leader = stages[0].candidates.reduce((best, c) => (c.primary > best.primary ? c : best));
    const preferences = `${fmt(Math.max(gained(winner), gained(runnerUp)))} to ` +
      fmt(Math.min(gained(winner), gained(runnerUp)));
    const sentences = [
      `${named(winner)} won with ${pct1(winner.total, electorate.grandTotal)} after preferences.`,
    ];

    if (leader.name !== winner.name && leader.name !== runnerUp.name) {
      sentences.push(`${named(leader)} had the most primary votes but was eliminated before the final two.`);
    }
    if (winner.primary < runnerUp.primary) {
      sentences.push(`${named(runnerUp)} was ahead of ${winner.surname} on primary votes, ` +
        `but ${winner.surname} gained more preferences, ${preferences}, and overtook.`);
    } else if (gained(winner) >= gained(runnerUp)) {
      sentences.push(`${winner.surname} was ahead of ${named(runnerUp)} on primary votes ` +
        `and also gained more preferences, ${preferences}.`);
    } else {
      sentences.push(`${named(runnerUp)} gained more preferences, ${preferences}, but not enough to catch up.`);
    }
    return sentences.join(" ");
  }

  window.electorateSummary = electorateSummary;
})();
