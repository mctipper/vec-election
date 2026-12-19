# VEC Election

For the 2026 Victorian Election.

Code to get data off the internet regarding each lower house electorate, total votes and preference flows for each.
Scrape or collect the data from official source (maybe from VEC XML or scrape the websites?)

Will need some research on how to get this data, probs best to store as raw and read as raw also? maybe convert into json for ease of use actually.


# Idea Ramblings for project

VEC preference Distribution dashboarding

Party A -> Party B Avg, Party C Avg etc preference flow overall for the whole state.

Key focus on One Nation in and out. Primary vs Prefs. Primary rank vs eventual rank.

% of resulting vote from primary vs pref

One Nation prefs from and too

Greens pref from and too

Actually any party from and too, filterable but also overall highlights of key findings.

By electorate view- sankey diagram. Each round vertical, bar by colour- flow into by receiver colour.
Bar of primary vote and preference vote split.
Primary table and 2PP split.

Web page with key findings, along with "indv party" from a dropdown (and "compared too" also).

Individual electorate pages also.


# Architecture

TS 7.
Data collection code that runs and downloads / gets all the data required.

Vite + TS.
Interactive dashboards that present the data, publishable to github pages also via github actions pushing to main.

nvm 26


# TS

Strongly typed. Never use 'any', never use 'var' always use the explicit type. Alias' from imports not relatime paths.