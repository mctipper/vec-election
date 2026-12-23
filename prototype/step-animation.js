/*
 * PROTOTYPE: plays one round of the count on an already drawn electorate sankey.
 * The chart is drawn in its finished state first and parts of it are then hidden and revealed,
 * so stopping early or skipping the animation can never leave different figures on screen.
 */
(function () {
  "use strict";

  // Milliseconds for each phase.
  const LOOK = 350;
  const HIGHLIGHT = 450;
  const CARRY = 350;
  const FLOW = 380;
  const ALL_FLOWS = 2600; // crowded rounds speed up to stay within this
  const DIMMED = 0.2;

  /** Pairs each drawn element with the item that produced it. ECharts has no public way to reach these. */
  function drawnItems(data) {
    const items = [];
    for (let i = 0; i < data.count(); i++) {
      items.push({ item: data.getRawDataItem(i), el: data.getItemGraphicEl(i) });
    }
    return items;
  }

  const setOpacity = (el, opacity) => el?.setStyle("opacity", opacity);
  const fadeTo = (el, opacity, duration) => el?.animateTo({ style: { opacity } }, { duration });

  /** Hides an element behind a clip of the given shape, and returns the clip. */
  function clip(el, shape) {
    const rect = new echarts.graphic.Rect({ shape });
    el.setClipPath(rect);
    return rect;
  }

  /** Clip hiding a whole link, ready to be widened from its source end. */
  const closedLink = (el) => clip(el, { x: el.shape.x1, y: -5000, width: 0, height: 10000 });
  const openLink = (rect, el, duration) =>
    rect.animateTo({ shape: { width: el.shape.x2 - el.shape.x1 } }, { duration, easing: "cubicInOut" });

  /**
   * Shows the bars before the round, picks out who is eliminated, then sends their votes to
   * each remaining candidate from the bottom up, labelling each as its votes land.
   * Side effect: ignores the pointer while playing, as hovering would fight over opacity.
   * Returns a function that stops it; the caller must redraw after stopping early.
   */
  function playStep(chart, step) {
    const series = chart.getModel().getSeriesByIndex(0);
    const nodes = drawnItems(series.getData());
    const links = drawnItems(series.getData("edge"));
    const before = nodes.filter(({ item }) => item.stage === step - 1);
    const after = nodes.filter(({ item }) => item.stage === step).sort((a, b) => b.el.shape.y - a.el.shape.y);
    const loser = before.find(({ item }) => item.candidate.excluded);
    const others = before.filter((node) => node !== loser);
    const oneRound = nodes.length === before.length + after.length;
    const finalOpacity = new Map(nodes.map(({ el }) => [el, el.style.opacity ?? 1]));

    const timers = [];
    const at = (time, action) => timers.push(setTimeout(action, time));
    const box = chart.getDom();
    box.style.pointerEvents = "none";

    // ---- Starting picture: only the bars before the round ----
    for (const { el } of before) setOpacity(el, 1);
    setOpacity(loser.el.getTextContent(), 0);
    const bars = after.map(({ item, el }) => {
      const { x, y, width, height } = el.shape;
      const carried = height * (1 - item.candidate.received / item.candidate.total);
      setOpacity(el, oneRound ? 0 : DIMMED);
      setOpacity(el.getTextContent(), 0);
      return { item, el, height, rect: clip(el, { x, y, width, height: carried }) };
    });
    const transfers = new Map(links.filter(({ item }) => item.transferIn === step)
      .map(({ item, el }) => [item.target, { el, rect: closedLink(el) }]));
    // With every round on screen the kept votes are already a faint backdrop, so they stay as they are.
    const keeps = oneRound
      ? links.filter(({ item }) => item.transferIn === undefined).map(({ el }) => ({ el, rect: closedLink(el) }))
      : [];

    // ---- Pick out who is eliminated ----
    at(LOOK, () => {
      for (const { el } of others) fadeTo(el, DIMMED, HIGHLIGHT / 2);
      fadeTo(loser.el.getTextContent(), 1, HIGHLIGHT / 2);
    });

    // ---- Everyone else keeps what they had ----
    let time = LOOK + HIGHLIGHT;
    at(time, () => {
      for (const { el, rect } of keeps) openLink(rect, el, CARRY);
      for (const { el } of bars) fadeTo(el, 1, CARRY);
    });
    time += CARRY;

    // ---- The eliminated candidate's votes, one recipient at a time ----
    const each = Math.min(FLOW, ALL_FLOWS / bars.length);
    for (const { item, el, rect, height } of bars) {
      at(time, () => {
        const transfer = transfers.get(item.name);
        if (transfer) openLink(transfer.rect, transfer.el, each * 0.75);
      });
      at(time + each * 0.75, () => {
        rect.animateTo({ shape: { height } }, {
          duration: each * 0.25,
          done: () => el.removeClipPath(), // the clip would also cut off the label
        });
      });
      at(time + each, () => {
        el.removeClipPath();
        fadeTo(el.getTextContent(), 1, 150);
      });
      time += each;
    }

    // ---- Settle into the finished picture ----
    at(time + 150, () => { for (const [el, opacity] of finalOpacity) fadeTo(el, opacity, 200); });
    at(time + 400, () => {
      for (const { el } of [...transfers.values(), ...keeps]) el.removeClipPath();
      box.style.pointerEvents = "";
    });

    return () => {
      timers.forEach(clearTimeout);
      box.style.pointerEvents = "";
    };
  }

  window.playStep = playStep;
})();
