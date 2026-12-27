# Build the World Cup report

**Nobody has clicked through this guide yet.** It was written from Microsoft's documentation in December 2026, when the November 2026 version of Power BI Desktop was current. A menu or button may have a slightly different name on your screen. The expected numbers were calculated from the CSV files. They were not read from Power BI.

This guide is for [issue #7](https://github.com/ivan-chongmx/AirBI/issues/7). Allow 4 to 6 hours. Stop at each **Check** and compare the numbers before you go on.

## Names the web page depends on

The web page looks for these exact names. Copy the spelling and capitals.

| What | Exact value |
|---|---|
| Table and column for the team filter | Table `Teams`, column `Team` |
| Page order | 1. `Overview`, 2. `Team record`, 3. `Goals` |
| Workspace | `AirBI` |
| Page size | 16:9, 1280 by 720 |
| Main chart on every page | Horizontal 24, Vertical 144, Width 880, Height 495 |

The main chart has the same place and size on every page because the web page zooms in on that rectangle. Finish the zoom test in issue #5 first. If it shows that another size works better, use that size on all three pages.

## 1. Start the file

1. Get the latest `main` branch after the data pull request is merged. Check that `C:\Projects\AirBI\data` contains `Teams.csv`, `TeamMatches.csv` and `Goals.csv`.
2. Open Power BI Desktop and create a blank report.
3. Select **File** > **Options and settings** > **Options**.
4. Under **Current File**, select **Data Load**. Under **Time intelligence**, clear **Auto date/time**. Select **OK**.

Auto date/time makes a hidden calendar table for every date column. This report groups by tournament, so those tables would only add files to Git.

## 2. Import the three files

1. On the **Home** ribbon, select **Get data** > **Text/CSV**.
2. Open `C:\Projects\AirBI\data\Teams.csv`.
3. In the preview, check that **File Origin** is `65001: Unicode (UTF-8)` and **Delimiter** is **Comma**. Look for `Curaçao` in the list. If the `ç` is garbled, change **File Origin** to `65001: Unicode (UTF-8)`.
4. Select **Transform Data**. The Power Query Editor opens. This is where you set what kind of value each column holds.
5. In the Power Query Editor, select **Home** > **New Source** > **Text/CSV** and add `TeamMatches.csv`. Do the same for `Goals.csv`.
6. Check the names in the **Queries** list on the left. They must be `Teams`, `TeamMatches` and `Goals`. To rename one, right-click it and select **Rename**.
7. If the first row of a table holds the column names, select **Home** > **Use First Row as Headers**.

### Set the column types

Select a table in the **Queries** list. Select the small icon to the left of a column's name and choose the type below. If Power BI asks whether to replace the current step, select **Replace current**.

| Table | Text | Whole number | Date | True/False |
|---|---|---|---|---|
| `Teams` | Team | StepOrder | | IsWinner |
| `TeamMatches` | MatchId, Tournament, Team, Opponent, Result, Shootout | GoalsFor, GoalsAgainst | Date | |
| `Goals` | MatchId, Tournament, Team, Opponent, Scorer, MinuteBand | Minute, MinuteBandOrder | | OwnGoal, Penalty |

`Tournament` is a year such as `2022`. Power BI will guess that it is a number. Set it to **Text** so that Power BI treats it as a label and never adds years together.

`StepOrder` is blank for teams that haven't won the World Cup. Power BI shows those blanks as `null`.

Select **Home** > **Close & Apply** and wait for the load to finish.

### Save now

1. Create the folder `C:\Projects\AirBI\report`.
2. Select **File** > **Save as** and browse to that folder.
3. Set **Save as type** to **Power BI project files (*.pbip)**. Name the file `AirBI` and save it.

You should see `AirBI.pbip`, `AirBI.Report` and `AirBI.SemanticModel` in the folder. A project saves the report as text files, so Git can show what changed. Press Ctrl+S after each section from here on.

**Check.** Select **Table view** on the left. Select each table and read the row count at the bottom.

| Table | Rows |
|---|---|
| Teams | 86 |
| TeamMatches | 2,136 |
| Goals | 3,028 |

## 3. Link the tables

A relationship lets one table filter another. `Teams` has one row for each team. Choosing a team there will filter the matches and the goals together.

1. On the **Modeling** ribbon, select **Manage relationships**.
2. Power BI may have made some links already. Keep the two in the table below. Delete any other link.
3. To add a missing one, select **New** or **New relationship**. Choose the tables and select the `Team` column in both. Set the options below and save.

| From | To | Cardinality | Cross-filter direction | Active |
|---|---|---|---|---|
| `Teams`, column `Team` | `TeamMatches`, column `Team` | One to many (1:*) | Single | Yes |
| `Teams`, column `Team` | `Goals`, column `Team` | One to many (1:*) | Single | Yes |

Power BI may show the same link the other way round, as **Many to one (\*:1)** from `TeamMatches` to `Teams`. That is the same relationship.

**Single** means the filter goes from `Teams` to the other table and never back.

**Check.** Select **Model view** on the left. You should see two lines. Both start at `Teams`, with `1` at the `Teams` end and `*` at the other end. No line joins `TeamMatches` to `Goals`.

## 4. Put the minute bands in order

`MinuteBand` holds labels such as `16 to 30`. Labels sort by alphabet, which would put `106 to 120` straight after `1 to 15`.

1. Select **Report view** on the left.
2. In the **Data** pane on the right, open `Goals` and select the name `MinuteBand`. Don't tick its box.
3. On the **Column tools** ribbon, select **Sort by column** > **MinuteBandOrder**.

## 5. Write the measures

A measure is a formula that Power BI works out again for every bar, card and filter. The formula language is called DAX.

For each measure:

1. In the **Data** pane, select the table named in the heading below.
2. On the **Home** ribbon, select **New measure**.
3. Replace all the text in the formula bar with the formula. Press Enter.

To set the number of decimals, select the measure and use the **Measure tools** ribbon.

### In the TeamMatches table

```dax
Matches = DISTINCTCOUNT(TeamMatches[MatchId])
```

This counts matches. Every match has two rows, one for each team. `DISTINCTCOUNT` counts each different `MatchId` once, so a match isn't counted twice.

```dax
Goals Scored = SUM(TeamMatches[GoalsFor])
```

This adds the goals each team scored. With no team chosen, the two rows of a match give all its goals. With a team chosen, only that team's goals are added.

```dax
Goals per Match = DIVIDE([Goals Scored], [Matches])
```

This divides one measure by the other. `DIVIDE` returns a blank instead of an error when there are no matches. Set it to 2 decimal places.

```dax
Wins = CALCULATE([Matches], TeamMatches[Result] = "Win")
```

```dax
Draws = CALCULATE([Matches], TeamMatches[Result] = "Draw")
```

```dax
Losses = CALCULATE([Matches], TeamMatches[Result] = "Loss")
```

`CALCULATE` works out a measure again with an extra filter. Here it counts matches, using only the rows with that result.

These three make most sense with a team chosen. With no team, every match that someone won has one winning row and one losing row. `Wins` and `Losses` are then the same number, and adding all three counts those matches twice.

```dax
Shootouts Won = CALCULATE([Matches], TeamMatches[Shootout] = "Won")
```

A match decided by a penalty shootout counts as a draw in this data. This measure shows how many of those draws the team then won on penalties.

### In the Goals table

```dax
All Goals = COUNTROWS(Goals)
```

This counts rows, and each row is one goal. Own goals are included, for the team that gained them.

```dax
Player Goals = CALCULATE(COUNTROWS(Goals), Goals[OwnGoal] = FALSE())
```

This counts goals without own goals. Use it for top scorers, so that a player gets no credit for scoring against their own team.

### In the Teams table

```dax
Chosen Team = SELECTEDVALUE(Teams[Team], "All teams")
```

`SELECTEDVALUE` returns the team's name when exactly one team is chosen. Otherwise it returns the text `All teams`.

## 6. Build the Overview page

To place anything exactly, select it. In the **Visualizations** pane, select **Format visual** > **General** > **Properties**. Type the numbers under **Size** and **Position**. If **Lock aspect ratio** is on, turn it off first.

1. Right-click the page tab at the bottom and select **Rename page**. Type `Overview`.
2. Click an empty part of the page. In the **Visualizations** pane, select **Format page** > **Canvas settings**. Check that the type is **16:9** and the size is 1280 by 720.

### Team name

1. Click an empty part of the page. Select the **Card** visual in the **Visualizations** pane.
2. Drag `Chosen Team` into **Values**.
3. Set Horizontal 24, Vertical 24, Width 1232, Height 96.

### Main chart

1. Click an empty part of the page. Select **Line and clustered column chart**.
2. Drag `Tournament` from the `TeamMatches` table into **X-axis**.
3. Drag `Matches` and `Goals Scored` into **Column y-axis**.
4. Drag `Goals per Match` into **Line y-axis**. The line gets its own scale on the right, because its values are much smaller.
5. Select **More options** (...) on the chart. Select **Sort axis** > **Tournament**, then **Sort axis** > **Sort ascending**.
6. Set Horizontal 24, Vertical 144, Width 880, Height 495.
7. Under **Format visual** > **General** > **Title**, type `Matches, goals and goals per match by tournament`.

### Totals

1. Click an empty part of the page. Select the **Card** visual.
2. Drag `Matches`, `Goals Scored` and `Goals per Match` into **Values**.
3. Set Horizontal 920, Vertical 144, Width 336, Height 495.
4. Under **Format visual** > **Visual** > **Multi-card layout**, stack the three values from top to bottom.
5. Under **Format visual** > **Visual** > **Callout values** > **Values**, set **Display units** to **None**. Otherwise 3,028 appears as 3K.

### Source line

1. On the **Insert** ribbon, select **Text box**.
2. Type `Source: martj42/international_results, CC0. Shootouts count as draws.`
3. Set Horizontal 24, Vertical 656, Width 1232, Height 40.

**Check.**

| | Matches | Goals Scored | Goals per Match |
|---|---|---|---|
| All tournaments | 1,068 | 3,028 | 2.84 |
| 1930 | 18 | 70 | 3.89 |
| 1954 | 26 | 140 | 5.38 |
| 2026 | 104 | 308 | 2.96 |

The chart should have 23 tournaments. If Matches shows 2,136, the formula is counting rows instead of different matches.

## 7. Build the Team record page

Copying the page keeps every position the same.

1. Right-click the `Overview` tab and select **Duplicate page**. Rename the copy `Team record`.
2. Select the main chart. In the **Visualizations** pane, select **Stacked column chart**.
3. Keep `Tournament` in **X-axis**. Remove everything from **Y-axis**, then add `Wins`, `Draws` and `Losses` in that order.
4. Change the title to `Wins, draws and losses by tournament`.
5. Check that the chart still sorts by `Tournament`, ascending, and is still at 24, 144, 880 by 495.
6. Select the totals card. Remove its three values and add `Wins`, `Draws`, `Losses` and `Shootouts Won`.

**Check with no team chosen.** Wins 830, Draws 238, Losses 830, Shootouts Won 39. Wins plus Draws is 1,068, the number of matches.

## 8. Build the Goals page

1. Duplicate `Team record` and rename the copy `Goals`.
2. Delete the main chart and the totals card. Keep the team name and the source line.

### Main chart, top scorers

1. Click an empty part of the page. Select **Clustered bar chart**.
2. Drag `Scorer` into **Y-axis** and `Player Goals` into **X-axis**.
3. Keep the chart selected. In the **Filters** pane, open `Scorer` under **Filters on this visual**.
4. Set **Filter type** to **Top N**. Set **Show items** to **Top** and `10`. Drag `Player Goals` into **By value**. Select **Apply filter**.
5. Select **More options** (...) > **Sort axis** > **Player Goals**, then **Sort descending**.
6. Under **Format visual** > **Visual**, turn on **Data labels**.
7. Set the title to `Top scorers`.
8. Set Horizontal 24, Vertical 144, Width 880, Height 495.

Players who tie for tenth place all appear, so the chart can have more than 10 bars.

### Smaller chart, minutes

1. Click an empty part of the page. Select **Clustered bar chart**.
2. Drag `MinuteBand` into **Y-axis** and `All Goals` into **X-axis**.
3. Select **More options** (...) > **Sort axis** > **MinuteBand**, then **Sort ascending**. `1 to 15` should be at the top.
4. Turn on **Data labels** and set the title to `Goals by minute`.
5. Set Horizontal 920, Vertical 144, Width 336, Height 495.

The source records stoppage time goals as minute 45 or 90. That is part of the reason why `76 to 90` is so high. The last two bands are extra time, which most matches don't have.

**Check with no team chosen.**

| Scorer | Player Goals |
|---|---|
| Kylian Mbappé | 22 |
| Lionel Messi | 21 |
| Miroslav Klose | 16 |
| Ronaldo | 15 |
| Gerd Müller | 14 |
| Harry Kane | 14 |
| Just Fontaine | 13 |
| Pelé | 12 |

The chart has 11 bars because three players tie for ninth place with 11 goals.

| Minutes | All Goals |
|---|---|
| 1 to 15 | 388 |
| 16 to 30 | 422 |
| 31 to 45 | 461 |
| 46 to 60 | 493 |
| 61 to 75 | 525 |
| 76 to 90 | 660 |
| 91 to 105 | 37 |
| 106 to 120 | 42 |

The bands add up to 3,028, the same as Goals Scored on the Overview page.

## 9. Test one team on all three pages

1. In the **Data** pane, open the `Teams` table. Drag `Team` to **Filters on all pages** in the **Filters** pane.
2. Tick **Argentina**.
3. Open each page. The team name at the top should say `Argentina`.

**Check.**

| Page | Argentina |
|---|---|
| Overview | Matches 96, Goals Scored 171, Goals per Match 1.78 |
| Overview, 2022 | Matches 7, Goals Scored 15, Goals per Match 2.14 |
| Team record | Wins 54, Draws 17, Losses 25, Shootouts Won 6 |
| Team record, 2022 | Wins 4, Draws 2, Losses 1 |
| Goals, top scorers | Lionel Messi 21, Gabriel Batistuta 10, Guillermo Stábile 8, Diego Maradona 8 |
| Goals, minutes | `76 to 90` is the highest, with 38 |

Argentina won the 2022 final on penalties, so that match is one of the two draws.

If a page doesn't change, check the relationships in section 3. Also check that the filter uses `Team` from `Teams`, and not from another table.

Now remove `Team` from **Filters on all pages**. The web page adds its own team filter. A team saved in the report, or a team slicer on a page, could combine with it and leave the page empty.

## 10. Save and check what Git sees

1. Check that the page tabs read `Overview`, `Team record`, `Goals` from left to right. Drag a tab to move it.
2. Open the `Overview` page and press Ctrl+S. The report opens on the page that was open when you saved.
3. In a terminal in `C:\Projects\AirBI`, run `git status --short --untracked-files=all report`.

The list should include files from `report/AirBI.Report` and `report/AirBI.SemanticModel`. It must not include `localSettings.json` or `cache.abf`. The repo's `.gitignore` leaves out both. The first holds settings for your computer and the second holds a copy of the data.

The project files contain the path `C:\Projects\AirBI\data`. Someone with the repo in another folder must change it under **Transform data** > **Data source settings**.

## 11. Publish

1. On the **Home** ribbon, select **Publish**. Save if it asks.
2. Sign in with your Power BI account if it asks.
3. Select the workspace `AirBI`, then **Select**.
4. When it finishes, select the link to open the report in your browser.
5. Check that the Overview page shows 1,068 matches and 3,028 goals, and that all three pages are in order.

Publishing again with the same name replaces the published report. If your test report is also named `AirBI`, rename this project before you publish.

The address of the open report contains `/groups/`, then the workspace ID, then `/reports/`, then the report ID. The web page needs both IDs to show this report. They go in the ignored `.env` file and never in Git.

## Microsoft pages used

- [Text/CSV connector](https://learn.microsoft.com/en-us/power-query/connectors/text-csv)
- [Create and manage relationships](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-create-and-manage-relationships)
- [Auto date/time](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-auto-date-time)
- [Create measures](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-tutorial-create-measures)
- [Sort one column by another](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-sort-by-column)
- [Card visual](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-card)
- [Combo chart](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-combo-chart)
- [Size and position settings](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-format-pane-overview)
- [Report filters](https://learn.microsoft.com/en-us/power-bi/create-reports/power-bi-report-add-filter)
- [Power BI projects](https://learn.microsoft.com/en-us/power-bi/developer/projects/projects-overview)
- [Publish from Power BI Desktop](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-upload-desktop-files)
