/*
 * PROTOTYPE: ECharts option builders for the sankey variants.
 * Chosen: electorate A (all rounds across) with C (one round) when stepping on narrow
 * screens; state B (votes in and out). The rest stay reachable via ?variant= as a record.
 */
(function () {
  "use strict";

  const M = window.SankeyModel;
  const { fmt, pct1, tintHex } = window.VECHelpers;
  const INK = "#1c2430";
  const MUTED = "#5c6675";
  const NODE_WIDTH = 16;
  const MIN_GAP = 10;
  const HALO = { textBorderColor: "#fff", textBorderWidth: 3 };

  /** Lighter shade marking votes that arrived as preferences. */
  const prefShade = (colour) => tintHex(colour, 0.5);

  /**
   * Hard-edged gradient that paints one bar as stacked segments.
   * Why: ECharts sankey nodes take a single fill, so this is how a bar gets split.
   */
  function segmented(segments, vertical) {
    const total = segments.reduce((sum, s) => sum + s.votes, 0) || 1;
    const colorStops = [];
    let offset = 0;
    for (const { votes, colour } of segments) {
      if (votes <= 0) continue;
      colorStops.push({ offset, color: colour });
      offset = Math.min(1, offset + votes / total);
      colorStops.push({ offset, color: colour });
    }
    return { type: "linear", x: 0, y: 0, x2: vertical ? 1 : 0, y2: vertical ? 0 : 1, colorStops };
  }

  /** Source-to-recipient blend. Built by hand as ECharts' own "gradient" needs plain-colour nodes. */
  const blend = (from, to, vertical) => ({
    type: "linear", x: 0, y: 0, x2: vertical ? 0 : 1, y2: vertical ? 1 : 0,
    colorStops: [{ offset: 0, color: from }, { offset: 1, color: to }],
  });

  /**
   * Places each column's nodes so all columns fill the same extent.
   * ECharts sizes bars from its fullest column and then packs with a fixed gap,
   * so sparser columns come up short; localX/localY override only the position.
   * maxSpacing stops sparse columns being stretched too far; they are centred instead.
   * Side effect: mutates the nodes. Returns pixels per vote.
   */
  function spreadColumns(columns, extent, gap, vertical, maxSpacing = Infinity) {
    const totals = columns.map((nodes) => nodes.reduce((sum, n) => sum + n.value, 0));
    const scale = Math.min(
      ...columns.map((nodes, i) => (extent - (nodes.length - 1) * gap) / totals[i])
    );
    columns.forEach((nodes, i) => {
      const spare = extent - totals[i] * scale;
      const spacing = gap === 0 || nodes.length < 2 ? 0 : Math.min(maxSpacing, spare / (nodes.length - 1));
      let position = (spare - spacing * (nodes.length - 1)) / 2;
      for (const node of nodes) {
        node[vertical ? "localX" : "localY"] = position / extent;
        position += node.value * scale + spacing;
      }
    });
    return scale;
  }

  /** Series settings shared by every variant. */
  const baseSeries = (extra) => ({
    type: "sankey",
    nodeWidth: NODE_WIDTH,
    layoutIterations: 0, // keep the model's ordering
    draggable: false,
    emphasis: { focus: "adjacency" },
    ...extra,
  });

  /** Wraps a series with tooltip and accessibility settings. Items supply their own tip HTML. */
  const chartOption = (series, graphic = []) => ({
    animationDuration: 320,
    aria: { enabled: true },
    tooltip: { trigger: "item", confine: true, formatter: (p) => p.data.tip ?? "" },
    graphic,
    series: [series],
  });

  // ---- Electorate ----

  /** Denominator for a transfer: the round's parcel, or every vote in the electorate. */
  const percentOf = (votes, round, electorate, base) =>
    pct1(votes, base === "round" ? round.ballotPapers : electorate.grandTotal);

  /** Tooltip for a candidate's bar, itemising the split at that point in the count. */
  function candidateTip(c) {
    const preferences = c.earlier + c.received;
    return `<strong>${c.name}</strong> (${c.abbreviation})<br/>` +
      `Total: <strong>${fmt(c.total)}</strong><br/>` +
      `Primary: ${fmt(c.primary)}<br/>` +
      `Just received: ${fmt(c.received)}<br/>` +
      `Total preferences: ${fmt(preferences)}<br/>` +
      `% Pref of Total: ${pct1(preferences, c.total)}`;
  }

  /**
   * Converts the wanted stages into ECharts nodes and links.
   * activeRound 0 shows everything at full strength; otherwise other rounds fade.
   */
  function electorateGraph(electorate, stages, first, last, activeRound, percentBase, vertical) {
    const columns = [];
    const links = [];
    for (let s = first; s <= last; s++) {
      const { candidates, round } = stages[s];
      columns.push(candidates.map((c) => {
        const lit = !activeRound || s === activeRound || (s === activeRound - 1 && c.excluded);
        return {
          name: `${s}|${c.name}`,
          depth: s - first,
          value: c.total,
          candidate: c,
          stage: s,
          lit,
          tip: candidateTip(c),
          itemStyle: {
            color: segmented([
              { votes: c.primary, colour: c.colour },
              { votes: c.earlier + c.received, colour: prefShade(c.colour) },
            ], vertical),
            borderWidth: 0,
            opacity: lit ? 1 : 0.2,
          },
          label: { show: false },
        };
      }));
      if (s === last) break;

      const excluded = candidates.find((c) => c.excluded);
      const live = !activeRound || round.order === activeRound;
      for (const next of stages[s + 1].candidates) {
        const carried = next.primary + next.earlier;
        if (carried > 0) {
          links.push({
            source: `${s}|${next.name}`, target: `${s + 1}|${next.name}`, value: carried,
            lineStyle: { color: next.colour, opacity: activeRound ? 0.07 : 0.16, curveness: 0.5 },
            tip: `${next.surname} (${next.abbreviation}) keeps ${fmt(carried)}`,
          });
        }
        if (next.received > 0) {
          links.push({
            source: `${s}|${excluded.name}`, target: `${s + 1}|${next.name}`, value: next.received,
            transferIn: round.order, // lets the step animation find this round's transfers
            lineStyle: {
              color: blend(excluded.colour, next.colour, vertical),
              opacity: live ? 0.75 : 0.06, curveness: 0.5,
            },
            tip: `<strong>Round ${round.order}</strong><br/>${excluded.surname} (${excluded.abbreviation})` +
              ` → ${next.surname} (${next.abbreviation})<br/><strong>${fmt(next.received)}</strong> votes<br/>` +
              `${pct1(next.received, round.ballotPapers)} of votes transferred<br/>` +
              `${pct1(next.received, electorate.grandTotal)} of electorate`,
          });
        }
      }
    }
    return { columns, links, percent: (votes, s) => percentOf(votes, stages[s - 1].round, electorate, percentBase) };
  }

  /** Small muted heading placed outside the plot. */
  const heading = (text, position, align = "center") => ({
    type: "text", silent: true, ...position,
    style: { text, fill: MUTED, font: "600 11px sans-serif", align, verticalAlign: "middle" },
  });

  /**
   * Variant A: rounds run left to right.
   * The overview names only the final two; stepping names the eliminated candidate
   * with their total, and what each remaining candidate picked up.
   */
  function electorateAcross(electorate, state, size) {
    const stages = M.electorateStages(electorate);
    const last = stages.length - 1;
    const stepping = state.step > 0;
    const narrow = size.width < 560;
    const box = { left: narrow ? 8 : 104, right: narrow ? 58 : 136, top: 30, bottom: 14 };
    const width = size.width - box.left - box.right;
    const extent = size.height - box.top - box.bottom;
    const gap = state.gaps === "even" ? MIN_GAP : 0;
    const graph = electorateGraph(electorate, stages, 0, last, state.step, state.percent, false);
    const scale = spreadColumns(graph.columns, extent, gap, false);
    // Thinner bars when many rounds share little width, so the flows between them stay visible.
    const nodeWidth = Math.min(NODE_WIDTH, Math.max(3, Math.floor((width / last) * 0.35)));
    const columnStep = (width - nodeWidth) / last;

    for (const node of graph.columns.flat()) {
      const { candidate: c, stage } = node;
      const gain = `+${fmt(c.received)} · ${graph.percent(c.received, Math.max(1, stage))}`;
      if (stage === last && (!stepping || state.step === last)) {
        node.label = narrow && !stepping ? finalistLabelNarrow(c, electorate) : finalistLabel(c, electorate, stepping ? gain : `+${fmt(c.total - c.primary)} prefs`);
      } else if (stepping && stage === state.step && c.received > 0) {
        // Anchored to the received segment, not the bar's centre.
        const middle = (c.total - c.received / 2) * scale;
        node.label = { show: true, position: [nodeWidth + 4, middle], verticalAlign: "middle",
          color: INK, fontSize: 11, fontWeight: 700, ...HALO, formatter: `${c.abbreviation} ${gain}` };
      } else if (stepping && stage === state.step - 1 && c.excluded) {
        // Bottom-anchored: the eliminated bar sits on the chart's lower edge.
        node.label = { show: true, position: [-6, c.total * scale + 4], align: "right", verticalAlign: "bottom",
          color: INK, fontSize: 12, lineHeight: 15, fontWeight: 700, ...HALO,
          formatter: `${c.surname} ${c.abbreviation} out\n${fmt(c.total)} votes` };
      }
    }

    const headings = stepping
      ? stages.map((_, s) => heading(
          s === 0 ? "Primary" : s === last ? "Final" : `Rd ${s}`,
          { x: box.left + s * columnStep + nodeWidth / 2, y: 12 }))
      : [];
    return chartOption(
      baseSeries({ ...box, nodeWidth, nodeGap: gap, data: graph.columns.flat(), links: graph.links }), headings
    );
  }

  /** Thin line between a finalist's result and their preferences. */
  const LABEL_RULE = { borderColor: MUTED, borderWidth: 0.5, width: "100%", height: 0, lineHeight: 7 };

  /**
   * Label for a finalist: name, then total, then a rule with the gain beneath it.
   * The gain is supplied by the caller, as it covers one round when stepping and all of them otherwise.
   */
  const finalistLabel = (c, electorate, gain) => ({
    show: true, position: "right", color: INK, fontSize: 12, lineHeight: 17,
    formatter: `{b|${c.surname} ${c.abbreviation}}\n{b|${fmt(c.total)} · ${pct1(c.total, electorate.grandTotal)}}` +
      `\n{rule|}\n${gain}`,
    rich: {
      b: { fontWeight: 700, fontSize: 12, lineHeight: 17 },
      rule: LABEL_RULE,
    },
  });

  /** Shorter finalist label for the phone overview, where every round shares the width: party, share of the vote, then how much of that total was preferences. */
  const finalistLabelNarrow = (c, electorate) => ({
    show: true, position: "right", color: INK, fontSize: 12, lineHeight: 17,
    formatter: `{b|${c.abbreviation}}\n{b|${pct1(c.total, electorate.grandTotal)}}` +
      `\n{rule|}\n${pct1(c.total - c.primary, c.total)}\nprefs`,
    rich: { b: { fontWeight: 700, fontSize: 12, lineHeight: 17 }, rule: LABEL_RULE },
  });

  /** Variant B: rounds run top to bottom, naming who went out beside each row. */
  function electorateDown(electorate, state, size) {
    const stages = M.electorateStages(electorate);
    const last = stages.length - 1;
    const box = { left: 104, right: 14, top: 26, bottom: 44 };
    const extent = size.width - box.left - box.right;
    const gap = state.gaps === "even" ? MIN_GAP : 0;
    const graph = electorateGraph(electorate, stages, 0, last, state.step, state.percent, true);
    const scale = spreadColumns(graph.columns, extent, gap, true);
    const rowStep = (size.height - box.top - box.bottom - NODE_WIDTH) / last;

    for (const node of graph.columns.flat()) {
      const { candidate: c, stage } = node;
      const barWidth = c.total * scale;
      if (stage === 0 && barWidth >= 26) {
        node.label = { show: true, position: "top", color: INK, fontSize: 11,
          formatter: barWidth >= 64 ? `${c.abbreviation} ${pct1(c.total, electorate.grandTotal)}` : c.abbreviation };
      } else if (stage === last) {
        node.label = { show: true, position: "bottom", color: INK, fontSize: 12, lineHeight: 15,
          formatter: `${c.surname} ${c.abbreviation}\n${fmt(c.total)} · ${pct1(c.total, electorate.grandTotal)}` };
      } else if (c.received > 0 && node.lit && barWidth >= 84) {
        node.label = { show: true, position: "bottom", color: INK, fontSize: 10, fontWeight: 700, ...HALO,
          formatter: `+${fmt(c.received)} · ${graph.percent(c.received, stage)}` };
      }
    }

    const headings = stages.map(({ round }, s) => heading(
      round ? `${s === 0 ? "Primary" : `Rd ${s}`}\n${round.excluded.split(",")[0].slice(0, 13)} out` : "Final two",
      { x: 4, y: box.top + s * rowStep + NODE_WIDTH / 2 }, "left"
    ));
    return chartOption(
      baseSeries({ ...box, orient: "vertical", nodeGap: gap, data: graph.columns.flat(), links: graph.links }),
      headings
    );
  }

  /** Variant C: only the active round, with room to name every candidate and figure. */
  function electorateRound(electorate, state, size) {
    const stages = M.electorateStages(electorate);
    const active = Math.max(1, state.step);
    const narrow = size.width < 560;
    // Two-line labels collide once bars thin out, so crowded rounds keep only the gain.
    const crowded = narrow && stages[active].candidates.length > 6;
    const box = { left: narrow ? 104 : 170, right: narrow ? 128 : 230, top: 30, bottom: narrow ? 34 : 12 };
    const extent = size.height - box.top - box.bottom;
    const gap = state.gaps === "even" ? 16 : 0;
    const graph = electorateGraph(electorate, stages, active - 1, active, active, state.percent, false);
    spreadColumns(graph.columns, extent, gap, false);

    for (const node of graph.columns.flat()) {
      const c = node.candidate;
      const receiving = node.stage === active;
      node.itemStyle.opacity = 1;
      const share = pct1(c.total, electorate.grandTotal);
      const gain = c.received > 0 ? `{g|+${fmt(c.received)} · ${graph.percent(c.received, active)}}` : "{g|+0}";
      node.label = {
        show: true, position: receiving ? "right" : "left", color: INK, fontSize: 12,
        formatter: receiving
          ? `{b|${c.abbreviation}} ${narrow ? "" : `${c.surname} `}${crowded ? "" : share}${narrow && !crowded ? "\n" : "  "}${gain}`
          : `{b|${c.abbreviation}} ${narrow ? "" : `${c.surname} `}${c.excluded ? `out · ${fmt(c.total)}` : share}`,
        rich: { b: { fontWeight: 700 }, g: { fontWeight: 700, color: INK } },
      };
    }
    if (active === stages.length - 1) {
      for (const node of graph.columns[1]) {
        const c = node.candidate;
        node.label = finalistLabel(c, electorate, `+${fmt(c.received)} · ${graph.percent(c.received, active)}`);
      }
    }
    // Names do not fit beside the bars on a phone, so the eliminated candidate is spelt out below.
    const out = stages[active - 1].candidates.find((c) => c.excluded);
    const headings = [
      ...(narrow ? [heading(`${out.surname} ${out.abbreviation} out: ${fmt(out.total)} votes`,
        { x: size.width / 2, y: size.height - 12 })] : []),
      // Aligned outwards from the bars, as centred headings collide on a phone.
      heading(active === 1 ? "Primary" : `After round ${active - 1}`, { x: box.left + NODE_WIDTH, y: 12 }, "right"),
      heading(`After round ${active}`, { x: size.width - box.right - NODE_WIDTH, y: 12 }, "left"),
    ];
    return chartOption(
      baseSeries({ ...box, nodeGap: gap, data: graph.columns.flat(), links: graph.links }), headings
    );
  }

  // ---- State-wide ----

  /** Entries of a votes-by-group record, largest first. */
  const ranked = (record) => Object.entries(record).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);

  /** Builds one state-wide node with an outside label. */
  const stateNode = (name, depth, value, colour, position, text, tip) => ({
    name, depth, value, tip,
    itemStyle: { color: colour, borderWidth: 0 },
    label: { show: true, position, color: INK, fontSize: 12, formatter: text },
  });

  /** Rendered width of some text, in pixels. */
  function textWidth(text, font) {
    const context = document.createElement("canvas").getContext("2d");
    context.font = font;
    return context.measureText(text).width;
  }

  /** Widest label in a column, in pixels. Measured so the flows get all the width the labels do not need. */
  const labelWidth = (nodes, fontSize) =>
    Math.max(0, ...nodes.map((node) => textWidth(node.label.formatter, `${fontSize}px sans-serif`)));

  /** Black or white, whichever has the higher WCAG contrast against a hex colour. */
  function inkOn(hex) {
    const [r, g, b] = [1, 3, 5].map((start) => {
      const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.05 ? "#ffffff" : "#000000";
  }

  // State-wide bars stay one solid colour. Splitting them into own and received votes
  // would line each segment up with particular outgoing flows, implying a trace the data lacks.

  /** Right-hand recipients and their links, shared by variants A and B. */
  function recipients(group, ledger, source, depth, base) {
    const nodes = [];
    const links = [];
    const denominator = base === "passed" ? ledger.passed : ledger.passed + ledger.kept;
    for (const [to, votes] of ranked(ledger.passedTo)) {
      const tip = `<strong>${group} → ${to}</strong><br/>${fmt(votes)} votes<br/>` +
        `${pct1(votes, ledger.passed)} of votes passed on<br/>` +
        `${to} was still in the count for ${ledger.available[to]} of ${ledger.exclusions} ${group} exclusions`;
      nodes.push(stateNode(`to|${to}`, depth, votes, M.groupColour(to), "right",
        `${to}  ${fmt(votes)} · ${pct1(votes, denominator)}`, tip));
      links.push({ source, target: `to|${to}`, value: votes, tip,
        lineStyle: { color: blend(M.groupColour(group), M.groupColour(to), false), opacity: 0.6, curveness: 0.5 } });
    }
    return { nodes, links };
  }

  /** Variant A: everything the party passed on when excluded, and who got it. */
  function statePassedOn(ledgers, state, size) {
    const group = state.party;
    const ledger = ledgers[group];
    const received = ledger.passed - ledger.passedOwn;
    const box = { left: 130, right: 160, top: 10, bottom: 10 };
    const source = stateNode("from", 0, ledger.passed,
      M.groupColour(group), "left",
      `${group}\n${fmt(ledger.passed)}\npassed on`,
      `${fmt(ledger.passedOwn)} own primary votes<br/>${fmt(received)} received from others first`);
    const right = recipients(group, ledger, "from", 1, state.percent);
    const columns = [[source], right.nodes];
    spreadColumns(columns, size.height - 20, MIN_GAP, false);
    return chartOption(baseSeries({ ...box, nodeGap: MIN_GAP, data: columns.flat(), links: right.links }));
  }

  /**
   * Variant B, the chosen view: preferences received on the left, given on the right.
   * With includeOwn, primary votes and votes kept to the final two are added, and votes
   * in equal votes out. Without it the two sides differ, so the bar takes the larger.
   */
  function stateInAndOut(ledgers, state, size) {
    const key = state.party;
    const ledger = ledgers[key];
    const { colour, name } = M.unitInfo(key);
    const narrow = size.width < 560;
    // Labels beside the bars show only the %; full names and counts live in the tooltips.
    // Own votes are not preferences, so they have no % and get a word instead.
    const left = [];
    const right = [];
    const links = [];
    const allReceived = Object.values(ledger.receivedFrom).reduce((total, votes) => total + votes, 0);
    const own = { color: colour, opacity: 0.35, curveness: 0.5 };

    if (state.includeOwn && ledger.primary > 0) {
      const tip = `${fmt(ledger.primary)} primary votes for ${name}`;
      left.push(stateNode("primary", 0, ledger.primary, colour, "left", "Primary", tip));
      links.push({ source: "primary", target: "party", value: ledger.primary, lineStyle: own, tip });
    }
    for (const [from, votes] of ranked(ledger.receivedFrom)) {
      const source = M.unitInfo(from);
      const tip = `<strong>${source.name} → ${name}</strong><br/>${fmt(votes)} votes<br/>` +
        `${pct1(votes, allReceived)} of all preferences received`;
      left.push(stateNode(`from|${from}`, 0, votes, source.colour, "left", pct1(votes, allReceived), tip));
      links.push({ source: `from|${from}`, target: "party", value: votes, tip,
        lineStyle: { color: blend(source.colour, colour, false), opacity: 0.6, curveness: 0.5 } });
    }

    if (state.includeOwn && ledger.kept > 0) {
      const tip = `${fmt(ledger.kept)} votes stayed with ${name} candidates in the final two`;
      right.push(stateNode("kept", 2, ledger.kept, colour, "right", "Kept", tip));
      links.push({ source: "party", target: "kept", value: ledger.kept, lineStyle: own, tip });
    }
    for (const [to, votes] of ranked(ledger.passedTo)) {
      const target = M.unitInfo(to);
      const tip = `<strong>${name} → ${target.name}</strong><br/>${fmt(votes)} votes<br/>` +
        `${pct1(votes, ledger.passed)} of all preferences given<br/>` +
        `${pct1(votes, ledger.eligible[to])} where ${to} was still in the count ` +
        `(${ledger.available[to]} of ${ledger.exclusions} exclusions)`;
      right.push(stateNode(`to|${to}`, 2, votes, target.colour, "right",
        pct1(votes, ledger.passed), tip));
      links.push({ source: "party", target: `to|${to}`, value: votes, tip,
        lineStyle: { color: blend(colour, target.colour, false), opacity: 0.6, curveness: 0.5 } });
    }

    const sum = (nodes) => nodes.reduce((total, node) => total + node.value, 0);
    const middle = stateNode("party", 1, Math.max(sum(left), sum(right)), colour, "inside", "",
      `<strong>${name}</strong><br/>Preferences received: ${fmt(allReceived)}` +
      `<br/>Preferences given: ${fmt(ledger.passed)}`);
    const columns = [left, [middle], right].filter((nodes) => nodes.length > 0);
    const gap = 15; // one label line, so slivers stay readable
    const nodeWidth = narrow ? 28 : 34; // wide enough for a three-letter party code
    const labelRoom = narrow ? 6 : 24;
    const fontSize = narrow ? 11 : 12;
    // On a phone the dropdown sits right above the chart, so the party name is not repeated.
    const top = narrow ? 8 : 30;
    const bottom = 12;
    const extent = size.height - top - bottom;
    const scale = spreadColumns(columns, extent, gap, false, 28);

    const codeSize = fontSize - 1;
    const codeFont = `700 ${codeSize}px sans-serif`;
    /** Party code of an outer bar. Own-vote bars belong to the selected party. */
    const codeOf = (node) => node.name.split("|")[1] ?? key;
    /** Whether a bar is big enough to hold its party code. */
    const holdsCode = (node) =>
      node.value * scale >= codeSize + 2 && textWidth(codeOf(node), codeFont) <= nodeWidth - 2;
    // Expanding OTH is for telling minor parties apart, so there a code that misses out moves beside the %.
    if (state.expanded) {
      for (const node of [...left, ...right]) {
        if (!holdsCode(node)) node.label.formatter = `${codeOf(node)} ${node.label.formatter}`;
      }
    }

    // Measured last, once every label has its final text.
    const box = {
      left: labelWidth(left, fontSize) + labelRoom, right: labelWidth(right, fontSize) + labelRoom, top, bottom,
    };
    const data = columns.flat();
    if (narrow) for (const node of data) node.label.fontSize = 11;

    const centre = box.left + (size.width - box.left - box.right) / 2;

    /**
     * Party codes inside one side's bars, skipping any bar too small to hold its text.
     * Drawn as graphics because a sankey node has only one label, which the % already uses.
     */
    const partyCodes = (nodes, x) => nodes.filter(holdsCode).map((node) => {
      const item = heading(codeOf(node), { x, y: box.top + node.localY * extent + node.value * scale / 2 });
      Object.assign(item.style, { fill: inkOn(node.itemStyle.color), font: codeFont });
      return { ...item, z: 10 };
    });

    /**
     * Total placed against the party bar, level with the middle of that side's flows where they meet it.
     * Own votes are skipped: the totals cover preferences only, whether or not own votes are drawn.
     */
    const flowTotal = (title, votes, ownVotes, direction) => {
      if (votes === 0) return [];
      const flowMiddle = middle.localY * extent + (ownVotes + votes / 2) * scale;
      const item = heading(`${title}\n${fmt(votes)}`,
        { x: centre + direction * (nodeWidth / 2 + (narrow ? 2 : 4)), y: box.top + flowMiddle },
        direction < 0 ? "right" : "left");
      item.z = 10; // above the flows, which otherwise paint over it
      Object.assign(item.style, { backgroundColor: "rgba(255,255,255,0.85)", padding: narrow ? 3 : [5, 9], borderRadius: 6 });
      return [item];
    };
    const headings = [
      ...(narrow ? [] : [heading(`${name} (${key})`, { x: centre, y: 12 })]),
      ...flowTotal("Received", allReceived, state.includeOwn ? ledger.primary : 0, -1),
      ...flowTotal("Given", ledger.passed, state.includeOwn ? ledger.kept : 0, 1),
    ];
    for (const item of headings) item.style = { ...item.style, fill: INK, font: `700 ${narrow ? 11 : 14}px sans-serif`, lineHeight: narrow ? 15 : 18 };
    // Added after the heading styles above, which would otherwise overwrite the codes' colours.
    const codes = [
      ...partyCodes(left, box.left + nodeWidth / 2),
      ...partyCodes(right, size.width - box.right - nodeWidth / 2),
    ];
    return chartOption(baseSeries({ ...box, nodeWidth, nodeGap: gap, data, links }), [...headings, ...codes]);
  }

  /** Variant C: every group's transfers together, with the selected party lit. */
  function stateEveryParty(ledgers, state, size) {
    const box = { left: 130, right: 160, top: 10, bottom: 10 };
    const links = [];
    const left = [];
    const receivedTotals = {};
    const selected = ledgers[state.party];
    for (const from of M.GROUPS) {
      const ledger = ledgers[from];
      if (!ledger.passed) continue;
      const lit = from === state.party;
      const node = stateNode(`from|${from}`, 0, ledger.passed,
        M.groupColour(from), "left",
        `${from}  ${fmt(ledger.passed)}`, `${from} passed on ${fmt(ledger.passed)}. Click to select.`);
      node.group = from;
      if (lit) node.label.fontWeight = 700;
      left.push(node);
      for (const [to, votes] of Object.entries(ledger.passedTo)) {
        receivedTotals[to] = (receivedTotals[to] ?? 0) + votes;
        links.push({ source: `from|${from}`, target: `to|${to}`, value: votes,
          tip: `<strong>${from} → ${to}</strong><br/>${fmt(votes)} votes<br/>${pct1(votes, ledger.passed)} of ${from}'s passed-on votes`,
          lineStyle: { color: blend(M.groupColour(from), M.groupColour(to), false), opacity: lit ? 0.8 : 0.1, curveness: 0.5 } });
      }
    }
    const denominator = state.percent === "passed" ? selected.passed : selected.passed + selected.kept;
    const right = M.GROUPS.filter((g) => receivedTotals[g]).map((to) => {
      const votes = selected.passedTo[to] ?? 0;
      const node = stateNode(`to|${to}`, 1, receivedTotals[to], M.groupColour(to), "right",
        votes ? `${to}  ${fmt(votes)} · ${pct1(votes, denominator)}` : to,
        `${to} received ${fmt(receivedTotals[to])} from everyone. Click to select.`);
      node.group = to;
      return node;
    });
    const columns = [left, right];
    spreadColumns(columns, size.height - 20, MIN_GAP, false);
    return chartOption(baseSeries({ ...box, nodeGap: MIN_GAP, data: columns.flat(), links }));
  }

  // ---- Variant switcher ----

  /**
   * Mounts the floating variant bar and arrow-key shortcuts.
   * Only appears when ?variant= is in the URL; otherwise returns null and the page uses the chosen design.
   * Side effects: writes ?variant= to the URL and calls onChange with the new key.
   */
  function mountSwitcher(names, onChange) {
    const keys = Object.keys(names);
    const requested = new URLSearchParams(location.search).get("variant");
    if (requested === null) return null;
    let current = keys.includes(requested) ? requested : keys[0];

    const bar = document.createElement("div");
    bar.style.cssText = "position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:99;" +
      "display:flex;align-items:center;gap:10px;background:#111;color:#fff;border-radius:999px;" +
      "padding:6px 8px;font:600 13px sans-serif;box-shadow:0 4px 16px #0005;white-space:nowrap";
    const label = document.createElement("span");

    /** Moves by one variant, wrapping at either end. */
    const shift = (delta) => {
      current = keys[(keys.indexOf(current) + delta + keys.length) % keys.length];
      const url = new URL(location.href);
      url.searchParams.set("variant", current);
      history.replaceState(null, "", url);
      label.textContent = `${current}: ${names[current]}`;
      onChange(current);
    };
    for (const [text, delta, title] of [["←", -1, "Previous variant"], ["→", 1, "Next variant"]]) {
      const button = document.createElement("button");
      button.textContent = text;
      button.ariaLabel = title;
      button.style.cssText = "background:#333;color:#fff;border:0;border-radius:999px;width:30px;height:30px;cursor:pointer";
      button.addEventListener("click", () => shift(delta));
      bar.append(button);
      if (delta < 0) bar.append(label);
    }
    label.textContent = `${current}: ${names[current]}`;
    document.body.append(bar);
    document.addEventListener("keydown", (event) => {
      if (event.target.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowLeft") shift(-1);
      if (event.key === "ArrowRight") shift(1);
    });
    return current;
  }

  window.SankeyRender = Object.freeze({
    electorate: { A: electorateAcross, B: electorateDown, C: electorateRound },
    state: { A: statePassedOn, B: stateInAndOut, C: stateEveryParty },
    mountSwitcher,
    prefShade,
  });
})();
