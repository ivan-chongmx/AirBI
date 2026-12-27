// Draws the report's three background pictures and five mock-ups into ../images.
// The mock-ups use the real numbers from data/*.csv. They are drawings, not Power BI screenshots.
import fs from 'node:fs';
import {feature} from 'topojson-client';
import {geoMercator, geoPath} from 'd3-geo';
import {chromium} from 'playwright-core';

// ---------- Data
const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8').replace(/^\ufeff/, '');
const csv = f => {
  const [h, ...rows] = read(`../../data/${f}`).trim().split(/\r?\n/).map(l => l.split(','));
  return rows.map(c => { if (c.length !== h.length) throw Error(`${f}: ${c}`); return Object.fromEntries(h.map((k, i) => [k, c[i]])); });
};
const teams = csv('Teams.csv').map(t => t.Team);
const matches = csv('TeamMatches.csv').map(r => ({...r, GoalsFor: +r.GoalsFor, GoalsAgainst: +r.GoalsAgainst}));
const goals = csv('Goals.csv');
const group = (rows, key) => Object.entries(Object.groupBy(rows, key));
const total = rows => {
  const m = new Set(rows.map(r => r.MatchId)).size, g = rows.reduce((a, r) => a + r.GoalsFor, 0);
  const n = x => new Set(rows.filter(r => r.Result === x).map(r => r.MatchId)).size;
  return {m, g, gpm: g / m, w: n('Win'), d: n('Draw'), l: n('Loss')};
};
const totals = (rows, key) => Object.fromEntries(group(rows, key).map(([k, r]) => [k, total(r)]));
const own = totals(matches, r => r.Team);
const forTeam = (rows, team) => team ? rows.filter(r => r.Team === team) : rows;
const order = (a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1);
// Same tie-breaks as the ranking measures in build-report.md: latest tournament first, then the highest minute.
const rank = (list, n) => list.sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, n);
const late = rows => Math.max(...rows.map(g => +g.Tournament)) + Math.max(...rows.map(g => +g.Minute)) / 1000;
const biggestWins = team => forTeam(matches, team).filter(r => r.Result === 'Win')
  .map(r => [`${r.Tournament} ${r.Team} ${r.GoalsFor} to ${r.GoalsAgainst} ${r.Opponent}`, r.GoalsFor - r.GoalsAgainst]).sort(order).slice(0, 5);
const played = goals.filter(g => g.OwnGoal === 'FALSE');
const scorers = team => rank(group(forTeam(played, team), g => `${g.Scorer}, ${g.Team}`).map(([k, r]) => [k, r.length, late(r)]), 11);
const oneMatch = team => rank(group(forTeam(played, team), g => [g.Scorer, g.MatchId, g.Team])
  .map(([, r]) => [`${r[0].Tournament} ${r[0].Scorer} v ${r[0].Opponent}`, r.length, late(r)]), 5).sort(order);

// ---------- Drawing
const C = {paper: '#EFF2EE', sea: '#D3E1E2', ink: '#1A1F2B', sub: '#48505C', cobalt: '#1F3FA0', white: '#FBFCF8', pale: '#C7D2F2', rule: '#6F86CF',
  land: '#F7F8F4', border: '#8FA0A4', red: '#D3402A', level: '#7C858B', shades: ['#D96F54', '#B73D28', '#8E2516', '#4A0E07']};
const ROW = {red: ['#FBEDE7', '#E8866C'], blue: ['#EDF0F9', '#8FA3E0'], grey: ['#F4F5F1', '#AEB6BA']};
const rect = (x, y, w, h, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
const text = (x, y, size, t, fill, {font = 'Arial', weight = 400, anchor = 'start', italic} = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="${font}" font-weight="${weight}" text-anchor="${anchor}" ${italic ? 'font-style="italic"' : ''}>${String(t).replace(/&/g, '&amp;')}</text>`;
const rule = (x1, y1, x2, y2, c, w = 1) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}"/>`;
const serif = {font: 'Georgia'}, serifBold = {font: 'Georgia', weight: 700};
const num = n => n.toLocaleString('en-US');

const KEY = {
  goals: [[C.shades[0], '1 to 19'], [C.shades[1], '20 to 49'], [C.shades[2], '50 to 99'], [C.shades[3], '100 or more'], [C.cobalt, 'Chosen team'], [C.land, 'No goals']],
  record: [[C.cobalt, 'Won more'], [C.level, 'Level'], [C.red, 'Lost more'], [C.ink, 'Chosen team'], [C.land, 'No matches']]};
// Everything that never changes. Power BI shows this picture behind the visuals.
function background(name, number, key, note = '') {
  let s = rect(0, 0, 1280, 720, C.paper) + rect(0, 0, 352, 536, C.cobalt);
  s += text(24, 44, 16, 'World Cup atlas', C.pale, {...serif, italic: true}) + text(328, 44, 16, `${number} of 3`, C.pale, {...serif, anchor: 'end', italic: true});
  s += rule(24, 58, 328, 58, C.rule) + text(24, 86, 18, name, C.pale, serif) + rule(24, 276, 328, 276, C.rule);
  s += rect(376, 24, 880, 495, key ? C.sea : C.white, `stroke="${C.ink}" stroke-width="1.5"`);
  (key ?? []).forEach(([c, t], i) => { const x = 704 + (i >> 1) * 124, y = 476 + (i % 2) * 22; s += rect(x, y - 11, 13, 13, c, `stroke="${C.ink}" stroke-width=".6"`) + text(x + 20, y, 14, t, C.ink); });
  return s + text(24, 712, 12, `Made with Natural Earth. Data: martj42/international_results, CC0. Shootouts count as draws.${note}`, C.sub);
}
const topo = JSON.parse(read('../map/world-cup-teams.topojson')), world = feature(topo, topo.objects.teams);
function map(title, colour) {
  const path = geoPath(geoMercator().fitExtent([[388, 64], [1244, 511]], world));
  let s = text(392, 52, 20, title, C.ink, serifBold) + world.features.map(f => `<path d="${path(f)}" fill="${colour(f.id)}" stroke="${C.border}" stroke-width=".6"/>`).join('');
  const box = id => path.bounds(world.features.find(f => f.id === id));
  s += text(box('Czechoslovakia')[0][0], box('Czechoslovakia')[0][1] - 9, 13, 'Former countries', C.ink, {weight: 700});
  for (const id of ['Czechoslovakia', 'German DR', 'Yugoslavia']) { const [[, a], [x, b]] = box(id); s += text(x + 7, (a + b) / 2 + 4.5, 13, id, C.ink); }
  return s;
}
const teamName = team => text(24, 130, 38, team ?? 'All teams', C.white, serifBold);
const three = list => list.map(([v, t], i) => text(24 + i * 106, 222, 32, v, C.white, serifBold) + text(24 + i * 106, 252, 17, t, C.pale, serif)).join('');
const coverTable = (title, [left, right], rows) => text(24, 306, 18, title, C.white, serifBold) + text(24, 336, 14, left, C.pale) + text(328, 336, 14, right, C.pale, {anchor: 'end'}) + rule(24, 346, 328, 346, C.rule) + rows.map(([t, n], i) => {
  const y = 368 + i * 32;
  return text(24, y, 14, t, C.white) + text(328, y, 15, n, C.white, {anchor: 'end', weight: 700}) + (i < rows.length - 1 ? rule(24, y + 11, 328, y + 11, '#4C66BC') : '');
}).join('');
const mix = ([a, b], t) => `rgb(${[1, 3, 5].map(i => { const p = parseInt(a.slice(i, i + 2), 16), q = parseInt(b.slice(i, i + 2), 16); return Math.round(p + (q - p) * t); })})`;
function results(rows, lines) {
  const by = totals(rows, r => r.Tournament), years = Object.keys(by).sort();
  let s = text(24, 562, 18, 'Tournament by tournament', C.ink, serifBold) + rule(24, 573, 162 + 47 * years.length, 573, C.ink, 1.5);
  years.forEach((k, i) => s += text(162 + 47 * (i + .5), 591, 14, k, C.ink, {anchor: 'middle', weight: 700}));
  lines.forEach(([t, get, show, shade], j) => {
    const y = 599 + j * 30, v = years.map(k => get(by[k])), lo = Math.min(...v), hi = Math.max(...v);
    s += text(24, y + 20, 15, t, C.ink, {weight: 700});
    v.forEach((n, i) => s += rect(162 + 47 * i, y, 46, 29, mix(shade, hi > lo ? (n - lo) / (hi - lo) : 0)) + text(162 + 47 * (i + .5), y + 20, 15, show(n), C.ink, {anchor: 'middle'}));
  });
  return s;
}

// ---------- Pages
const badge = rect(1124, 698, 132, 20, C.ink) + text(1190, 712, 12, 'Mock-up, not Power BI', C.white, {anchor: 'middle', weight: 700});
const isTeam = new Set(teams);
const BG = {
  overview: background('Overview', 1, KEY.goals),
  'team-record': background('Team record', 2, KEY.record, ' With all teams, every win is also a loss for the other side.'),
  goals: background('Goals', 3)};
function overview(team) {
  const rows = forTeam(matches, team), a = total(rows), by = totals(rows, r => r.Tournament), years = Object.keys(by).sort();
  const x = k => 48 + 272 * (k - 1930) / 96, y = v => 508 - 26 - 140 * v / 6;
  let s = BG.overview + teamName(team) + three([[num(a.m), 'Matches'], [num(a.g), 'Goals'], [a.gpm.toFixed(2), 'Per match']]) + text(24, 306, 18, 'Goals per match', C.white, serifBold);
  for (const v of [0, 2, 4, 6]) s += rule(48, y(v), 320, y(v), '#4C66BC') + text(40, y(v) + 4.5, 13, v, C.pale, {anchor: 'end'});
  for (const k of [1940, 1960, 1980, 2000, 2020]) s += text(x(k), 502, 13, k, C.pale, {anchor: 'middle'});
  s += `<path d="M${years.map(k => `${x(k)} ${y(by[k].gpm)}`).join('L')}" fill="none" stroke="#FFD9CC" stroke-width="2.5" stroke-linejoin="round"/>`;
  s += map('Goals scored by each team', id => { const g = isTeam.has(id) ? own[id].g : 0; return id === team ? C.cobalt : g >= 100 ? C.shades[3] : g >= 50 ? C.shades[2] : g >= 20 ? C.shades[1] : g ? C.shades[0] : C.land; });
  return s + results(rows, [['Goals', v => v.g, String, ROW.red], ['Matches', v => v.m, String, ROW.blue], ['Goals per match', v => v.gpm, v => v.toFixed(2), ROW.grey]]) + badge;
}
function teamRecord(team) {
  const rows = forTeam(matches, team), a = total(rows), met = team ? totals(rows, r => r.Opponent) : own;
  return BG['team-record'] + teamName(team) + three([[num(a.w), 'Wins'], [num(a.d), 'Draws'], [num(a.l), 'Losses']]) + coverTable('Biggest wins', ['Match', 'Margin'], biggestWins(team))
    + map(team ? `${team} against each opponent` : 'Each team\'s own record', id => id === team ? C.ink : !met[id] ? C.land : met[id].w > met[id].l ? C.cobalt : met[id].w < met[id].l ? C.red : C.level)
    + results(rows, [['Wins', v => v.w, String, ROW.blue], ['Draws', v => v.d, String, ROW.grey], ['Losses', v => v.l, String, ROW.red]]) + badge;
}
function goalsPage(team) {
  const rows = forTeam(goals, team), top = scorers(team), step = 440 / top.length, max = top[0][1];
  let s = BG.goals + teamName(team) + three([[num(rows.length), 'Goals'], [num(rows.filter(g => g.Penalty === 'TRUE').length), 'Penalties'], [num(rows.filter(g => g.OwnGoal === 'TRUE').length), 'Own goals']])
    + coverTable('Most goals in one match', ['Player', 'Goals'], oneMatch(team)) + text(392, 52, 20, 'Top scorers', C.ink, serifBold);
  top.forEach(([k, n], i) => { const y = 68 + i * step, w = 560 * n / max; s += text(632, y + step / 2 + 5, 15, k, C.ink, {anchor: 'end'}) + rect(642, y + step * .12, w, step * .76, C.red) + text(642 + w + 9, y + step / 2 + 5, 16, n, C.ink, {weight: 700}); });
  s += text(24, 562, 18, 'When the goals were scored, by minute', C.ink, serifBold);
  const bands = group(rows, g => g.MinuteBandOrder).sort((a, b) => a[0] - b[0]), most = Math.max(...bands.map(b => b[1].length));
  bands.forEach(([, r], i) => { const x = 24 + i * 154, h = 78 * r.length / most; s += rect(x + 12, 674 - h, 130, h, C.cobalt) + text(x + 77, 668 - h, 14, r.length, C.ink, {anchor: 'middle', weight: 700}) + text(x + 77, 692, 14, r[0].MinuteBand, C.ink, {anchor: 'middle'}); });
  return s + badge;
}

const pages = {'mockup-overview': overview(), 'mockup-overview-argentina': overview('Argentina'), 'mockup-team-record': teamRecord(), 'mockup-team-record-argentina': teamRecord('Argentina'), 'mockup-goals': goalsPage()};
for (const [k, v] of Object.entries(BG)) pages[`background-${k}`] = v;
const browser = await chromium.launch({channel: 'chrome'}), page = await browser.newPage({viewport: {width: 1280, height: 720}});
for (const [name, svg] of Object.entries(pages)) {
  await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" style="display:block">${svg}</svg>`);
  const cut = await page.evaluate(() => [...document.querySelectorAll('text')].filter(t => { const b = t.getBoundingClientRect(); return b.right > 1280 || b.left < 0 || b.bottom > 720 || (b.left < 352 && b.top < 536 && b.right > 340); }).map(t => t.textContent));
  if (cut.length) throw Error(`${name}: text is cut off: ${cut}`);
  await page.screenshot({path: new URL(`../images/${name}.png`, import.meta.url).pathname.replace(/^\/(\w:)/, '$1')});
}
await browser.close();
