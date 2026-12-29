# World map for the report

`world-cup-teams.topojson` is the map that Power BI's Shape map visual loads. It is about 108 KB.

## Source and licence

The shapes come from [Natural Earth](https://www.naturalearthdata.com/), the 1:50 million "map units" file. Natural Earth is in the [public domain](https://www.naturalearthdata.com/about/terms-of-use/), so anyone may change and share it. The script reads one fixed commit of [nvkelso/natural-earth-vector](https://github.com/nvkelso/natural-earth-vector), so every run gives the same file.

## What the script changes

- Each shape is named after the team in `data/Teams.csv`. Countries without a team keep their Natural Earth name.
- England, Scotland, Wales and Northern Ireland are separate shapes.
- Czechoslovakia, German DR and Yugoslavia no longer exist. Each is a square in the Pacific Ocean.
- Cape Verde, Curaçao, Jamaica, Kuwait, Qatar, and Trinidad and Tobago are circles, because their real shapes are too small to see.
- Antarctica, everything north of 73 degrees and the eastern tip of Russia are cut off, so the map fills its space.
- The map is a flat Mercator drawing at a tenth of its size, around the point 0, 0. The coordinates are not real longitudes and latitudes. Power BI cuts the world opposite the average position of the land, which split Alaska and moved the squares to the right.
- Coastlines are simplified. Borders follow Natural Earth's choices and are not a statement about any dispute.

## Run

You need Node 18 or later and an internet connection.

```
cd docs/map
npm ci
node make-map.mjs
```

The script stops with an error if a team has no shape or if land is near the place where Power BI cuts the world. It prints the number of shapes and the file size, which should be `188 107998`.
