"""Run with: python -m unittest discover data"""
import copy
import csv
import unittest

import prepare

RESULTS = [
    dict(date="1930-07-16", home_team="Chile", away_team="Mexico", home_score="3", away_score="0", tournament="FIFA World Cup"),
    dict(date="2022-12-18", home_team="Argentina", away_team="France", home_score="3", away_score="3", tournament="FIFA World Cup"),
    dict(date="2022-12-18", home_team="Chile", away_team="Mexico", home_score="9", away_score="9", tournament="Friendly"),
]
GOAL = dict(date="1930-07-16", home_team="Chile", away_team="Mexico", penalty="FALSE", own_goal="FALSE")
GOALS = [
    GOAL | dict(team="Chile", scorer="Carlos Vidal", minute="3"),
    GOAL | dict(team="Chile", scorer="Manuel Rosas", minute="52", own_goal="TRUE"),
    GOAL | dict(team="Chile", scorer="Carlos Vidal", minute="65"),
]
SHOOTOUTS = [dict(date="2022-12-18", home_team="Argentina", away_team="France", winner="Argentina")]


def read(name):
    with open(prepare.HERE / f"{name}.csv", encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file))


class Build(unittest.TestCase):
    def setUp(self):
        self.teams, self.matches, self.goals = prepare.build(RESULTS, GOALS, SHOOTOUTS)

    def test_each_match_appears_once_per_team_with_one_id(self):
        self.assertEqual(
            [(m["MatchId"], m["Team"], m["GoalsFor"], m["Result"]) for m in self.matches[:2]],
            [("1930-07-16 Chile v Mexico", "Chile", 3, "Win"), ("1930-07-16 Chile v Mexico", "Mexico", 0, "Loss")],
        )
        self.assertEqual(len(self.matches), 4)

    def test_shootout_is_a_draw_and_keeps_its_winner(self):
        self.assertEqual(
            [(m["Team"], m["Result"], m["Shootout"]) for m in self.matches[2:]],
            [("Argentina", "Draw", "Won"), ("France", "Draw", "Lost")],
        )

    def test_own_goal_credits_the_other_team_and_is_marked(self):
        own_goal = self.goals[1]
        self.assertEqual((own_goal["Team"], own_goal["Scorer"], own_goal["OwnGoal"]), ("Chile", "Manuel Rosas", "TRUE"))

    def test_minute_bands(self):
        bands = [prepare.minute_band(m) for m in (1, 15, 16, 45, 46, 90, 91, 120)]
        self.assertEqual(bands, [
            ("1 to 15", 1), ("1 to 15", 1), ("16 to 30", 16), ("31 to 45", 31),
            ("46 to 60", 46), ("76 to 90", 76), ("91 to 105", 91), ("106 to 120", 106),
        ])


class SavedFiles(unittest.TestCase):
    """Facts known from outside the dataset, checked in the committed files."""

    def test_known_results(self):
        rows = {(m["MatchId"], m["Team"]): m for m in read("TeamMatches")}
        semi_final = rows["2014-07-08 Brazil v Germany", "Germany"]
        self.assertEqual((semi_final["GoalsFor"], semi_final["GoalsAgainst"], semi_final["Result"]), ("7", "1", "Win"))
        final = rows["2022-12-18 Argentina v France", "Argentina"]
        self.assertEqual((final["Result"], final["Shootout"]), ("Draw", "Won"))

    def test_known_scorers(self):
        scored = [g["Scorer"] for g in read("Goals") if g["OwnGoal"] == "FALSE"]
        self.assertEqual((scored.count("Miroslav Klose"), scored.count("Gerd Müller")), (16, 14))
        self.assertEqual((scored.count("Pelé"), scored.count("Leônidas da Silva"), scored.count("Leônidas")), (12, 8, 0))

    def test_step_order(self):
        winners = sorted((t for t in read("Teams") if t["IsWinner"] == "TRUE"), key=lambda t: int(t["StepOrder"]))
        self.assertEqual(
            [t["Team"] for t in winners],
            ["Brazil", "Germany", "Italy", "Argentina", "France", "Uruguay", "Spain", "England"],
        )


class Checks(unittest.TestCase):
    def test_bad_data_stops_the_command(self):
        good = [read("Teams"), read("TeamMatches"), read("Goals")]
        prepare.check(*good)
        breaks = {
            "missing goal": lambda t, m, g: g.pop(),
            "goal credited to the wrong team": lambda t, m, g: g[0].update(Team=g[0]["Opponent"], Opponent=g[0]["Team"]),
            "missing 2026 match": lambda t, m, g: m.__delitem__(slice(-2, None)),
            "missing tournament": lambda t, m, g: m.__delitem__(slice(0, 36)),
            "same match twice": lambda t, m, g: m.extend(m[:2]),
            "missing team": lambda t, m, g: t.pop(),
            "team twice": lambda t, m, g: t.append(t[0]),
            "impossible minute": lambda t, m, g: g[0].update(Minute="121"),
        }
        for name, damage in breaks.items():
            with self.subTest(name), self.assertRaises(SystemExit):
                bad = copy.deepcopy(good)
                damage(*bad)
                prepare.check(*bad)


if __name__ == "__main__":
    unittest.main()
