# Test one map in Power BI

This takes 10 to 15 minutes. It uses your small test report from [issue #2](https://github.com/ivan-chongmx/AirBI/issues/2), so nothing here touches the real World Cup report.

The new report design depends on a visual called **Shape map**. It colours the countries in a map file that we supply. Nobody has tried our file in Power BI yet, so this test comes before the real build. It answers three questions:

1. Does Power BI accept our map file?
2. Do the right countries get coloured?
3. Does the map still show in the browser after you publish?

The steps come from [Microsoft's Shape map page](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-shape-map), dated November 2026. Steps marked **(not confirmed)** are not described there, so a name may differ on your screen.

## 1. Get the map file

1. Open [world-cup-teams.topojson](https://github.com/ivan-chongmx/AirBI/blob/issue-6-world-cup-data/docs/map/world-cup-teams.topojson) on GitHub.
2. Select the download button above the file. Its tooltip says **Download raw file**.
3. Check that the file in your **Downloads** folder is about 108 KB and that its name ends in `.topojson`. If the browser added `.json` or `.txt` to the end, rename the file and remove that part.

## 2. Add the map

1. Open your test report in Power BI Desktop.
2. Select the **+** next to the page tabs to add a page. Rename it `Map test`. A new page keeps your two old pages as they are.
3. In the **Visualizations** pane, select **Shape map**. Point at an icon to see its name.
4. If Shape map isn't there, select **File** > **Options and settings** > **Options** > **Preview features**. Tick **Shape map visual**, select **OK** and restart Power BI. Microsoft's June 2026 release notes say that this is no longer needed.
5. Drag a corner of the empty visual until it fills most of the page.
6. In the **Data** pane, open the `Teams` table. Drag `Team` into **Location**.
7. Drag `Titles` into **Color saturation**.

Power BI may show a map of the United States at this point. That is normal, because it starts with a built-in map.

## 3. Load our file

1. Keep the map selected. In the **Visualizations** pane, select **Format visual**, then open **Map settings**.
2. In **Map type**, select **Custom map**.
3. Select **Add a map type**. Choose `world-cup-teams.topojson` from **Downloads** and select **Open**.
4. In **Projection**, select **Mercator**. A projection is the way a round world is drawn on a flat page. Mercator makes Europe larger, and most of the teams are there.
5. Still in **Format visual**, find **Zoom** and turn off **Auto zoom** **(not confirmed)**. With it on, the map may zoom in on the four coloured countries.

**Check 1.** You should see a world map without Antarctica. Three small squares sit in the Pacific Ocean, to the left of South America. They stand for countries that no longer exist.

**Check 2.** Brazil, Germany, Italy and Argentina should each have a colour. The country with the most titles has the strongest colour. The lightest one may be very pale. Point at a country to see its name and number.

## 4. Colour the countries with a formula

The real report picks each country's colour with a formula, so test that too.

1. In the **Data** pane, right-click `Teams` and select **New measure**. A measure is a formula that Power BI works out again for every country.
2. Replace the text in the formula bar with this and press Enter:

   ```dax
   Test Colour = IF(SUM(Teams[Titles]) >= 4, "#1F3FA0", "#D3402A")
   ```

   It returns blue for a country with four titles or more, and red for the others.
3. Select the map. Remove `Titles` from **Color saturation**. Keep `Team` in **Location**.
4. In **Format visual**, open **Colors**, then **Location**. Select the **fx** button next to **Default**.
5. Set **Format style** to **Field value**. Under **What field should we base this on?**, choose `Test Colour`. Select **OK**.

**Check 3.** Each of the four countries is now blue or red. With the real title counts, Brazil, Germany and Italy are blue and Argentina is red.

## 5. Publish

1. Press Ctrl+S. On the **Home** ribbon, select **Publish**.
2. Select the workspace `AirBI`, then **Select**. If Power BI asks whether to replace the report, select **Replace**. This is your test report, so replacing it is fine.
3. Select the link to open the report in your browser. Open the `Map test` page.

**Check 4.** The browser shows the same map, with the same colours.

The check inside our own web page comes later. You don't need to do anything for it now.

## Tell Claude the result

If all four checks pass, write "The map test passed". Add a screenshot of the browser if you can.

If one fails, stop there and send these:

- the number of the check that failed
- a screenshot of the whole Power BI window, or of the browser for check 4
- the exact error text, if there is any
- your version, from **File** > **About**

These are the likely causes.

| What you see | Try this |
|---|---|
| The file is rejected | Check that the name ends in `.topojson`, then add it again |
| The world shows but no country has a colour | In **Map settings**, select **View map type key**. The list should contain `Brazil`. Compare its spelling with your `Teams` table |
| The page is one solid colour | Send a screenshot. The fault is in our file, and Claude can fix it |
| The map works in Desktop but is blank in the browser | Refresh once and wait a minute. If it stays blank, use the fallback |

## Fallback if Shape map fails

Use this only if check 1 or check 4 fails and Claude can't fix the file. **Azure Maps** is Microsoft's other free map in Power BI, and its documentation says that it works in embedded reports.

It has three drawbacks. An administrator must turn it on. It sends the country names to Microsoft's map service. It can't show the countries that no longer exist, and we haven't checked that it separates England, Scotland, Wales and Northern Ireland.

Ask Claude before you start, because these steps change a setting for your whole Power BI organisation.

1. In the browser, open Power BI and select **Settings** > **Admin portal** > **Tenant settings** > **Integration settings**.
2. Turn on the setting for the Azure Maps visual.
3. Turn on the setting that lets Azure Maps process data outside your region. [Microsoft says](https://learn.microsoft.com/en-us/azure/azure-maps/power-bi-visual-manage-access) that the map works only this way outside the United States and the European Union.
4. In Power BI Desktop, add an **Azure Maps** visual to the `Map test` page. Drag `Team` into **Location**.
5. In **Format visual**, turn on **Filled map**. The countries should fill with colour.
6. Publish and repeat check 4.
