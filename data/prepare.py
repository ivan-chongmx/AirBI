"""Download the match dataset, keep the World Cup, check it and write three CSV files for Power BI.

Run with: python data/prepare.py
"""
import csv
import io
import urllib.request
from collections import Counter
from pathlib import Path

HERE = Path(__file__).parent
# Pinned so that every run gives the same files. Update it on purpose, then run the checks.
COMMIT = "ca84241bb3eed854a1956a2fab442fe4daad40dd"
SOURCE = f"https://raw.githubusercontent.com/martj42/international_results/{COMMIT}/"
WINNERS = ["Brazil", "Germany", "Italy", "Argentina", "France", "Uruguay", "Spain", "England"]
# The source has these two wrong. data/README.md says how we know.
SCORER_FIXES = {
    ("1958-06-24", "Didi", "52"): "Pelé",
    ("1934-05-27", "Leônidas", "55"): "Leônidas da Silva",
}


def download(name):
    with urllib.request.urlopen(f"{SOURCE}{name}.csv", timeout=60) as response:
        return list(csv.DictReader(io.StringIO(response.read().decode("utf-8"))))


def key(row):
    return row["date"], row["home_team"], row["away_team"]


def match_id(row):
    return f"{row['date']} {row['home_team']} v {row['away_team']}"


def minute_band(minute):
    start = (minute - 1) // 15 * 15 + 1
    return f"{start} to {start + 14}", start


def build(results, goalscorers, shootouts):
    results = [r for r in results if r["tournament"] == "FIFA World Cup"]
    played = {key(r) for r in results}
    shootout_winner = {key(s): s["winner"] for s in shootouts}

    matches = []
    for r in results:
        home = (r["home_team"], int(r["home_score"]))
        away = (r["away_team"], int(r["away_score"]))
        winner = shootout_winner.get(key(r))
        for (team, scored), (opponent, conceded) in ((home, away), (away, home)):
            matches.append({
                "MatchId": match_id(r),
                "Tournament": r["date"][:4],
                "Date": r["date"],
                "Team": team,
                "Opponent": opponent,
                "GoalsFor": scored,
                "GoalsAgainst": conceded,
                "Result": "Win" if scored > conceded else "Loss" if scored < conceded else "Draw",
                "Shootout": "" if winner is None else "Won" if winner == team else "Lost",
            })

    goals = [{
        "MatchId": match_id(g),
        "Tournament": g["date"][:4],
        # The source already credits an own goal to the team that gained it.
        "Team": g["team"],
        "Opponent": g["away_team"] if g["team"] == g["home_team"] else g["home_team"],
        "Scorer": SCORER_FIXES.get((g["date"], g["scorer"], g["minute"]), g["scorer"]),
        "Minute": int(g["minute"]),
        "MinuteBand": minute_band(int(g["minute"]))[0],
        "MinuteBandOrder": minute_band(int(g["minute"]))[1],
        "OwnGoal": g["own_goal"],
        "Penalty": g["penalty"],
    } for g in goalscorers if key(g) in played]

    teams = [{
        "Team": team,
        "IsWinner": "TRUE" if team in WINNERS else "FALSE",
        "StepOrder": WINNERS.index(team) + 1 if team in WINNERS else "",
    } for team in sorted({m["Team"] for m in matches})]
    return teams, matches, goals


def check(teams, matches, goals):
    def require(ok, message):
        if not ok:
            raise SystemExit(f"Check failed: {message}. No files were written.")

    tournaments = {m["Tournament"] for m in matches}
    require(len(tournaments) == 23, f"expected 23 tournaments, found {len(tournaments)}")
    in_2026 = {m["MatchId"] for m in matches if m["Tournament"] == "2026"}
    require(len(in_2026) == 104, f"expected 104 matches in 2026, found {len(in_2026)}")

    rows = {(m["MatchId"], m["Team"]): m for m in matches}
    require(len(rows) == len(matches), "a team appears twice in one match")
    for m in matches:
        other = rows.get((m["MatchId"], m["Opponent"]))
        require(other and other["GoalsFor"] == m["GoalsAgainst"], f"the two rows of {m['MatchId']} disagree")
        outcomes = {m["Shootout"], other["Shootout"]}
        require(outcomes == {""} or (outcomes == {"Won", "Lost"} and m["Result"] == "Draw"),
                f"the shootout in {m['MatchId']} doesn't fit the score")

    # Checking each team in each match also proves that every tournament's total matches.
    goal_rows = Counter((g["MatchId"], g["Team"]) for g in goals)
    require(goal_rows.keys() <= rows.keys(), "a goal belongs to no known match and team")
    for row_key, m in rows.items():
        require(goal_rows[row_key] == int(m["GoalsFor"]), f"goal rows don't match the score for {row_key}")
    for g in goals:
        require(g["Scorer"] not in ("", "NA"), f"a goal in {g['MatchId']} has no scorer")
        require(1 <= int(g["Minute"]) <= 120, f"a goal in {g['MatchId']} has minute {g['Minute']}")
        require({g["OwnGoal"], g["Penalty"]} <= {"TRUE", "FALSE"}, f"a goal in {g['MatchId']} has a bad flag")

    names = [t["Team"] for t in teams]
    require(len(set(names)) == len(names), "a team is listed twice")
    require(set(names) == {m["Team"] for m in matches}, "the team list doesn't match the matches")
    steps = sorted((int(t["StepOrder"]), t["Team"]) for t in teams if t["IsWinner"] == "TRUE")
    require(steps == list(enumerate(WINNERS, 1)), "the eight winners are wrong or out of order")


def write(name, rows):
    # utf-8-sig adds a marker that tells Power BI and Excel the file is UTF-8.
    with open(HERE / f"{name}.csv", "w", encoding="utf-8-sig", newline="") as file:
        writer = csv.DictWriter(file, rows[0].keys(), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    print(f"{name}.csv: {len(rows)} rows")


def main():
    teams, matches, goals = build(*map(download, ("results", "goalscorers", "shootouts")))
    check(teams, matches, goals)
    write("Teams", teams)
    write("TeamMatches", matches)
    write("Goals", goals)


if __name__ == "__main__":
    main()
