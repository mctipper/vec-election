/* PROTOTYPE — throwaway shared data helpers (do not commit to main) */
(function () {
  "use strict";

  /** Party colour palette (Liberal lightened per review feedback). */
  const PARTY_COLORS = Object.freeze({
    "ALP": "#D22730",
    "Liberal": "#1E64B7",
    "Greens": "#00A85A",
    "Nationals": "#006A44",
    "One Nation": "#FF8800",
    "Victorian Socialists": "#000000",
    "Independents": "#3F8F8F",
    "Other Candidates": "#A3A6AA",
  });

  const PARTY_FULL_NAMES = Object.freeze({
    "ALP": "Australian Labor Party",
    "Liberal": "Liberal",
    "Greens": "The Greens",
    "Nationals": "The Nationals",
    "One Nation": "One Nation",
    "Victorian Socialists": "Victorian Socialists",
    "Independents": "Independents",
    "Other Candidates": "Other Candidates",
  });

  /** Abbreviations: IND, AJ, GRN, ON, LIB, ALP, NAT, OTH. */
  const PARTY_ABBREV = Object.freeze({
    "ALP": "ALP",
    "Victorian Socialists": "VS",
    "Greens": "GRN",
    "Independents": "IND",
    "Liberal": "LIB",
    "Nationals": "NAT",
    "One Nation": "ON",
    "Other Candidates": "OTH",
  });

  /** Canonical party keys — Other Candidates kept LAST to allow expand/collapse. */
  const TABLE_PARTIES = Object.freeze([
    "ALP",
    "Greens",
    "Independents",
    "Liberal",
    "Nationals",
    "One Nation",
    "Victorian Socialists",
    "Other Candidates",
  ]);

  function tintHex(hex, whiteRatio) {
    const clean = hex.replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const tr = Math.round(r + (255 - r) * whiteRatio);
    const tg = Math.round(g + (255 - g) * whiteRatio);
    const tb = Math.round(b + (255 - b) * whiteRatio);
    return (
      "#" +
      tr.toString(16).padStart(2, "0") +
      tg.toString(16).padStart(2, "0") +
      tb.toString(16).padStart(2, "0")
    );
  }

  /** Preference (lighter/softer) shade of each party colour — kept vivid enough to read clearly everywhere. */
  const PARTY_PREF_COLORS = Object.freeze(
    Object.fromEntries(
      TABLE_PARTIES.map((k) => [
        k,
        tintHex(PARTY_COLORS[k], k === "Other Candidates" ? 0.42 : 0.36),
      ])
    )
  );

  function decodeEntities(str) {
    if (!str) return "";
    return str
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">");
  }

  function normalizeParty(rawParty) {
    const p = decodeEntities(rawParty || "").trim();
    if (!p || p.toLowerCase() === "independent") return "Independents";
    if (p === "Australian Labor Party") return "ALP";
    if (p === "Liberal") return "Liberal";
    if (p === "The Greens") return "Greens";
    if (p === "The Nationals") return "Nationals";
    if (p === "One Nation Victoria" || p === "One Nation") return "One Nation";
    if (p === "Victorian Socialists") return "Victorian Socialists";
    return "Other Candidates";
  }

  function makeSubPartyAbbrev(rawName) {
    const decoded = decodeEntities(rawName);
    if (decoded.startsWith("Libertarian")) return "LBT";
    const clean = decoded
      .replace(/\(.*?\)/g, "")
      .replace(/[^A-Za-z0-9\s']/g, " ")
      .trim();
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
    return words.map((w) => w[0].toUpperCase()).join("").slice(0, 4);
  }

  function partyColor(keyOrRaw) {
    const key = PARTY_COLORS[keyOrRaw] ? keyOrRaw : normalizeParty(keyOrRaw);
    return PARTY_COLORS[key] || "#000000";
  }

  function partyPrefColor(keyOrRaw) {
    const key = PARTY_PREF_COLORS[keyOrRaw] ? keyOrRaw : normalizeParty(keyOrRaw);
    return PARTY_PREF_COLORS[key] || "#6b6b6b";
  }

  function partyAbbrev(keyOrRaw) {
    const key = PARTY_ABBREV[keyOrRaw] ? keyOrRaw : normalizeParty(keyOrRaw);
    return PARTY_ABBREV[key] || "OTH";
  }

  function fmt(n) {
    return Number(n).toLocaleString("en-AU").replace(/,/g, " ");
  }

  function pct(part, total) {
    if (!total) return "0%";
    return Math.round((part / total) * 100) + "%";
  }

  function pct1(part, total) {
    if (!total) return "0.0%";
    return ((part / total) * 100).toFixed(1) + "%";
  }

  // ---- Build const helper objects once from window.VEC_DATA ----

  const rawList = (window.VEC_DATA || []).slice().sort((a, b) =>
    a.electorate.localeCompare(b.electorate)
  );

  const BY_SLUG = Object.create(null);
  const SEAT_RESULTS = Object.create(null);
  const ORDER_ELIMINATED = Object.create(null);

  const primaryByParty = Object.create(null);
  const prefByParty = Object.create(null);
  const PREF_MATRIX = Object.create(null);
  const PREF_FROM_TOTALS = Object.create(null);

  // Track detailed keys: the 7 main buckets + each individual "Other Candidates" party
  const otherPartySet = new Set();
  for (const e of rawList) {
    for (const c of e.candidates) {
      if (normalizeParty(c.party) === "Other Candidates") {
        otherPartySet.add(decodeEntities(c.party || "Unknown").trim());
      }
    }
  }
  const OTHER_PARTIES = Array.from(otherPartySet).sort((a, b) => a.localeCompare(b));
  const OTHER_PARTY_ABBREV = Object.create(null);
  for (const op of OTHER_PARTIES) {
    OTHER_PARTY_ABBREV[op] = makeSubPartyAbbrev(op);
  }

  const DETAILED_KEYS = TABLE_PARTIES.filter((k) => k !== "Other Candidates").concat(OTHER_PARTIES);
  const PREF_MATRIX_DETAILED = Object.create(null);
  const PREF_FROM_TOTALS_DETAILED = Object.create(null);
  for (const k of DETAILED_KEYS) {
    PREF_FROM_TOTALS_DETAILED[k] = 0;
    PREF_MATRIX_DETAILED[k] = Object.create(null);
    for (const k2 of DETAILED_KEYS) PREF_MATRIX_DETAILED[k][k2] = 0;
  }

  for (const k of TABLE_PARTIES) {
    primaryByParty[k] = 0;
    prefByParty[k] = 0;
    PREF_FROM_TOTALS[k] = 0;
    PREF_MATRIX[k] = Object.create(null);
    for (const k2 of TABLE_PARTIES) PREF_MATRIX[k][k2] = 0;
  }

  let maxCandidates = 0;

  for (const e of rawList) {
    BY_SLUG[e.slug] = e;
    if (e.candidates.length > maxCandidates) maxCandidates = e.candidates.length;

    const candByName = Object.create(null);
    e.candidates.forEach((c, idx) => {
      const rawPartyDecoded = decodeEntities(c.party || "Independent").trim();
      const partyKey = normalizeParty(c.party);
      const detailKey = partyKey === "Other Candidates" ? rawPartyDecoded : partyKey;
      const firstPref = e.firstPreferences[idx] || 0;
      const finalVotes = e.finalTotals[idx] || 0;
      candByName[c.name] = {
        index: idx,
        name: decodeEntities(c.name),
        rawName: c.name,
        rawParty: rawPartyDecoded,
        partyKey,
        detailKey,
        abbrev: PARTY_ABBREV[partyKey],
        color: PARTY_COLORS[partyKey],
        prefColor: PARTY_PREF_COLORS[partyKey],
        firstPref,
        finalVotes,
      };
      primaryByParty[partyKey] += firstPref;
    });

    // Order eliminated sequence + both aggregate & detailed cross-ref matrices
    const elimList = e.rounds.map((r) => {
      const c = candByName[r.excluded] || {
        name: decodeEntities(r.excluded),
        rawParty: "Unknown",
        partyKey: "Other Candidates",
        detailKey: "Unknown",
        abbrev: "OTH",
        color: "#000000",
        prefColor: PARTY_PREF_COLORS["Other Candidates"],
      };
      for (const f of r.flows) {
        const dest = candByName[f.to];
        if (dest) {
          prefByParty[dest.partyKey] += f.votes;
          PREF_MATRIX[c.partyKey][dest.partyKey] += f.votes;
          PREF_FROM_TOTALS[c.partyKey] += f.votes;

          if (PREF_MATRIX_DETAILED[c.detailKey] && PREF_MATRIX_DETAILED[c.detailKey][dest.detailKey] !== undefined) {
            PREF_MATRIX_DETAILED[c.detailKey][dest.detailKey] += f.votes;
            PREF_FROM_TOTALS_DETAILED[c.detailKey] += f.votes;
          }
        }
      }
      return {
        order: r.order,
        name: c.name,
        rawName: r.excluded,
        rawParty: c.rawParty,
        partyKey: c.partyKey,
        detailKey: c.detailKey,
        abbrev: c.abbrev,
        color: c.color,
        prefColor: c.prefColor,
        ballotPapers: r.ballotPapers,
        flows: r.flows.map((f) => {
          const dest = candByName[f.to];
          return {
            toRaw: f.to,
            to: dest ? dest.name : decodeEntities(f.to),
            rawParty: dest ? dest.rawParty : "Unknown",
            partyKey: dest ? dest.partyKey : "Other Candidates",
            detailKey: dest ? dest.detailKey : "Unknown",
            abbrev: dest ? dest.abbrev : "OTH",
            color: dest ? dest.color : "#000000",
            prefColor: dest ? dest.prefColor : PARTY_PREF_COLORS["Other Candidates"],
            votes: f.votes,
          };
        }),
      };
    });
    ORDER_ELIMINATED[e.slug] = elimList;

    // 2CP winner & runner-up
    const tcpSorted = e.twoCandidatePreferred
      .slice()
      .sort((a, b) => b.votes - a.votes)
      .map((entry) => {
        const c = candByName[entry.candidate];
        return {
          name: c ? c.name : decodeEntities(entry.candidate),
          rawName: entry.candidate,
          rawParty: c ? c.rawParty : "Unknown",
          partyKey: c ? c.partyKey : "Other Candidates",
          abbrev: c ? c.abbrev : "OTH",
          color: c ? c.color : "#000000",
          prefColor: c ? c.prefColor : PARTY_PREF_COLORS["Other Candidates"],
          votes: entry.votes,
          firstPref: c ? c.firstPref : 0,
          prefVotes: Math.max(0, entry.votes - (c ? c.firstPref : 0)),
        };
      });

    const winner = tcpSorted[0];
    const runnerUp = tcpSorted[1];

    // Primary leader
    const primarySorted = Object.values(candByName).sort(
      (a, b) => b.firstPref - a.firstPref
    );
    const primaryLeader = primarySorted[0];

    // Rank order: 1st = winner, 2nd = runnerUp, 3rd = last excluded, ..., Nth = first excluded
    const ranks = [winner, runnerUp];
    for (let i = elimList.length - 1; i >= 0; i--) {
      ranks.push(elimList[i]);
    }

    SEAT_RESULTS[e.slug] = {
      slug: e.slug,
      electorate: e.electorate,
      grandTotal: e.grandTotal,
      winner,
      runnerUp,
      primaryLeader,
      wonWithPrimaryLead: winner.rawName === primaryLeader.rawName,
      wonViaPreferences: winner.rawName !== primaryLeader.rawName,
      primaryLeaderLost: primaryLeader.rawName !== winner.rawName,
      ranks,
    };
  }

  // Rank-position frequency tally (1st .. maxCandidates)
  const RANK_FREQUENCY = [];
  for (let rank = 1; rank <= maxCandidates; rank++) {
    const counts = Object.create(null);
    let rowTotal = 0;
    for (const k of TABLE_PARTIES) counts[k] = 0;
    for (const e of rawList) {
      const r = SEAT_RESULTS[e.slug].ranks[rank - 1];
      if (r) {
        counts[r.partyKey] += 1;
        rowTotal += 1;
      }
    }
    RANK_FREQUENCY.push({ rank, counts, rowTotal });
  }

  // Detailed rank frequency for each individual "Other Candidates" party
  const RANK_OTHER_ROWS = OTHER_PARTIES.map((op) => {
    const counts = [];
    let total = 0;
    for (let rank = 1; rank <= maxCandidates; rank++) {
      let c = 0;
      for (const e of rawList) {
        const r = SEAT_RESULTS[e.slug].ranks[rank - 1];
        if (r && r.partyKey === "Other Candidates" && r.rawParty === op) c += 1;
      }
      counts.push(c);
      total += c;
    }
    return {
      name: op,
      abbrev: OTHER_PARTY_ABBREV[op],
      counts,
      total,
    };
  }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

  const RANK_COLUMN_TOTALS = Object.create(null);
  let RANK_GRAND_TOTAL = 0;
  for (const k of TABLE_PARTIES) {
    RANK_COLUMN_TOTALS[k] = RANK_FREQUENCY.reduce(
      (sum, row) => sum + row.counts[k],
      0
    );
    RANK_GRAND_TOTAL += RANK_COLUMN_TOTALS[k];
  }

  const PARTY_TOTALS = TABLE_PARTIES.map((key) => ({
    key,
    abbrev: PARTY_ABBREV[key],
    fullName: PARTY_FULL_NAMES[key],
    color: PARTY_COLORS[key],
    prefColor: PARTY_PREF_COLORS[key],
    primaryVotes: primaryByParty[key],
    preferenceVotes: prefByParty[key],
  }));

  window.VECHelpers = Object.freeze({
    PARTY_COLORS,
    PARTY_PREF_COLORS,
    PARTY_FULL_NAMES,
    PARTY_ABBREV,
    TABLE_PARTIES,
    OTHER_PARTIES,
    OTHER_PARTY_ABBREV,
    DETAILED_KEYS,
    ELECTORATES: rawList,
    BY_SLUG,
    SEAT_RESULTS,
    ORDER_ELIMINATED,
    PARTY_TOTALS,
    PREF_MATRIX,
    PREF_FROM_TOTALS,
    PREF_MATRIX_DETAILED,
    PREF_FROM_TOTALS_DETAILED,
    RANK_FREQUENCY,
    RANK_OTHER_ROWS,
    RANK_COLUMN_TOTALS,
    RANK_GRAND_TOTAL,
    decodeEntities,
    normalizeParty,
    partyColor,
    partyPrefColor,
    partyAbbrev,
    tintHex,
    fmt,
    pct,
    pct1,
  });
})();
