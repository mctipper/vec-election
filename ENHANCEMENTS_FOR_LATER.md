# Dashboard ideas

- Build a dictionary/map of all parties and abbreviations, which belong to "OTH" and which do not.
- Donkey vote analysis. Get the data for each electorates voting card, and count how many followed slot 1-n perfectly. Do this for entire-state and per electorate, rank electorates by most donkey votes.
  - links to districts in https://www.vec.vic.gov.au/
  electoral-boundaries/state-districts
  - link within each district page to the list of candidates like next dp
  - then candidates listed as a table in https://www.vec.vic.gov.au/electoral-boundaries/state-districts/albert-park-district/nominations
  - the table in the nominations page has the ordering of the voting card
  - a donkey vote is when 1-N is in the same exact order as per the card
  - as eliminated nominees will prevent discovery of a full donkey vote, can determine a 'potential donkey vote' if the vote matches 1, 2, 3 for the first three nominees is enough evidence, iif subsequent votes continue that is, but if the final nominee of the donkey vote sequence is eliminated after 3 or more: thats enough evidence (but still recorded as 'potential donkey vote'). If full 1-N is indeed found, call that a 'full donkey vote'
- Sankey updates
  - Sankey to show difference between primary and preferences absorbed in the bars for each
  - Snakey to show total and % of votes into each recepient
  - Sankey make the gaps equal, so that the total height remains consistent OR eliminate the gaps entirely
  - Make sankey flow change colour from source party colour to receiving party colour
  - Sankey for each party and their preferences. A separate 'overall' sankey (one the state-wide page), with dropdown for a party to select and it shows where all their preferences went too.
- Layout
  - Hexagon placement as per victorian shape. Change hexagon appearance.
  - Increase size of the 2PP arch thing, and a 50% indicator.
  - Change map and chamber baesd on primary-only boolean selected
  - Include total seats table, along with +/- if primary-only was selected
  - Preference preferences toggle btwn count and %
  - Remove To \ From from the cross-section, replace with a down arrow or something. Or maybe single sankey per party? The 4 majors and then minors can be added (or combined).
  - Single item per line rendering, so that focus is on one aspect of analysis. Redesign basically, and also incporrate mobile
  - Make the layout more veritcal and singular. With key points being raised per visualisation, emphasis on how preferences changed things
  - Difference of primary vote % lead vs % lead after preferences