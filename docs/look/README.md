# Pictures for the report

`make-pictures.mjs` draws eight pictures into `docs/images`.

- `background-*.png` are the three page backgrounds that you add in Power BI. They hold everything that never changes: the blue column, the frame, the map key and the source line.
- `mockup-*.png` show how the finished pages should look. They use the real numbers from `data/`. They are not Power BI screenshots.

The drawings are original. The map comes from `docs/map` and its source is Natural Earth, which is in the public domain. There are no FIFA logos, trophies or team badges.

## Run

You need Node 21 or later, Google Chrome, and a computer with the Georgia and Arial fonts.

```
cd docs/look
npm ci
node make-pictures.mjs
```

The script stops with an error if any text runs off the page or out of the blue column.
