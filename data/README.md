# World Cup data

Three files for Power BI, covering every FIFA World Cup match from 1930 to 2026.

## Source and licence

The source is [martj42/international_results](https://github.com/martj42/international_results) by Mart Jürisoo, released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The script reads commit `ca84241bb3eed854a1956a2fab442fe4daad40dd` from 23 November 2026, so every run gives the same files.

## Run

You need Python 3.9 or later and an internet connection. There is nothing to install.

```
python data/prepare.py
python -m unittest discover data
```

The first command downloads the source, checks it and rewrites the three CSV files. If a check fails, it prints the reason, exits with an error and leaves the old files alone. The second command runs the tests.

The CSV files are in the repo, so Power BI doesn't need Python.

## Files

| File | One row is | Rows |
|---|---|---|
| `Teams.csv` | A team | 86 |
| `TeamMatches.csv` | A team in a match, so each match has two rows | 2,136 |
| `Goals.csv` | A goal | 3,028 |

`Team` in `Teams.csv` links to `Team` in the other two files. `MatchId` is the date and both teams, such as `2022-12-18 Argentina v France`. Count distinct values of `MatchId` to count matches.

`IsWinner` marks the eight countries that have won the World Cup. `StepOrder` is their order for the next team Command. It is blank for every other team.

## Rules

- **Penalty shootouts count as draws.** The score includes extra time and leaves out the shootout. `Result` is `Draw`, and `Shootout` is `Won` or `Lost`. `Shootout` is blank when there was none.
- **Own goals count for the team that gained them.** `Team` is that team and `Opponent` is the scorer's team. `OwnGoal` is `TRUE`, so leave those rows out when you count a player's goals.
- **Stoppage time has no minutes of its own.** The source records a goal at 45+2 as 45 and one at 90+4 as 90. Bands `31 to 45` and `76 to 90` therefore include stoppage time. Minutes 91 to 120 are extra time.
- **Two scorers are corrected.** The source gives Didi the 52nd minute goal in Brazil v France in 1958. It was the first of Pelé's three goals in that match, so he has 12 World Cup goals. The source also lists Leônidas under two names. The script joins them, which gives him 8 goals. Both totals match [Wikipedia's list of top scorers](https://en.wikipedia.org/wiki/List_of_FIFA_World_Cup_top_goalscorers).
- **Assists are left out** because the source doesn't have all of them.

## Team names

The source uses each team's current name for its whole history.

| In the data | Includes |
|---|---|
| Germany | West Germany, 1954 to 1990 |
| German DR | East Germany, 1974 only. It is separate from Germany. |
| Russia | The Soviet Union, 1958 to 1990 |
| Serbia | FR Yugoslavia in 1998, and Serbia and Montenegro in 2006 |
| Yugoslavia | 1930 to 1990. It is separate from Serbia and Croatia. |
| Czechoslovakia | 1934 to 1990. It is separate from Czech Republic and Slovakia. |
| DR Congo | Zaire in 1974 |
