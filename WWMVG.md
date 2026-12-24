# v1.1.0

New feature

- Where would my vote go? (WWMVG)

This is a new page, a third page, where you enter an electorate (can re-use the existing dropdown). It then generates a vote card (the nominees are listed in the same order in the data as per the voting card).

You enter your votes by clicking on square next to a name 1 to N (must fill out all numbers). Can 'undo' by back tracking one at a time or 'Reset' back to blank.
Do some research to see how these look, and do a similar-but-not-exact mockup of said form, make it presentable on both desktop and mobile though.
When done you 'Submit Vote'.
It then provides a sankey-like graphic of how your vote progressed through the actual proceedings that occuring on election day, and which vote number of yours ended up counting towards the 2PP.
It doesnt add a number to tallys or anything, assumes that 'how the vote was cast on the day'.
Enteries are not cached for future sessions.
Put in a blurb that literally nothing from this page is stored externall or transmitted in any way shape or form. Data may be cached locally just to allow easy 'undo' while filling out the form etc...

# Wayfinder Outcome

A spec of this feature to be implemented.
Do not commit this WWMVG.md, move it into .scratch/vec-election/orig when done

# Git Branch

feat/wwmvg-page

You are permitted to create this branch and commit and push to it as needed.

# Version

This new feature will consistute v1.1.0 of the app when complete.
