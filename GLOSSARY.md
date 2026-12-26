# GLOSSARY.md

Domain terms for the **mctipper/vec-election** project (the 2026 Victorian Election preference-flow data and dashboard effort).

| Term | Definition |
| --- | --- |
| Electorate (lower house) | One of the Victorian lower house's electoral divisions. |
| Total votes | The sum of all valid votes cast in an electorate. |
| Preference | A candidate's second-place (or later) votes in a round; the votes that move between rounds. |
| Preference flow | The movement of votes from one candidate's primary position to another candidate's preference position. |
| Primary vs preference | The split between votes that chose a candidate as their first preference and votes that land on them through preferences. |
| Sankey diagram | A flow diagram showing primary-vote and preference-vote splits per round and receiver. |
| Two-Candidate-Preferred (2CP) | The final head-to-head comparison between the last two remaining candidates, showing the flow of preferences between them. Not the same as Two-Party-Preferred (2PP). |
| Eliminated | Out of the count for holding the fewest votes; the candidate's ballots then move to their next preferences. Not "excluded" or "knocked out". |
| Ballot | One voter's numbering of every candidate in an electorate, from 1 up. Not "vote card" or "voting card". |
| Vote path | The candidates who hold a ballot in turn as others are eliminated, from its number 1 to one of the final two. |
| Party | A label under which candidates stood, as recorded by the VEC. Each has one name and one abbreviation. |
| Party group | The unit used for state-wide comparison: a party that won at least 2% of the state-wide primary vote, Independents, or OTH. Liberal and Nationals are always separate groups. |
| OTH (Other Parties) | The party group for every party below 2% of the state-wide primary vote. Its members are still shown individually within an electorate. |
| Independents (IND) | Candidates who stood without a party. Grouped for display only; they are not a party, so their combined preferences are not evidence of party behaviour. |

## Project vocabulary

- **Data collection**: code that downloads or scrapes the VEC's election data (raw) from the official source.
- **Dashboarding**: interactive dashboards (Vite + TypeScript) that present the data, also publishable to GitHub Pages via GitHub Actions.
- **AFK agent**: an agent-driven resolution (no human in the loop); a ticket with the `ready-for-agent` triage label.
- **HITL**: human-in-the-loop ticket; worked with a human who speaks for themselves.
- **Grilling**: conversation. The default case. Always call the Skill tool twice, for "grilling" and "domain-modeling".
- **Prototype**: design or behaviour sketch; call the Skill tool with "prototype".
- **Task**: manual work that must happen before a decision can be made: nothing to decide, prototype, or research, but the discussion is blocked until it's done. Signing up for a service so its API can be judged, provisioning access, moving data so its shape can be seen. This is the one type that earns its place by unblocking a decision, not by delivering the destination. The agent drives it alone where it can (AFK); otherwise it hands the human a precise checklist (HITL). Resolved when the work is done; the answer records what was done and any resulting facts (credentials location, new URLs, row counts) later tickets depend on.
