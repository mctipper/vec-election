// Entry for the My Vote page: the picker, ballot and result are wired together here. Nothing the
// visitor enters is stored, put in the address or sent anywhere.
import { requireElement } from "#src/dom/require-element.ts";
import type { Electorate } from "#src/election/types.ts";
import { mountBallotView } from "#src/my-vote/ballot-view.ts";
import { mountResultView } from "#src/my-vote/result-view.ts";
import { ShownBallot, type Filling } from "#src/my-vote/shown-ballot.ts";
import { mountVotingAnimation } from "#src/my-vote/voting-animation.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { mountSearchPicker, type PickerOption } from "#src/picker/search-picker.ts";
import { loadElectorates } from "#src/site-data/electorates.ts";
import { logVersion } from "#src/version/log-version.ts";
import { electorateStages } from "#src/vote-model/electorate-stages.ts";
import { votePath } from "#src/vote-model/vote-path.ts";

// First, so the version is known even if the page then fails.
logVersion();

const input = requireElement("electorate-select", HTMLInputElement);
const list = requireElement("electorate-list", HTMLUListElement);
const picker = requireElement("electorate-picker", HTMLDivElement);
const ballotSection = requireElement("ballot", HTMLElement);
const ballotHeading = requireElement("ballot-heading", HTMLHeadingElement);
const ballotPickerSlot = requireElement("ballot-picker-slot", HTMLDivElement);
const resultSection = requireElement("result", HTMLElement);
const resultHeading = requireElement("result-heading", HTMLHeadingElement);
const resultPickerSlot = requireElement("result-picker-slot", HTMLDivElement);

const electorates = loadElectorates();
const bySlug = new Map(
  electorates.map((electorate: Electorate): [string, Electorate] => [electorate.slug, electorate]),
);

const ballot = new ShownBallot();

const ballotView = mountBallotView(
  {
    prompt: requireElement("ballot-prompt", HTMLParagraphElement),
    filled: requireElement("ballot-filled", HTMLDivElement),
    total: requireElement("ballot-total", HTMLElement),
    list: requireElement("ballot-rows", HTMLOListElement),
    status: requireElement("ballot-status", HTMLParagraphElement),
    undo: requireElement("btn-undo", HTMLButtonElement),
    reset: requireElement("btn-reset", HTMLButtonElement),
    vote: requireElement("btn-vote", HTMLButtonElement),
  },
  {
    onPlace: (name: string): void => ballotView.show(ballot.place(name).state, name),
    onUndo: (): void => ballotView.show(ballot.undo().state),
    onReset: (): void => ballotView.show(ballot.reset().state),
    onVote: (): void => showResult(ballot.current),
  },
);

const resultView = mountResultView(
  {
    headline: requireElement("result-headline", HTMLParagraphElement),
    firstChoice: requireElement("result-first-choice", HTMLParagraphElement),
    neverNeeded: requireElement("result-never-needed", HTMLParagraphElement),
    path: requireElement("result-path", HTMLOListElement),
    change: requireElement("btn-change", HTMLButtonElement),
    startAgain: requireElement("btn-start-again", HTMLButtonElement),
  },
  {
    onChange: (): void => showBallot(),
    onStartAgain: (): void => {
      ballotView.show(ballot.reset().state);
      showBallot();
    },
  },
);

const votingAnimation = mountVotingAnimation({
  ballot: ballotSection,
  paper: requireElement("ballot-paper", HTMLDivElement),
  result: resultSection,
});

/**
 * Swaps the ballot for the result or back. The one picker moves with the visitor, so it always
 * shows the same choice, and focus goes to the heading of what is now shown, from the top.
 */
function swap(shown: HTMLElement, hidden: HTMLElement, pickerSlot: HTMLElement, heading: HTMLElement): void {
  pickerSlot.append(picker);
  hidden.hidden = true;
  shown.hidden = false;
  heading.focus({ preventScroll: true });
  scrollTo(0, 0);
}

/** Back to the paper, however it now stands. */
function showBallot(): void {
  swap(ballotSection, resultSection, ballotPickerSlot, ballotHeading);
}

/** Follows the ballot through the count, posts it, then shows the path it took. */
function showResult({ electorate, state }: Filling): void {
  resultView.show(votePath(electorate, electorateStages(electorate, PARTY_DICTIONARY), state.numbered));
  votingAnimation.play((): void => swap(resultSection, ballotSection, resultPickerSlot, resultHeading));
}

mountSearchPicker({
  input,
  list,
  options: electorates.map(({ slug, electorate }: Electorate): PickerOption => ({ value: slug, label: electorate })),
  value: null,
  onPick: (slug: string): void => {
    const picked = bySlug.get(slug);
    if (!picked) throw new Error(`No electorate "${slug}"`);
    ballotView.open(picked);
    ballotView.show(ballot.open(picked).state);
    // Choosing from the result goes back to a ballot, so focus has to follow.
    if (ballotSection.hidden) showBallot();
  },
});
