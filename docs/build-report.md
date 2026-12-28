# Build the World Cup report

**Sections 1 to 7 have been clicked through. The rest have not.** The guide was written from Microsoft's documentation in December 2026, when the November 2026 version of Power BI Desktop was current. A menu or button may have a slightly different name on your screen. The expected numbers were calculated from the CSV files. They were not read from Power BI.

Steps marked **(not confirmed)** are not described on the Microsoft pages listed at the end. If one doesn't match your screen, send Claude a screenshot.

This guide is for [issue #7](https://github.com/ivan-chongmx/AirBI/issues/7). Allow 3 to 4 hours. Section 6 is a good place to take a break. Stop at each **Check** and compare the numbers before you go on.

## What you are building

The report looks like a printed atlas. Each page has a blue column on the left, one large visual in a frame, and a strip along the bottom. These pictures are mock-ups drawn from the real numbers. They are not Power BI screenshots, so small details such as spacing will differ.

Overview with all teams, then with Argentina chosen:

![Mock-up of the Overview page with all teams](images/mockup-overview.png)

![Mock-up of the Overview page with Argentina chosen](images/mockup-overview-argentina.png)

Team record with all teams, then with Argentina chosen:

![Mock-up of the Team record page with all teams](images/mockup-team-record.png)

![Mock-up of the Team record page with Argentina chosen](images/mockup-team-record-argentina.png)

Goals:

![Mock-up of the Goals page](images/mockup-goals.png)

Three things make the look, and all of them are supplied:

- [airbi-theme.json](airbi-theme.json) sets the fonts, colours and chart settings.
- Three background pictures in `docs/images` hold the blue column, the frame, the map key and the source line.
- [world-cup-teams.topojson](map/world-cup-teams.topojson) holds the country shapes.

## Names and places the web page depends on

The web page looks for these exact names. Copy the spelling and capitals.

| What | Exact value |
|---|---|
| Table and column for the team filter | Table `Teams`, column `Team` |
| Page order | 1. `Overview`, 2. `Team record`, 3. `Goals` |
| Workspace | `AirBI` |
| Page size | 16:9, 1280 by 720 |
| Main visual on every page | Horizontal 376, Vertical 24, Width 880, Height 495 |

The main visual has the same place and size on every page because the web page zooms in on that rectangle.

## 1. Start the file

1. Get the latest `main` branch after the data pull request is merged. Check that `C:\Projects\AirBI\data` contains `Teams.csv`, `TeamMatches.csv` and `Goals.csv`.
2. Do the short [map test](test-map.md) first, if you haven't. This design needs the map to work.
3. Open Power BI Desktop and create a blank report.
4. Select **File** > **Options and settings** > **Options**.
5. Under **Current File**, select **Data Load**. Under **Time intelligence**, clear **Auto date/time**. Select **OK**.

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

`Tournament` is a year such as `2022`. Keep it as a whole number, so that the line chart spaces the years correctly. It leaves the gap for 1942 and 1946, when there was no World Cup.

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

## 4. Add columns and a table for the map

### Set two options

`MinuteBand` holds labels such as `16 to 30`. Labels sort by alphabet, which would put `106 to 120` straight after `1 to 15`.

1. Select **Report view** on the left.
2. In the **Data** pane on the right, open `Goals` and select the name `MinuteBand`. Don't tick its box.
3. On the **Column tools** ribbon, select **Sort by column** > **MinuteBandOrder**.
4. Open `TeamMatches` and select the name `Tournament`. On the **Column tools** ribbon, set **Summarization** to **Don't summarize**. This stops Power BI from adding years together. Do the same for `Tournament` in `Goals`.

### Add three columns

A calculated column adds one value to every row. These three join several values into one line of text, so that a table can show them.

For each one, right-click the table in the **Data** pane and select **New column**. Replace the text in the formula bar with the formula and press Enter. The `&` sign joins text.

In `TeamMatches`:

```dax
Win Line = TeamMatches[Tournament] & " " & TeamMatches[Team] & " " & TeamMatches[GoalsFor] & " to " & TeamMatches[GoalsAgainst] & " " & TeamMatches[Opponent]
```

It gives lines such as `1978 Argentina 6 to 0 Peru`.

In `Goals`:

```dax
Player = Goals[Scorer] & ", " & Goals[Team]
```

It gives names such as `Lionel Messi, Argentina`.

```dax
Player Match = Goals[Tournament] & " " & Goals[Scorer] & " v " & Goals[Opponent]
```

It gives lines such as `1994 Oleg Salenko v Cameroon`.

### Add the Places table

1. On the **Modeling** ribbon, select **New table**.
2. Enter this formula:

```dax
Places = SELECTCOLUMNS(Teams, "Place", Teams[Team])
```

`SELECTCOLUMNS` copies the team names into a new table, in a column called `Place`.

The maps need this second list of teams. When the web page chooses Argentina, it filters `Teams`, and every other team disappears from that table. The map must still colour Brazil, Germany and the other opponents. `Places` has no link to `Teams`, so the filter doesn't reach it and all 86 names stay.

**Check.** Open **Model view**. `Places` must have no line to any other table. If Power BI drew one, right-click the line and select **Delete**. In **Table view**, `Places` has 86 rows.

## 5. Write the measures

A measure is a formula that Power BI works out again for every number, bar, country and filter. The formula language is called DAX. There are 21 measures, and you can add them all with one paste.

### Paste them all at once

1. Select **DAX query view** on the left. A query is a question you ask the data, and this view can also save measures.
2. Delete any text in the editor. Copy the whole block below and paste it in.
3. Select **Run**. The results appear under the editor. Nothing is saved yet.
4. Compare the results with the table under the block. If you see an error, copy it to Claude and don't go on.
5. Select **Update model with changes** above the editor. This saves the 21 measures.
6. Select **Report view** on the left.

```dax
DEFINE
    // TeamMatches table
    MEASURE TeamMatches[Matches] = DISTINCTCOUNT(TeamMatches[MatchId])
    MEASURE TeamMatches[Goals Scored] = SUM(TeamMatches[GoalsFor])
    MEASURE TeamMatches[Goals per Match] = DIVIDE([Goals Scored], [Matches])
    MEASURE TeamMatches[Wins] = IF([Matches] > 0, CALCULATE([Matches], TeamMatches[Result] = "Win") + 0)
    MEASURE TeamMatches[Draws] = IF([Matches] > 0, CALCULATE([Matches], TeamMatches[Result] = "Draw") + 0)
    MEASURE TeamMatches[Losses] = IF([Matches] > 0, CALCULATE([Matches], TeamMatches[Result] = "Loss") + 0)
    MEASURE TeamMatches[Win Margin] = MAXX(FILTER(TeamMatches, TeamMatches[Result] = "Win"), TeamMatches[GoalsFor] - TeamMatches[GoalsAgainst])
    MEASURE TeamMatches[Win Order] = MAXX(FILTER(TeamMatches, TeamMatches[Result] = "Win"), TeamMatches[GoalsFor] - TeamMatches[GoalsAgainst] + INT(TeamMatches[Date]) / 1000000)

    // Goals table
    MEASURE Goals[All Goals] = COUNTROWS(Goals) + 0
    MEASURE Goals[Penalties] = CALCULATE([All Goals], Goals[Penalty] = TRUE())
    MEASURE Goals[Own Goals] = CALCULATE([All Goals], Goals[OwnGoal] = TRUE())
    MEASURE Goals[Player Goals] = CALCULATE(COUNTROWS(Goals), Goals[OwnGoal] = FALSE())
    MEASURE Goals[Goals in One Match] = MAXX(VALUES(Goals[MatchId]), [Player Goals])
    MEASURE Goals[Scorer Order] = IF([Player Goals] > 0, [Player Goals] + MAX(Goals[Tournament]) / 10000 + MAX(Goals[Minute]) / 10000000)
    MEASURE Goals[Match Order] = IF([Goals in One Match] > 0, [Goals in One Match] + MAX(Goals[Tournament]) / 10000 + MAX(Goals[Minute]) / 10000000)

    // Teams table
    MEASURE Teams[Chosen Team] = SELECTEDVALUE(Teams[Team], "All teams")

    // Places table
    MEASURE Places[Place Goals] = CALCULATE([Goals Scored], TREATAS(VALUES(Places[Place]), Teams[Team]))
    MEASURE Places[Place Balance] =
    IF(
        HASONEVALUE(Teams[Team]),
        CALCULATE([Wins] - [Losses], TREATAS(VALUES(Places[Place]), TeamMatches[Opponent])),
        CALCULATE([Wins] - [Losses], TREATAS(VALUES(Places[Place]), Teams[Team]))
    )
    MEASURE Places[Goals Colour] =
    VAR PlaceGoals = [Place Goals]
    RETURN
    SWITCH(
        TRUE(),
        SELECTEDVALUE(Places[Place]) = [Chosen Team], "#1F3FA0",
        PlaceGoals >= 100, "#4A0E07",
        PlaceGoals >= 50, "#8E2516",
        PlaceGoals >= 20, "#B73D28",
        PlaceGoals >= 1, "#D96F54",
        "#F7F8F4"
    )
    MEASURE Places[Record Colour] =
    VAR Balance = [Place Balance]
    RETURN
    SWITCH(
        TRUE(),
        SELECTEDVALUE(Places[Place]) = [Chosen Team], "#1A1F2B",
        ISBLANK(Balance), "#F7F8F4",
        Balance > 0, "#1F3FA0",
        Balance < 0, "#D3402A",
        "#7C858B"
    )
    MEASURE Places[Record Title] = IF(HASONEVALUE(Teams[Team]), [Chosen Team] & " against each opponent", "Each team's own record")

EVALUATE
ADDCOLUMNS(
    FILTER(VALUES(Teams[Team]), Teams[Team] IN {"Argentina", "Haiti", "Yugoslavia"}),
    "Matches", [Matches],
    "Goals", [Goals Scored],
    "Wins", [Wins],
    "Draws", [Draws],
    "Losses", [Losses],
    "Blue", COUNTROWS(FILTER(Places, [Record Colour] = "#1F3FA0")) + 0,
    "Red", COUNTROWS(FILTER(Places, [Record Colour] = "#D3402A")) + 0
)
ORDER BY Teams[Team]
```

`DEFINE` holds the measures. `EVALUATE` is only a test. It works out some of them for three teams, and it isn't saved in the model. `Blue` and `Red` count the opponents that the team beat more often, or lost to more often.

| Team | Matches | Goals | Wins | Draws | Losses | Blue | Red |
|---|---|---|---|---|---|---|---|
| Argentina | 96 | 171 | 54 | 17 | 25 | 30 | 10 |
| Haiti | 6 | 4 | 0 | 0 | 6 | 0 | 6 |
| Yugoslavia | 33 | 55 | 14 | 7 | 12 | 8 | 6 |

If the button is missing, add the measures one at a time. Right-click the table named after `MEASURE`, select **New measure**, and paste the part that starts after the table name, without the square brackets around the measure's name. For example, `Matches = DISTINCTCOUNT(TeamMatches[MatchId])`.

### Set the number formats

1. In the **Data** pane, select the name `Matches`. On the **Measure tools** ribbon, select the comma button, so that 1068 becomes 1,068 **(not confirmed)**. Do the same for `Goals Scored` and `All Goals`.
2. Select `Goals per Match` and set it to 2 decimal places.

The rest of this section explains each formula. You don't need to type anything.

### In the TeamMatches table

**`Matches`**

This counts matches. Every match has two rows, one for each team. `DISTINCTCOUNT` counts each different `MatchId` once, so a match isn't counted twice.

**`Goals Scored`**

This adds the goals each team scored. With no team chosen, the two rows of a match give all its goals. With a team chosen, only that team's goals are added.

**`Goals per Match`**

`DIVIDE` returns a blank instead of an error when there are no matches.

**`Wins`, `Draws`, `Losses`**

`CALCULATE` works out a measure again with an extra filter. Here it counts only the matches with that result. `+ 0` turns a blank into the number 0. `IF` keeps the result blank when there were no matches at all, so a year that a team missed doesn't appear.

A match decided by a penalty shootout counts as a draw. With no team chosen, every win is also a loss for the other side, so `Wins` and `Losses` are the same number.

**`Win Margin`**

`FILTER` keeps the rows that are wins. `MAXX` works out the goal difference on each of those rows and returns the largest.

**`Win Order`**

This is only for choosing the top five. It is the margin plus a tiny extra for a later date. `INT` turns the date into a day number. Without the extra, a "top 5" filter shows every win that ties for fifth place. You won't see this number on the page.

### In the Goals table

**`All Goals`**

This counts rows, and each row is one goal. Own goals are included, for the team that gained them.

**`Penalties`**

These are penalties scored during play. Shootout kicks are not in the data.

**`Own Goals`**

With a team chosen, this counts own goals by its opponents, because those goals went to the chosen team.

**`Player Goals`**

This leaves out own goals, so that a player gets no credit for scoring against their own team.

**`Goals in One Match`**

`VALUES` lists the matches. `MAXX` works out the goals in each match and returns the largest. It matters because Germany played Hungary twice in 1954, and the two matches must not be added together.

**`Scorer Order`, `Match Order`**

These two break ties, in the same way as `Win Order`. A later tournament comes first, then a later minute.

### In the Teams table

**`Chosen Team`**

`SELECTEDVALUE` returns the team's name when exactly one team is chosen. Otherwise it returns the text `All teams`.

### In the Places table

These five drive the maps. The map asks for a colour once for each place.

**`Place Goals`**

`TREATAS` takes the place that the map is asking about and uses it as the team filter. `CALCULATE` then replaces the web page's team filter with it. So this gives every country its own goals, even while Argentina is chosen.

**`Place Balance`**

`HASONEVALUE` asks whether one team is chosen. If so, the place is used as the opponent. The team filter stays, so the answer is the chosen team's wins minus losses against that place. If no team is chosen, the place is used as the team, and the answer is that team's own wins minus losses. The result is blank when there were no matches.

**`Goals Colour`**

`VAR` stores a number to use again. `SWITCH(TRUE(), ...)` goes down the list and returns the colour of the first line that is true. The codes that start with `#` are colours. The last one is the pale colour of a country with no goals.

**`Record Colour`**

The chosen team is black, more wins is blue, more losses is red, and level is grey. `ISBLANK` comes first because DAX treats a blank as 0, which would otherwise count as level.

**`Record Title`**

This gives the second map a title that fits what it shows.

**Check.** There should be 8 measures in `TeamMatches`, 7 in `Goals`, 1 in `Teams` and 5 in `Places`. That is 21. A red or yellow mark next to a name means the formula has a mistake.

## 6. Import the theme and set up the pages

### Theme

1. On the **Design** ribbon, select **Import theme**.
2. Open `C:\Projects\AirBI\docs\airbi-theme.json`. Power BI should say that the import worked.

If Power BI shows an error, copy the message to Claude and don't go on. The rest of the guide relies on this theme.

### Overview page background

1. Right-click the page tab at the bottom and select **Rename page**. Type `Overview`.
2. Click an empty part of the page. In the **Visualizations** pane, select **Format page** > **Canvas settings**. Check that the type is **16:9** and the size is 1280 by 720.
3. Open **Canvas background**. Next to **Image**, select the file button and open `C:\Projects\AirBI\docs\images\background-overview.png` **(not confirmed)**.
4. Set **Image fit** to **Fit** **(not confirmed)** and **Transparency** to **0**. The picture stays invisible until the transparency is 0.

You should see the blue column on the left, an empty frame with a map key in it, and the source line at the bottom.

### How to place a visual

You type every position in this guide. Select the visual. In the **Visualizations** pane, select **Format visual** > **General** > **Properties**. Type the numbers under **Size** and **Position**. If **Lock aspect ratio** is on, turn it off first.

Before you add a new visual, always click an empty part of the page. Otherwise Power BI changes the selected visual.

To rename a field in one visual, double-click its name in the **Visualizations** pane and type the new name. The measure keeps its own name.

## 7. Build the Overview page

### Team name

1. Select the **Card** visual. Drag `Chosen Team` into **Values**.
2. Select **Format visual** > **Visual**. In the **Style** list at the top, choose **Team name**.
3. Set Horizontal 24, Vertical 92, Width 304, Height 92.

Long names such as `Bosnia and Herzegovina` use two lines.

### Three numbers

1. Select the **Card** visual again. Drag `Matches`, `Goals Scored` and `Goals per Match` into **Values**.
2. Rename `Goals Scored` to `Goals`, and `Goals per Match` to `Per match`.
3. Set Horizontal 24, Vertical 188, Width 304, Height 80.

The numbers should sit side by side. If a number ends in dots, open **Format visual** > **Visual** > **Callout values** and lower the text size to 20. If you see 3K instead of 3,028, set **Display units** to **None**. If you see 3028 without a comma, go back to the number formats in section 5.

### Goals per match chart

1. Select **Line chart**. Drag `Tournament` from `TeamMatches` into **X-axis** and `Goals per Match` into **Y-axis**.
2. Under **Format visual** > **General** > **Title**, type `Goals per match`.
3. Set Horizontal 24, Vertical 284, Width 324, Height 240. The chart is wider than the numbers above it, because a narrower one shows only two years on its axis.

### Map

1. Select **Shape map**. Drag `Place` from `Places` into **Location**. Leave the other boxes empty.
2. Set Horizontal 376, Vertical 24, Width 880, Height 495.
3. In **Format visual** > **Visual** > **Map settings**, set **Map type** to **Custom map**. Select **Add a map type** and open `C:\Projects\AirBI\docs\map\world-cup-teams.topojson`.
4. Set **Projection** to **Mercator**. Check that **Zoom** > **Auto zoom** is off **(not confirmed)**.
5. Open **Colors** > **Location**. Select **fx** next to **Default**. Set **Format style** to **Field value**, and choose `Goals Colour` under **What field should we base this on?**. Select **OK**.
6. Set the title to `Goals scored by each team`.
7. In **Format visual** > **General** > **Alt text**, type `World map. Darker red means more World Cup goals. The chosen team is blue.` A screen reader reads this aloud.

**Check.** Eight teams are in the darkest colour: Argentina, Brazil, England, France, Germany, Italy, Netherlands and Spain. England is dark and Wales is light, so the two are separate. China, Indonesia, and Trinidad and Tobago are pale, because they have played but never scored.

### Labels for the former countries

Three squares in the Pacific Ocean stand for countries that no longer exist. A Shape map can't write names on its shapes, so add text boxes on top.

1. On the **Insert** ribbon, select **Text box**. Type `Former countries` in bold, size 10. Set Horizontal 448, Vertical 346, Width 150, Height 24.
2. Add three more text boxes, size 10, Width 130, Height 24, Horizontal 470. Type `Czechoslovakia` at Vertical 372, `German DR` at 402 and `Yugoslavia` at 431.
3. Drag each one until it lines up with its square. The top square is Czechoslovakia, then German DR, then Yugoslavia. Point at a square to check its name.

### Table along the bottom

1. Select the **Matrix** visual. Drag `Tournament` from `TeamMatches` into **Columns**. Drag `Goals Scored`, `Matches` and `Goals per Match` into **Values**. Leave **Rows** empty.
2. Rename `Goals Scored` to `Goals`, and `Goals per Match` to `Goals per match`.
3. Set Horizontal 24, Vertical 544, Width 1232, Height 156. Set the title to `Tournament by tournament`.
4. The three names should be on the left, with one column for each year. If they are not, search the format settings for `rows` and turn on **Switch values to rows** **(not confirmed)**.
5. If a **Total** column shows, turn off both options under **Column subtotals** and **Row subtotals** **(not confirmed)**.
6. All 23 years should fit without a scroll bar. If they don't, open **Layout** > **Column width**, set **Auto-size behavior** to **Fixed width** and lower **Default width** from 47 to 45. If the names on the left are cut off or wrap, drag the line left of `1930` to the right until `Goals per match` fits on one line. Stop at about 135.

Now shade each row, so that high and low years stand out.

1. In the **Visualizations** pane, right-click `Goals` and select **Conditional formatting** > **Background color**.
2. Set **Format style** to **Gradient**. Keep the lowest and highest value. Open each colour, select **More colors** and type the code from this table. Select **OK**.
3. Repeat for the other two.

| Row | Minimum colour | Maximum colour |
|---|---|---|
| `Goals` | `#FBEDE7` | `#E8866C` |
| `Matches` | `#EDF0F9` | `#8FA3E0` |
| `Goals per match` | `#F4F5F1` | `#AEB6BA` |

**Check.**

| | Matches | Goals | Goals per match |
|---|---|---|---|
| All tournaments, in the blue column | 1,068 | 3,028 | 2.84 |
| 1930, in the table | 18 | 70 | 3.89 |
| 1954, in the table | 26 | 140 | 5.38 |
| 2026, in the table | 104 | 308 | 2.96 |

If Matches shows 2,136, the formula is counting rows instead of different matches.

## 8. Build the Team record page

Copying the page keeps every position the same.

1. Right-click the `Overview` tab and select **Duplicate page**. Rename the copy `Team record`.
2. In **Format page** > **Canvas background**, remove the picture and add `background-team-record.png`. Set **Image fit** to **Fit** and **Transparency** to **0** again.
3. Select the three numbers. Remove all three values and add `Wins`, `Draws` and `Losses`.
4. Select the map. Open **Colors** > **Location** > **fx** and choose `Record Colour` instead of `Goals Colour`.
5. Open **General** > **Title** and select **fx** next to the text. Choose `Record Title` and select **OK**.
6. Set the map's alt text to `World map. Blue means more wins than losses, red means more losses, grey means level. The chosen team is black.`
7. Select the table along the bottom. Remove its values and add `Wins`, `Draws` and `Losses`. Shade them with the colours below.

| Row | Minimum colour | Maximum colour |
|---|---|---|
| `Wins` | `#EDF0F9` | `#8FA3E0` |
| `Draws` | `#F4F5F1` | `#AEB6BA` |
| `Losses` | `#FBEDE7` | `#E8866C` |

### Biggest wins

1. Delete the small line chart.
2. Select the **Table** visual. Drag `Win Line` and `Win Margin` into **Columns**. Rename them `Match` and `Margin`.
3. Set Horizontal 24, Vertical 284, Width 304, Height 240. Set the title to `Biggest wins`.
4. In the **Filters** pane, open `Win Line` under **Filters on this visual**. Set **Filter type** to **Top N**, **Show items** to **Top** and `5`. Drag `Win Order` into **By value**. Select **Apply filter**.
5. Select the `Margin` heading until the largest is at the top. Hold Shift and select the `Match` heading until the latest year comes first among equal margins **(not confirmed)**.

**Check with no team chosen.** Wins 830, Draws 238, Losses 830. Wins plus Draws is 1,068, the number of matches. The biggest wins are these:

| Match | Margin |
|---|---|
| 1982 Hungary 10 to 1 El Salvador | 9 |
| 1974 Yugoslavia 9 to 0 DR Congo | 9 |
| 1954 Hungary 9 to 0 South Korea | 9 |
| 2002 Germany 8 to 0 Saudi Arabia | 8 |
| 1950 Uruguay 8 to 0 Bolivia | 8 |

The map is titled `Each team's own record`. It has 19 blue teams, 62 red teams and 5 grey teams. The grey ones are Cuba, German DR, Romania, Turkey and Ukraine.

## 9. Build the Goals page

1. Duplicate `Team record` and rename the copy `Goals`. Change the background to `background-goals.png`, with **Fit** and transparency 0.
2. Delete the map, its four text boxes and the table along the bottom.
3. Select the three numbers. Replace the values with `All Goals`, `Penalties` and `Own Goals`. Rename them `Goals`, `Penalties` and `Own goals`.

### Main chart, top scorers

1. Select **Clustered bar chart**. Drag `Player` into **Y-axis** and `Player Goals` into **X-axis**.
2. In the **Filters** pane, open `Player` under **Filters on this visual**. Set **Filter type** to **Top N**, **Show items** to **Top** and `11`. Drag `Scorer Order` into **By value**. Select **Apply filter**.
3. Select **More options** (...) > **Sort axis** > **Player Goals**, then **Sort descending**.
4. Set the title to `Top scorers`.
5. Set Horizontal 376, Vertical 24, Width 880, Height 495.

The chart shows 11 players because three share ninth place with 11 goals. For one team, ties at the bottom go to the player who scored most recently.

### Most goals in one match

1. Select the `Biggest wins` table. Remove both columns. Add `Player Match` and `Goals in One Match`. Rename them `Player` and `Goals`.
2. In the **Filters** pane, open `Player Match`. If `Win Line` is still listed there, remove that filter first. Set **Top N**, **Top** `5`, with `Match Order` in **By value**. Select **Apply filter**.
3. Sort by `Goals`, largest first. Hold Shift and sort by `Player`, latest year first **(not confirmed)**.
4. Set the title to `Most goals in one match`.

### Goals by minute

1. Select **Clustered column chart**. Drag `MinuteBand` into **X-axis** and `All Goals` into **Y-axis**.
2. Select **More options** (...) > **Sort axis** > **MinuteBand**, then **Sort ascending**. `1 to 15` should be on the left.
3. Set the title to `When the goals were scored, by minute`.
4. Set Horizontal 24, Vertical 544, Width 1232, Height 156.

The source records stoppage time goals as minute 45 or 90. That is part of the reason why `76 to 90` is so high. The last two bands are extra time, which most matches don't have.

**Check with no team chosen.**

| What | Expected |
|---|---|
| Three numbers | Goals 3,028, Penalties 230, Own goals 68 |
| Top scorers | Kylian Mbappé 22, Lionel Messi 21, Miroslav Klose 16, Ronaldo 15 |
| Most goals in one match | Oleg Salenko 5, in 1994. Four players follow with 4. |
| Minutes, left to right | 388, 422, 461, 493, 525, 660, 37, 42 |

Players with the same number of goals may be in a different order from the mock-up.

## 10. Test one team on all three pages

1. In the **Data** pane, open the `Teams` table. Drag `Team` to **Filters on all pages** in the **Filters** pane. Use `Team` from `Teams`, and not `Place`.
2. Tick **Argentina**.
3. Open each page. The team name should say `Argentina`.

**Check.**

| Page | Argentina |
|---|---|
| Overview, numbers | Matches 96, Goals 171, Per match 1.78 |
| Overview, map | Argentina is blue. All other teams keep their red shades. |
| Overview, table | 19 tournaments. 1930 has 18 goals in 5 matches. |
| Team record, numbers | Wins 54, Draws 17, Losses 25 |
| Team record, map | The title is `Argentina against each opponent`. Argentina is black, 30 opponents are blue, 10 are red and 5 are grey. The other 40 teams are pale. |
| Team record, grey teams | German DR, Iceland, Spain, Uruguay and Yugoslavia |
| Team record, biggest wins | 6 to 0 Serbia, 6 to 0 Peru, 5 to 0 Jamaica, 6 to 1 United States, 4 to 0 Greece |
| Goals, numbers | Goals 171, Penalties 13, Own goals 3 |
| Goals, top scorers | Lionel Messi 21, Gabriel Batistuta 10, Diego Maradona 8, Guillermo Stábile 8 |
| Goals, minutes | 22, 27, 26, 29, 20, 38, 3, 6 |

If the opponents disappear from the second map, check that **Location** uses `Place` from `Places`, and that `Places` has no line to another table.

If a number doesn't change, check the relationships in section 3.

Now try two more teams.

- **Haiti** has no wins. The numbers should be 0, 0 and 6, with 0 instead of a blank. `Biggest wins` is empty. The map shows 6 red opponents.
- **Yugoslavia** no longer exists. Its square in the Pacific Ocean is blue on Overview and black on Team record. The numbers are Wins 14, Draws 7, Losses 12.

Now remove `Team` from **Filters on all pages**. The web page adds its own team filter. A team saved in the report, or a team slicer on a page, could combine with it and leave the page empty.

The web page also changes the pages. Don't add page buttons to the report.

## 11. Save and check what Git sees

1. Check that the page tabs read `Overview`, `Team record`, `Goals` from left to right. Drag a tab to move it.
2. Open the `Overview` page and press Ctrl+S. The report opens on the page that was open when you saved.
3. In a terminal in `C:\Projects\AirBI`, run `git status --short --untracked-files=all report`.

The list should include files from `report/AirBI.Report` and `report/AirBI.SemanticModel`. It must not include `localSettings.json` or `cache.abf`. The repo's `.gitignore` leaves out both. The first holds settings for your computer and the second holds a copy of the data.

The project files contain the path `C:\Projects\AirBI\data`. Someone with the repo in another folder must change it under **Transform data** > **Data source settings**.

## 12. Publish

1. On the **Home** ribbon, select **Publish**. Save if it asks.
2. Sign in with your Power BI account if it asks.
3. Select the workspace `AirBI`, then **Select**.
4. When it finishes, select the link to open the report in your browser.
5. Check that the Overview page shows 1,068 matches and 3,028 goals, that both maps show, and that all three pages are in order.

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
- [Shape map](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-shape-map)
- [Conditional formatting](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-conditional-formatting)
- [Titles from a measure](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-conditional-format-visual-titles)
- [Matrix visual](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-matrix-visual)
- [Table visual](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-tables)
- [Calculated tables](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-calculated-tables)
- [Canvas background](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-visual-elements-for-reports)
- [DAX query view](https://learn.microsoft.com/en-us/power-bi/transform-model/dax-query-view)
- [CALCULATE](https://learn.microsoft.com/en-us/dax/calculate-function-dax) and [TREATAS](https://learn.microsoft.com/en-us/dax/treatas-function-dax)
