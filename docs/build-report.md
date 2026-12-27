# Build the World Cup report

**Nobody has clicked through this guide yet.** It was written from Microsoft's documentation in December 2026, when the November 2026 version of Power BI Desktop was current. A menu or button may have a slightly different name on your screen. The expected numbers were calculated from the CSV files. They were not read from Power BI.

This guide is for [issue #7](https://github.com/ivan-chongmx/AirBI/issues/7). Allow 2 to 3 hours. Stop at each **Check** and compare the numbers before you go on.

## What you are building

These pictures are mock-ups drawn from the real numbers. They are not Power BI screenshots, so small details such as spacing will differ. The first and third show all teams. The second shows Argentina.

![Mock-up of the Overview page](images/mockup-overview.png)

![Mock-up of the Team record page](images/mockup-team-record.png)

![Mock-up of the Goals page](images/mockup-goals.png)

The colours, fonts, borders and chart settings come from [airbi-theme.json](airbi-theme.json). You import it once in section 6, so you don't format each chart by hand.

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
| `TeamMatches` | MatchId, Team, Opponent, Result, Shootout | Tournament, GoalsFor, GoalsAgainst | Date | |
| `Goals` | MatchId, Team, Opponent, Scorer, MinuteBand | Tournament, Minute, MinuteBandOrder | | OwnGoal, Penalty |

`Tournament` is a year such as `2022`. Keep it as a whole number, so that the small line chart can fit every year without a scroll bar.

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

## 4. Set two column options

`MinuteBand` holds labels such as `16 to 30`. Labels sort by alphabet, which would put `106 to 120` straight after `1 to 15`.

1. Select **Report view** on the left.
2. In the **Data** pane on the right, open `Goals` and select the name `MinuteBand`. Don't tick its box.
3. On the **Column tools** ribbon, select **Sort by column** > **MinuteBandOrder**.
4. Open `TeamMatches` and select the name `Tournament`. On the **Column tools** ribbon, set **Summarization** to **Don't summarize**. This stops Power BI from adding years together.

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

A match decided by a penalty shootout counts as a draw in this data.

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

## 6. Import the theme and build the Overview page

### Theme

1. On the **Design** ribbon, select **Import theme**. In some versions it is on the **View** ribbon, at the bottom of the **Themes** list.
2. Open `C:\Projects\AirBI\docs\airbi-theme.json`. Power BI should say that the import worked, and the page should turn dark.

If Power BI shows an error, copy the message to Claude and don't go on. The rest of the guide relies on this theme.

### Page

To place anything exactly, select it. In the **Visualizations** pane, select **Format visual** > **General** > **Properties**. Type the numbers under **Size** and **Position**. If **Lock aspect ratio** is on, turn it off first.

1. Right-click the page tab at the bottom and select **Rename page**. Type `Overview`.
2. Click an empty part of the page. In the **Visualizations** pane, select **Format page** > **Canvas settings**. Check that the type is **16:9** and the size is 1280 by 720.

### Heading and team name

1. On the **Insert** ribbon, select **Text box**. Type `World Cup 1930 to 2026 | Overview`. Select the text and set its size to 14.
2. Set Horizontal 24, Vertical 20, Width 1232, Height 36.
3. Click an empty part of the page. Select the **Card** visual in the **Visualizations** pane. Drag `Chosen Team` into **Values**.
4. Select **Format visual** > **Visual**. In the **Style** list at the top, choose **Team name**. The name turns amber and its label goes away.
5. Set Horizontal 24, Vertical 60, Width 1232, Height 72.

### Main chart

1. Click an empty part of the page. Select **Clustered column chart**.
2. Drag `Tournament` from the `TeamMatches` table into **X-axis**.
3. Drag `Goals Scored` into **Y-axis**, then `Matches` below it. The first one gets the amber colour.
4. Select **More options** (...) on the chart. Select **Sort axis** > **Tournament**, then **Sort axis** > **Sort ascending**.
5. Set Horizontal 24, Vertical 144, Width 880, Height 495.
6. Under **Format visual** > **General** > **Title**, type `Goals and matches by tournament`.

### Big numbers

1. Click an empty part of the page. Select the **Card** visual.
2. Drag `Matches`, `Goals Scored` and `Goals per Match` into **Values**. The theme stacks them from top to bottom.
3. Set Horizontal 920, Vertical 144, Width 336, Height 270.

If the numbers sit side by side, open **Format visual** > **Visual** > **Multi-card layout** and set **Columns** to 1. If you see 3K instead of 3,028, open **Callout values** > **Values** and set **Display units** to **None**.

### Goals per match chart

This number is much smaller than the other two, so it gets its own chart and scale.

1. Click an empty part of the page. Select **Line chart**.
2. Drag `Tournament` from `TeamMatches` into **X-axis** and `Goals per Match` into **Y-axis**.
3. Set the title to `Goals per match`.
4. Set Horizontal 920, Vertical 430, Width 336, Height 209.

### Source line

1. On the **Insert** ribbon, select **Text box**. Type `Source: martj42/international_results, CC0. Shootouts count as draws.` Set the text size to 11.
2. Set Horizontal 24, Vertical 656, Width 1232, Height 40.

**Check.** Point at a bar or at the line to see its number.

| | Matches | Goals Scored | Goals per Match |
|---|---|---|---|
| All tournaments | 1,068 | 3,028 | 2.84 |
| 1930 | 18 | 70 | 3.89 |
| 2026 | 104 | 308 | 2.96 |

The chart should have 23 tournaments. If Matches shows 2,136, the formula is counting rows instead of different matches.

## 7. Build the Team record page

Copying the page keeps every position the same.

1. Right-click the `Overview` tab and select **Duplicate page**. Rename the copy `Team record`. Change the heading text to `World Cup 1930 to 2026 | Team record`.
2. Delete the small line chart.
3. Select the main chart. In the **Visualizations** pane, select **Stacked column chart**.
4. Keep `Tournament` in **X-axis**. Remove everything from **Y-axis**, then add `Wins`, `Draws` and `Losses` in that order.
5. Change the title to `Wins, draws and losses by tournament`.
6. Check that the chart still sorts by `Tournament`, ascending, and is still at 24, 144, 880 by 495.
7. Select the big numbers card. Remove its three values and add `Wins`, `Draws` and `Losses`. Set its Height to 495.
8. With the card selected, choose **Large numbers** in the **Style** list.

**Check with no team chosen.** Wins 830, Draws 238, Losses 830. Wins plus Draws is 1,068, the number of matches.

## 8. Build the Goals page

1. Duplicate `Team record` and rename the copy `Goals`. Change the heading text to `World Cup 1930 to 2026 | Goals`.
2. Delete the main chart and the big numbers card.

### Main chart, top scorers

1. Click an empty part of the page. Select **Clustered bar chart**.
2. Drag `Scorer` into **Y-axis** and `Player Goals` into **X-axis**.
3. Keep the chart selected. In the **Filters** pane, open `Scorer` under **Filters on this visual**.
4. Set **Filter type** to **Top N**. Set **Show items** to **Top** and `10`. Drag `Player Goals` into **By value**. Select **Apply filter**.
5. Select **More options** (...) > **Sort axis** > **Player Goals**, then **Sort descending**.
6. Set the title to `Top scorers`.
7. Set Horizontal 24, Vertical 144, Width 880, Height 495.

Players who tie for tenth place all appear, so the chart can have more than 10 bars.

### Big number

1. Click an empty part of the page. Select the **Card** visual and drag `All Goals` into **Values**.
2. Set Horizontal 920, Vertical 144, Width 336, Height 106.

### Smaller chart, minutes

1. Click an empty part of the page. Select **Clustered bar chart**.
2. Drag `MinuteBand` into **Y-axis** and `All Goals` into **X-axis**.
3. Select **More options** (...) > **Sort axis** > **MinuteBand**, then **Sort ascending**. `1 to 15` should be at the top.
4. Set the title to `Goals by minute`.
5. Set Horizontal 920, Vertical 266, Width 336, Height 373.

The source records stoppage time goals as minute 45 or 90. That is part of the reason why `76 to 90` is so high. The last two bands are extra time, which most matches don't have.

**Check with no team chosen.** The scorers and minutes should match the mock-up of the Goals page. Kylian Mbappé leads with 22, then Lionel Messi with 21. There are 11 bars, because three players tie for ninth place with 11 goals. The big number is 3,028.

## 9. Test one team on all three pages

1. In the **Data** pane, open the `Teams` table. Drag `Team` to **Filters on all pages** in the **Filters** pane.
2. Tick **Argentina**.
3. Open each page. The team name at the top should say `Argentina`.

**Check.**

| Page | Argentina |
|---|---|
| Overview | Matches 96, Goals Scored 171, Goals per Match 1.78 |
| Team record | Wins 54, Draws 17, Losses 25 |
| Goals, top scorers | Lionel Messi 21, Gabriel Batistuta 10, Guillermo Stábile 8, Diego Maradona 8 |
| Goals, big number | All Goals 171 |
| Goals, minutes | `76 to 90` is the highest, with 38 |

If a page doesn't change, check the relationships in section 3. Also check that the filter uses `Team` from `Teams`, and not from another table.

Also try a team with no wins, such as Haiti. The Wins number should be 0, not blank. If it is blank, select the card, open **Format visual** > **Visual** > **Callout values** > **Values** and set **Show blank as** to `0`.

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
- [Import a report theme](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-report-themes)
- [Theme file format](https://learn.microsoft.com/en-us/power-bi/create-reports/report-themes-create-custom)
- [Size and position settings](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-format-pane-overview)
- [Report filters](https://learn.microsoft.com/en-us/power-bi/create-reports/power-bi-report-add-filter)
- [Power BI projects](https://learn.microsoft.com/en-us/power-bi/developer/projects/projects-overview)
- [Publish from Power BI Desktop](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-upload-desktop-files)
