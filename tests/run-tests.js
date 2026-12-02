// Daniela Extreme — release test suite.
// Run:  node tests/run-tests.js            (all tests)
//       node tests/run-tests.js --shots    (also saves screenshots to tests/shots/)
// Must pass 100% before any push to GitHub.
const {chromium, devices} = require('playwright');
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const SHOTS = process.argv.includes('--shots');
const shotDir = path.join(__dirname, 'shots');
if (SHOTS) fs.mkdirSync(shotDir, {recursive: true});

let pass = 0, fail = 0;
const ok = (name, cond, info = '') => { if (cond) { pass++; console.log('  ✔ ' + name); } else { fail++; console.log('  ✘ ' + name + (info ? '  → ' + info : '')); } };

async function open(browser, ctxOpts = {}) {
  const ctx = await browser.newContext(ctxOpts);
  // the like counter is an outside service: stub it so tests never depend on the network
  await ctx.route('https://abacus.jasoncameron.dev/**', r => r.fulfill({status: 200, contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: '{"value":7}'}));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.waitForFunction(() => window.DX_STATE && window.DX_STATE.state === 'title', null, {timeout: 10000});
  return {ctx, page, errors};
}

// ---------- 1. static level data checks (no browser) ----------
function staticChecks() {
  console.log('\n[1] Level data');
  const levels = [];
  global.window = global; global.DX = {registerLevel: l => levels.push(l)};
  const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
  const files = [...html.matchAll(/src="(levels\/[^"]+)"/g)].map(m => m[1]);
  ok('index.html loads at least one decade file', files.length > 0);
  for (const f of files) require(path.resolve(__dirname, '..', f));
  const ENT = 'fmsbrxkcKSMpZG', TILES = '.#=';
  const years = new Set();
  for (const L of levels) {
    const id = L.id;
    ok(`${id}: unique id`, !years.has(id)); years.add(id);
    ok(`${id}: has name, res, tile, renderer, music`, L.name && L.res && L.tile && L.render && L.music && L.bossMusic);
    ok(`${id}: res = 16 cols x 9 rows of tiles`, L.res[0] === L.tile * 16 && L.res[1] === L.tile * 9, L.res + ' / ' + L.tile);
    if (L.mode) { // a decade with its own game style (2000: 3D downhill)
      ok(`${id}: 3D run has a long track, a boss and its own update/render`, L.mode.trackLength > (L.year === 2021 ? 300 : 1000) && L.boss && L.boss.hp > 0 && typeof L.mode.update === 'function' && typeof L.mode.render === 'function', 'len ' + L.mode.trackLength);
      continue;
    }
    let bad = [], zCount = 0, width = 0;
    L.chunks.forEach((c, ci) => {
      if (c.length !== 9) bad.push(`chunk ${ci} has ${c.length} rows`);
      c.forEach((r, ri) => {
        if (r.length !== c[0].length) bad.push(`chunk ${ci} row ${ri} width ${r.length}≠${c[0].length}`);
        for (const ch of r) if (!ENT.includes(ch) && !TILES.includes(ch)) bad.push(`chunk ${ci} row ${ri} unknown '${ch}'`);
        zCount += (r.match(/Z/g) || []).length;
      });
      width += c[0].length;
    });
    ok(`${id}: every chunk is 9 rows of equal width, known symbols only`, bad.length === 0, bad.slice(0, 3).join('; '));
    ok(`${id}: exactly one boss marker Z`, zCount === 1, 'found ' + zCount);
    ok(`${id}: first chunk starts on solid ground`, L.chunks[0][7][0] === '#' && L.chunks[0][7][1] === '#');
    const last = L.chunks[L.chunks.length - 1];
    ok(`${id}: boss arena is at least 16 wide with no pits`, last[0].length >= 16 && !last[7].includes('.'));
    // every pit must be crossable: max 4 tiles normally (cloud chunk may be wider)
    const row7 = L.chunks.map(c => c[7]).join('');
    const pits = [...row7.matchAll(/\.+/g)].map(m => m[0].length);
    const hasCloud = L.chunks.some(c => c.join('').includes('c'));
    const maxPit = Math.max(0, ...pits);
    ok(`${id}: pits are jumpable (widest ${maxPit})`, maxPit <= 4 || (hasCloud && maxPit <= 14));
    ok(`${id}: level length ${width} tiles is reasonable`, width > 120 && width < 600);
  }
  return levels.map(l => l.id);
}

// ---------- bot that plays a level (god mode only stops damage; pits still kill) ----------
async function playLevel(page, index, limitMs = 150000) {
  return page.evaluate(({index, limitMs}) => new Promise(resolve => {
    const T = DX_TEST, G = DX_STATE;
    T.start(index, null); T.god(true); T.play();
    const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code}));
    key('ArrowRight', true);
    let jumpHeld = false, lastX = 0, stuck = 0, frames = 0, fell = false, bossSeen = false, maxX = 0;
    const solid = (x, y) => T.solid(x, y) || T.tileAt(x, y) === '=';
    const t0 = performance.now();
    const iv = setInterval(() => {
      frames++;
      if (G.state === 'paused') { key('KeyP', true); key('KeyP', false); }
      const P = T.player;
      if (G.state === 'play' && P && !P.dead) {
        maxX = Math.max(maxX, P.x);
        if (P.y > 8.5) fell = true;
        const front = P.x + P.w, feet = P.y + P.h;
        const wall = [0.25, 0.7, 1.1].some(d => T.solid(front + d, feet - 0.3) || T.solid(front + d, feet - 1.2));
        let gap = false;
        if (P.onGround) { gap = true; for (let y = Math.floor(feet); y < T.ROWS; y++) if (solid(front + 0.35, y + 0.1)) { gap = false; break; } }
        if (Math.abs(P.x - lastX) < 0.01) stuck++; else stuck = 0; lastX = P.x;
        const want = (P.onGround && (wall || gap || stuck > 20)) || (!P.onGround && jumpHeld && (P.vy < 0 || P.ride === 'cloud'));
        if (want !== jumpHeld) { key('Space', want); jumpHeld = want; }
        if (P.onGround && jumpHeld && !(wall || gap)) { key('Space', false); jumpHeld = false; }
        if (T.boss) { bossSeen = true; if (!T.boss.dead && frames % 30 === 0) T.hitBoss(1); }
      }
      const done = G.state === 'clear' || G.state === 'cutscene' || G.state === 'tbc' || G.state === 'card' && G.levelIndex !== index;
      if (done || fell || performance.now() - t0 > limitMs) {
        clearInterval(iv); key('ArrowRight', false); key('Space', false); T.god(false);
        resolve({cleared: done && !fell, fell, bossSeen, maxX: Math.round(maxX), cols: T.cols, state: G.state, secs: Math.round((performance.now() - t0) / 1000)});
      }
    }, 16);
  }), {index, limitMs});
}

// ---------- 2021: side-view enduro bike ----------
async function enduroChecks(page, i, id) {
  const ev = (f, a) => page.evaluate(f, a);
  await ev(i => { DX_TEST.start(i, null); DX_TEST.play(); }, i);
  ok(`${id}: ride starts with the bird flying off with Pedros`, await ev(() => DX_TEST.mode.state.intro));
  ok(`${id}: high-resolution canvas (720 high, smooth, not pixelated)`, await ev(() => { const c = document.querySelector('canvas'); return c.height === 720 && c.width >= 1280 && getComputedStyle(c).imageRendering !== 'pixelated'; }));
  await page.waitForFunction(() => !DX_TEST.mode.state.intro, null, {timeout: 8000}).catch(() => {});
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1500);
  const a = await ev(() => DX_TEST.mode.state);
  ok(`${id}: ▶ is the throttle: the bike speeds up and rides forward`, a.speed > 6 && a.x > 700, JSON.stringify(a));
  await page.keyboard.up('ArrowRight'); await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(400); await page.keyboard.up('ArrowLeft');
  const b = await ev(() => DX_TEST.mode.state);
  ok(`${id}: ◀ brakes`, b.speed < a.speed - 2, a.speed + ' → ' + b.speed);
  await page.keyboard.press('Space'); await page.waitForTimeout(80);
  ok(`${id}: ▲ jumps`, await ev(() => DX_TEST.mode.state.air));
  await page.keyboard.press('KeyC'); await page.waitForTimeout(60);
  ok(`${id}: trick key (C) in the air starts a backflip`, await ev(() => DX_TEST.mode.state.flip));
  await page.waitForFunction(() => !DX_TEST.mode.state.air, null, {timeout: 4000}).catch(() => {});
  const f = await ev(() => ({...DX_TEST.mode.state, boost: DX_TEST.player.boost}));
  ok(`${id}: the backflip lands and fills the nitro meter`, f.flips === 1 && f.crash === 0 && f.boost >= 25, JSON.stringify(f));
  if (SHOTS) await page.screenshot({path: `${shotDir}/${id}-play.png`});
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(500);
  await page.keyboard.press('KeyC'); await page.waitForTimeout(150);
  ok(`${id}: trick key (C) on the ground pulls a wheelie`, await ev(() => DX_TEST.mode.state.wheelie));
  await page.waitForTimeout(1600);
  ok(`${id}: a held wheelie scores as a trick`, await ev(() => DX_TEST.mode.state.wheelies >= 1));
  // nitro: Shift (or X / ⚡) burns the meter for extra speed
  await ev(() => { const P = DX_TEST.player; P.boost = 100; P.x = 450; P.y = 0; P.air = false; P.s = 6; P.crash = 0; P.inv = 0; });
  const s0 = await ev(() => DX_TEST.mode.state.speed);
  await ev(() => { window.__vmax = 0; window.__vi = setInterval(() => { const P = DX_TEST.player; window.__vmax = Math.max(window.__vmax, P.air ? Math.hypot(P.vx, P.vy) : P.s); }, 16); });
  await page.keyboard.down('ShiftLeft'); await page.waitForTimeout(50); await page.keyboard.up('ShiftLeft');
  await page.waitForTimeout(1300);
  const bo = await ev(() => { clearInterval(window.__vi); return {on: DX_TEST.player.boostT > 0, meter: DX_TEST.player.boost, speed: window.__vmax}; });
  ok(`${id}: Shift starts NITRO, faster than the normal top speed`, bo.on && bo.speed > 10.5, JSON.stringify(bo) + ' from ' + s0);
  ok(`${id}: nitro drains the meter`, bo.meter < 100, JSON.stringify(bo));
  if (SHOTS) await page.screenshot({path: `${shotDir}/${id}-boost.png`});
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => DX_TEST.player.boostT <= 0, null, {timeout: 6000}).catch(() => {});
  await ev(() => { DX_TEST.player.boost = 10; });
  await page.keyboard.press('KeyB'); await page.waitForTimeout(100);
  ok(`${id}: no nitro with an almost empty meter`, await ev(() => DX_TEST.player.boostT <= 0));
  // every water gap can be jumped with the throttle alone (no nitro, no god mode)
  const gaps = await ev(() => DX_TEST.mode.gaps);
  for (const g of gaps) {
    const r = await page.evaluate(({i, g}) => new Promise(res => { const T = DX_TEST, G = DX_STATE;
      G.levelIndex = i; T.start(i, null); T.api.checkpoint = {seg: g.seg - 2}; G.lives = 3; T.api.loseLife(); G.lives = 3; T.play(); T.god(false); T.mode.autopilot = true;
      const lives = G.lives, t0 = Date.now(); let fell = false;
      const iv = setInterval(() => { const st = T.mode.state; if (!g.nitro) T.player.boost = 0; if (st.fall) fell = true;
        if (st.gaps > 0 || fell || G.lives < lives || Date.now() - t0 > 15000) { clearInterval(iv); T.mode.autopilot = false; res({cleared: st.gaps > 0, fell, mega: g.mega, x: Math.round(st.x)}); } }, 16); }), {i, g});
    ok(`${id}: water gap at ${g.seg}${g.mega ? ' (MEGA JUMP)' : ''}${g.nitro ? ' (step-up) clears with the nitro you get there' : ' clears on the throttle alone, no nitro'}`, r.cleared && !r.fell, JSON.stringify(r));
  }
  const lay = await ev(() => DX_TEST.mode.layout);
  ok(`${id}: three parts that get harder (more gaps, cliffs and drones later on)`, lay.parts.length === 3 && lay.parts[2].hazards > lay.parts[1].hazards && lay.parts[1].hazards > lay.parts[0].hazards && lay.cliffs >= 2, JSON.stringify(lay));
  ok(`${id}: camera zoomed out (bike is a small part of the screen)`, await ev(() => DX_TEST.mode.zoom <= .6));
  // boss: rockets with X only, no god mode
  const fb = await playMode(page, i, {god: false, fromSeg: 'boss', limitMs: 60000});
  ok(`${id}: robo-bird beatable with X (rockets) only, without losing a life`, fb.bossSeen && fb.cleared && !fb.lost, JSON.stringify(fb));
  if (SHOTS) {
    await playMode(page, i, {god: true, fromSeg: 'boss', limitMs: 7000});
    await ev(() => { DX_TEST.mode.autopilot = true; DX_TEST.god(true); });
    await page.waitForTimeout(800); await page.screenshot({path: `${shotDir}/${id}-boss.png`});
    await ev(() => { DX_TEST.mode.autopilot = false; DX_TEST.god(false); });
  }
}

// ---------- bot for 3D decades: autopilot steers, jumps gaps and does tricks; X throws at the boss ----------
async function playMode(page, index, {god = true, fromSeg = 0, limitMs = 150000} = {}) {
  return page.evaluate(({index, god, fromSeg, limitMs}) => new Promise(resolve => {
    const T = DX_TEST, G = DX_STATE;
    if (fromSeg === 'boss') fromSeg = T.mode.bossSeg - 60;
    if (fromSeg) { DX_STATE.levelIndex = index; T.api.checkpoint = {seg: fromSeg}; T.start(index, null); T.api.checkpoint = {seg: fromSeg}; G.lives = 3; T.api.loseLife(); G.lives = 3; }
    else T.start(index, null);
    T.god(god); T.play(); T.mode.autopilot = true;
    const lives = G.lives, key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code}));
    let fell = false, bossSeen = false, maxSeg = 0, tricks = 0, grinds = 0, i = 0;
    const t0 = performance.now();
    const iv = setInterval(() => {
      i++;
      if (G.state === 'paused') { key('KeyP', true); key('KeyP', false); }
      if (G.state === 'play') {
        const st = T.mode.state; maxSeg = Math.max(maxSeg, st.seg); tricks = st.tricks || tricks; grinds = st.grinds || grinds;
        if (st.fall) fell = true;
        const b = T.boss; if (b && !b.dead) { bossSeen = true; if (i % 12 === 0) { key('KeyX', true); key('KeyX', false); } }
      }
      const lost = G.lives < lives;
      const done = G.state === 'clear' || G.state === 'tbc' || G.state === 'card' && G.levelIndex !== index;
      if (done || lost || performance.now() - t0 > limitMs) {
        clearInterval(iv); T.mode.autopilot = false; T.god(false);
        const fs = T.mode.state; resolve({cleared: done && !lost, fell, lost, bossSeen, maxSeg, bossSeg: T.mode.bossSeg, tricks, grinds, rescued: T.mode.rescued, maxCombo: fs.maxCombo, cliffs: fs.cliffs, caveSeen: fs.caveSeen, caveDone: fs.caveDone, flips: fs.flips, wheelies: fs.wheelies, gaps: fs.gaps, megas: fs.megas, state: G.state, energy: T.player && Math.round(T.player.energy), secs: Math.round((performance.now() - t0) / 1000)});
      }
    }, 16);
  }), {index, god, fromSeg, limitMs});
}

async function modeChecks(page, i, id) {
  if (id === '2021') return enduroChecks(page, i, id);
  const ev = (f, a) => page.evaluate(f, a);
  await ev(i => { DX_TEST.start(i, null); DX_TEST.play(); }, i);
  ok(`${id}: 3D run starts with the bird flying off with Pedros`, await ev(() => DX_TEST.mode.state.intro));
  await page.waitForTimeout(4000);
  const a = await ev(() => DX_TEST.mode.state);
  ok(`${id}: board starts sliding downhill on its own`, a.speed > 20 && a.seg > 10, JSON.stringify(a));
  await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(500); await page.keyboard.up('ArrowLeft');
  const b = await ev(() => DX_TEST.mode.state);
  ok(`${id}: ◀ steers left`, b.x < a.x - .1, a.x + ' → ' + b.x);
  await page.keyboard.press('Space'); await page.waitForTimeout(80);
  ok(`${id}: ▲ jumps`, await ev(() => DX_TEST.mode.state.air));
  await page.keyboard.press('KeyX'); await page.waitForTimeout(60);
  ok(`${id}: X in the air starts a trick`, await ev(() => !!DX_TEST.player.trick));
  await page.waitForTimeout(1500);
  const p0 = await ev(() => ({boost: DX_TEST.player.boost, tricks: DX_TEST.mode.state.tricks}));
  ok(`${id}: a landed trick fills the boost meter`, p0.tricks > 0 && p0.boost >= 25, JSON.stringify(p0));
  if (SHOTS) await page.screenshot({path: `${shotDir}/${id}-play.png`});
  // boost: X on the ground (or Shift) burns the meter for a big burst of speed
  await ev(() => { DX_TEST.player.boost = 100; DX_TEST.player.x = 0; });
  await page.waitForFunction(() => !DX_TEST.mode.state.air, null, {timeout: 3000}).catch(() => {});
  const s0 = await ev(() => DX_TEST.mode.state.speed);
  await page.keyboard.down('ShiftLeft'); await page.waitForTimeout(50); await page.keyboard.up('ShiftLeft');
  await page.waitForTimeout(1500);
  const bo = await ev(() => ({on: DX_TEST.player.boostT > 0, meter: DX_TEST.player.boost, speed: DX_TEST.mode.state.speed}));
  ok(`${id}: Shift starts BOOST, speed above normal top speed`, bo.on && bo.speed > 150 && bo.speed > s0, JSON.stringify(bo) + ' from ' + s0);
  ok(`${id}: boost drains the meter`, bo.meter < 100, JSON.stringify(bo));
  if (SHOTS) await page.screenshot({path: `${shotDir}/${id}-boost.png`});
  await page.waitForFunction(() => DX_TEST.player.boostT <= 0, null, {timeout: 6000}).catch(() => {});
  ok(`${id}: boost ends when the meter is empty`, await ev(() => DX_TEST.player.boostT <= 0 && DX_TEST.player.boost < 1));
  await ev(() => { DX_TEST.player.boost = 10; });
  await page.keyboard.press('KeyB'); await page.waitForTimeout(100);
  ok(`${id}: no boost with an almost empty meter`, await ev(() => DX_TEST.player.boostT <= 0));
  // trick key: C on the snow hops and starts a trick
  await page.waitForFunction(() => !DX_TEST.mode.state.air && !DX_TEST.player.grind && DX_TEST.player.crash <= 0, null, {timeout: 4000}).catch(() => {});
  await page.keyboard.press('KeyC'); await page.waitForTimeout(120);
  ok(`${id}: trick key (C) on the snow jumps and does a trick`, await ev(() => DX_TEST.mode.state.air && DX_TEST.player.trick > 0));
  // ice cave: falling icicles and slippery ice, rideable without god mode
  const av = await page.evaluate(i => new Promise(res => { const T = DX_TEST, G = DX_STATE, [a0, a1] = T.mode.caveSeg;
    G.levelIndex = i; T.start(i, null); T.api.checkpoint = {seg: a0 - 20}; G.lives = 3; T.api.loseLife(); G.lives = 3; T.play(); T.god(false); T.mode.autopilot = true;
    const lives = G.lives, t0 = Date.now(); let seen = false;
    const iv = setInterval(() => { const st = T.mode.state; if (st.inCave) seen = true;
      if (st.seg > a1 + 3 || G.lives < lives || Date.now() - t0 > 30000) { clearInterval(iv); T.mode.autopilot = false; res({seen, escaped: st.caveDone, lost: G.lives < lives, seg: st.seg}); } }, 50); }), i);
  ok(`${id}: ice cave ridden through (icicles dodged) without losing a life`, av.seen && av.escaped && !av.lost, JSON.stringify(av));
  // giant cliff: slow motion while flying
  const cl = await page.evaluate(i => new Promise(res => { const T = DX_TEST, G = DX_STATE, c = T.mode.cliffSeg;
    G.levelIndex = i; T.start(i, null); T.api.checkpoint = {seg: c - 25}; G.lives = 3; T.api.loseLife(); G.lives = 3; T.play(); T.god(true); T.mode.autopilot = true;
    const t0 = Date.now(); let minTs = 1, air = 0;
    const iv = setInterval(() => { const st = T.mode.state; minTs = Math.min(minTs, st.ts); if (st.air) air++;
      if (st.cliffs > 0 || Date.now() - t0 > 15000) { clearInterval(iv); T.mode.autopilot = false; T.god(false); res({minTs, landed: st.cliffs > 0, airTicks: air}); } }, 30); }), i);
  ok(`${id}: giant cliff jump goes into slow motion and lands`, cl.minTs < .6 && cl.landed, JSON.stringify(cl));
  // boss in view and beatable with X only (no god mode)
  const f = await playMode(page, i, {god: false, fromSeg: 'boss', limitMs: 60000});
  ok(`${id}: boss beatable with X only, without losing a life`, f.bossSeen && f.cleared && !f.lost, JSON.stringify(f));
  if (SHOTS) {
    await playMode(page, i, {god: true, fromSeg: 'boss', limitMs: 5000});
    await ev(() => { DX_TEST.mode.autopilot = true; DX_TEST.god(true); });
    await page.waitForTimeout(1500); await page.screenshot({path: `${shotDir}/${id}-boss.png`});
    await ev(() => { DX_TEST.mode.autopilot = false; DX_TEST.god(false); });
  }
}

(async () => {
  const ids = staticChecks();
  const browser = await chromium.launch();

  // ---------- 2. desktop flow ----------
  console.log('\n[2] Desktop: menu, intro, pause, weapons');
  {
    const {page, errors, ctx} = await open(browser, {viewport: {width: 1280, height: 720}});
    ok('title menu visible with "new game" button', await page.isVisible('#newGame'));
    ok('touch controls hidden on desktop', !(await page.isVisible('#controls')));
    ok('levels registered in year order', JSON.stringify(await page.evaluate(() => DX.levels.map(l => l.id))) === JSON.stringify([...ids].sort()));
    if (SHOTS) await page.screenshot({path: shotDir + '/menu.png'});
    await page.click('#newGame');
    await page.waitForTimeout(300);
    ok('new game starts the kidnap intro', await page.evaluate(() => DX_STATE.state === 'cutscene'));
    ok('intro caption shown and names Pedros', (await page.textContent('#cap')).includes('פדרוס'));
    ok('skip button visible during intro', await page.isVisible('#skip'));
    await page.waitForTimeout(3200);
    if (SHOTS) await page.screenshot({path: shotDir + '/intro-kidnap.png'});
    ok('intro advanced to the bird grab', (await page.textContent('#cap')).includes('ציפור'));
    await page.click('#skip');
    await page.waitForTimeout(200);
    ok('skip goes to the year card', await page.evaluate(() => DX_STATE.state === 'card'));
    ok('skip button hidden after intro', !(await page.isVisible('#skip')));
    await page.keyboard.press('Space');
    await page.waitForFunction(() => DX_STATE.state === 'play', null, {timeout: 4000}).catch(() => {});
    ok('card → play', await page.evaluate(() => DX_STATE.state === 'play'));
    await page.waitForTimeout(300);
    ok('no message covers the game when play starts', !(await page.isVisible('#msg')));
    const x0 = await page.evaluate(() => DX_TEST.player.x);
    await page.keyboard.down('ArrowRight'); await page.waitForTimeout(700); await page.keyboard.up('ArrowRight');
    ok('right arrow moves Daniela right', await page.evaluate(x0 => DX_TEST.player.x > x0 + 1, x0));
    await page.keyboard.press('Space'); await page.waitForTimeout(150);
    ok('space makes her jump', await page.evaluate(() => DX_TEST.player.vy < 0 || !DX_TEST.player.onGround));
    await page.waitForTimeout(900);
    await page.keyboard.press('KeyP');
    ok('P pauses', await page.evaluate(() => DX_STATE.state === 'paused'));
    ok('pause still shows its message', await page.isVisible('#msg'));
    const px = await page.evaluate(() => DX_TEST.player.x);
    await page.waitForTimeout(400);
    ok('nothing moves while paused', await page.evaluate(px => DX_TEST.player.x === px, px));
    await page.keyboard.press('Enter');
    ok('Enter resumes', await page.evaluate(() => DX_STATE.state === 'play'));
    await page.click('#pauseBtn');
    ok('pause button pauses', await page.evaluate(() => DX_STATE.state === 'paused'));
    await page.click('#pauseBtn');
    ok('pause button resumes', await page.evaluate(() => DX_STATE.state === 'play'));
    const pop = await page.evaluate(() => new Promise(r => { const P = DX_TEST.player; const it = DX_TEST.ents.find(e => e.kind === 'item' || e.kind === 'fruit' || e.kind === 'cp');
      if (!it) return r('none'); it.x = P.x; it.y = P.y + .5; it.act = true; setTimeout(() => r(it.alive ? 'not picked' : document.getElementById('msg').hidden), 200); }));
    ok('picking something up shows no pop-up', pop === true, String(pop));
    // weapons
    const sw = await page.evaluate(() => {
      const P = DX_TEST.player; P.hasSword = true; P.face = 1;
      const e = DX_TEST.ents.find(e => e.t === 's' && e.alive);
      e.x = P.x + P.w + .3; e.y = P.y + P.h - e.h; e.vx = 0;
      dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyX'})); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyX'}));
      return !e.alive;
    });
    ok('X with an enemy close swings the sword and kills it', sw);
    const ms = await page.evaluate(() => { const P = DX_TEST.player; P.missiles = 3; dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyX'})); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyX'})); return P.missiles; });
    ok('X with nobody close fires a missile (ammo 3→2)', ms === 2);
    await page.waitForTimeout(500); // let the sword swing finish
    // getting hurt from behind pushes forward (old bug)
    const kb = await page.evaluate(() => new Promise(r => { const P = DX_TEST.player; P.inv = 0; P.face = 1; const x = P.x;
      const e = DX_TEST.ents.find(e => e.t === 's' && e.alive); e.x = P.x - .5; e.y = P.y + P.h - e.h; e.vx = 0;
      setTimeout(() => r(P.x - x), 250); }));
    ok('hit from behind knocks her forward, not backwards', kb > 0, 'dx=' + kb);
    // die → respawn with one less life
    const lives = await page.evaluate(() => new Promise(r => { const l = DX_STATE.lives; DX_TEST.player.inv = 0; DX_TEST.player.energy = 0.01;
      const iv = setInterval(() => { if (DX_STATE.state === 'play' && !DX_TEST.player.dead && DX_STATE.lives === l - 1) { clearInterval(iv); r(true); } }, 50);
      setTimeout(() => { clearInterval(iv); r(false); }, 5000); }));
    ok('running out of energy costs a life and respawns', lives);
    ok('only one weapon button on screen', (await page.$$('#controls button:not(#trick)')).length === 4 && !(await page.$('#sword')));
    // 1980 boss: laser missile, 3 hits
    await page.waitForTimeout(3000);
    const lz = await page.evaluate(() => new Promise(r => { DX_TEST.start(0, null); DX_TEST.play();
      const z = DX_TEST.ents.find(e => e.t === 'Z'); DX_TEST.player.x = z.x - 4;
      let n = 0; const t0 = Date.now(); const iv = setInterval(() => { const P = DX_TEST.player, b = DX_TEST.boss;
        if (P) { P.inv = 60; P.energy = 100; }
        if (b && !b.dead) { dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyX'})); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyX'})); n++; }
        if ((b && b.dead) || Date.now() - t0 > 15000) { clearInterval(iv); r({laser: P.bossW === 'laser', dead: !!(b && b.dead), maxHp: b && b.maxHp, presses: n}); } }, 150); }));
    ok('no message covers the game during the boss fight', !(await page.isVisible('#msg')));
    ok('1980 boss gives a laser missile', lz.laser === true, JSON.stringify(lz));
    ok('1980 boss has 3 hit points', lz.maxHp === 3, JSON.stringify(lz));
    ok('laser missiles kill the 1980 boss with X only', lz.dead, JSON.stringify(lz));
    // 1990 boss: bow and arrows, easier bird
    const bw = await page.evaluate(() => new Promise(r => { DX_TEST.start(1, null); DX_TEST.play();
      const z = DX_TEST.ents.find(e => e.t === 'Z'); DX_TEST.player.x = z.x - 4;
      let n = 0, info = null, maxFeathers = 0; const t0 = Date.now(); const iv = setInterval(() => { const P = DX_TEST.player, b = DX_TEST.boss;
        if (P) { P.inv = 60; P.energy = 100; }
        if (b && !info) info = {w: P.bossW, arrows: P.arrows, hp: b.maxHp};
        if (b && !b.dead) { dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyX'})); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyX'})); n++; }
        if ((b && b.dead) || Date.now() - t0 > 20000) { clearInterval(iv); r({...info, dead: !!(b && b.dead), presses: n, left: P.arrows}); } }, 200); }));
    ok('1990 boss gives a bow with 10 arrows', bw.w === 'bow' && bw.arrows === 10, JSON.stringify(bw));
    ok('1990 bird is easier: 5 hit points', bw.hp === 5, JSON.stringify(bw));
    ok('arrows kill the 1990 boss with X only', bw.dead, JSON.stringify(bw));
    const rf = await page.evaluate(() => new Promise(r => { DX_TEST.start(1, null); DX_TEST.play();
      const z = DX_TEST.ents.find(e => e.t === 'Z'); DX_TEST.player.x = z.x - 4;
      let shots = 0; const t0 = Date.now(); const iv = setInterval(() => { const P = DX_TEST.player, b = DX_TEST.boss; if (P) { P.inv = 60; P.energy = 100; }
        if (b && P.arrows > 0 && shots === 0) { P.arrows = 0; P.refillT = 0; shots = 1; }
        if ((b && shots && P.arrows === 6) || Date.now() - t0 > 12000) { clearInterval(iv); r({arrows: P.arrows, icon: document.getElementById('fire').textContent}); } }, 100); }));
    ok('out of arrows → 6 more arrive', rf.arrows === 6, JSON.stringify(rf));
    ok('weapon button shows bow and arrow count', rf.icon === '🏹6', JSON.stringify(rf));
    // fairness: just standing still and pressing X, without god mode, beats each boss before losing a life
    for (const [i, yr] of [[0, '1980'], [1, '1990']]) {
      const fair = await page.evaluate(i => new Promise(r => { DX_TEST.start(i, null); DX_TEST.play(); const lives = DX_STATE.lives;
        const z = DX_TEST.ents.find(e => e.t === 'Z'); DX_TEST.player.x = z.x - 4;
        const t0 = Date.now(); const iv = setInterval(() => { const b = DX_TEST.boss, P = DX_TEST.player;
          if (b && !b.dead && DX_STATE.state === 'play') { dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyX'})); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyX'})); }
          if ((b && b.dead) || (P && P.dead) || DX_STATE.lives < lives || Date.now() - t0 > 30000) { clearInterval(iv); r({dead: !!(b && b.dead), died: !!(P && P.dead) || DX_STATE.lives < lives, energy: Math.round(P.energy), secs: Math.round((Date.now() - t0) / 1000)}); } }, 200); }), i);
      ok(`${yr} boss can be beaten just by pressing X, without losing a life`, fair.dead && !fair.died, JSON.stringify(fair));
    }
    // game over continues from the same decade
    const go = await page.evaluate(() => new Promise(r => { DX_TEST.start(1, null); DX_TEST.play(); DX_STATE.lives = 1; DX_TEST.player.inv = 0; DX_TEST.player.energy = 0.01;
      const t0 = Date.now(); const iv = setInterval(() => { if (DX_STATE.state === 'over' || Date.now() - t0 > 8000) { clearInterval(iv); r(DX_STATE.state); } }, 50); }));
    ok('losing all lives in 1990 shows game over', go === 'over', go);
    ok('game over still shows its message', await page.isVisible('#msg'));
    await page.waitForTimeout(1000); await page.keyboard.press('Space'); await page.waitForTimeout(300);
    const cont = await page.evaluate(() => ({s: DX_STATE.state, i: DX_STATE.levelIndex, lives: DX_STATE.lives}));
    ok('after game over in 1990 you continue from 1990 with 3 lives', cont.i === 1 && cont.lives === 3 && (cont.s === 'card' || cont.s === 'play'), JSON.stringify(cont));
    ok('no JS errors on desktop', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---------- 2c. like counter + share ----------
  console.log('\n[2c] Like counter, share');
  {
    let count = 41, hits = 0;
    const ctx0 = await browser.newContext({viewport: {width: 1280, height: 720}, permissions: ['clipboard-read', 'clipboard-write']});
    await ctx0.route('https://abacus.jasoncameron.dev/**', r => { const u = r.request().url(); if (u.includes('/hit/')) { hits++; count++; }
      r.fulfill({status: 200, contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: JSON.stringify({value: count})}); });
    const page = await ctx0.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL); await page.waitForFunction(() => DX_STATE.state === 'title'); await page.waitForTimeout(300);
    const gh = await page.getAttribute('#ghBtn', 'href');
    ok('GitHub button links to the repo in a new tab', gh === 'https://github.com/guyroeicom-tech/Daniela-malka-island-dash' && (await page.getAttribute('#ghBtn', 'target')) === '_blank');
    ok('menu shows only "loved it" and share (no stars)', await page.isVisible('#likeBtn') && await page.isVisible('#shareBtn') && !(await page.$('#stars')));
    ok('shows the shared like total from the counter', (await page.textContent('#likeBtn')).includes('41'), await page.textContent('#likeBtn'));
    await page.click('#likeBtn'); await page.waitForTimeout(300);
    ok('like adds one to the shared counter', hits === 1 && (await page.textContent('#likeBtn')).includes('42') && (await page.textContent('#likeBtn')).includes('❤️'), await page.textContent('#likeBtn'));
    await page.click('#likeBtn'); await page.waitForTimeout(300);
    ok('a second click does not add another like', hits === 1);
    await page.reload(); await page.waitForFunction(() => DX_STATE.state === 'title'); await page.waitForTimeout(300); await page.click('#likeBtn'); await page.waitForTimeout(300);
    ok('after reload the like is remembered and not counted again', hits === 1 && (await page.textContent('#likeBtn')).includes('❤️'));
    await page.evaluate(() => { window.__shared = null; navigator.share = d => { window.__shared = d; return Promise.resolve(); }; });
    await page.click('#shareBtn'); await page.waitForTimeout(100);
    const sh = await page.evaluate(() => window.__shared);
    ok('share (phone) opens the share sheet with the game link', sh && sh.url && sh.url.endsWith('index.html') && sh.text.includes('Daniela'), JSON.stringify(sh));
    await page.evaluate(() => { Object.defineProperty(navigator, 'share', {value: undefined, configurable: true}); });
    await page.click('#shareBtn'); await page.waitForTimeout(200);
    ok('share (computer) copies the link and says so', (await page.isVisible('#toast')) && (await page.evaluate(() => navigator.clipboard.readText())).includes('index.html'));
    ok('no JS errors (social)', errors.length === 0, errors.join(' | '));
    await ctx0.close();
    // counter service down → the game must not care
    const ctx1 = await browser.newContext(); await ctx1.route('https://abacus.jasoncameron.dev/**', r => r.abort());
    const p1 = await ctx1.newPage(); const e1 = []; p1.on('pageerror', e => e1.push(e.message));
    await p1.goto(URL); await p1.waitForFunction(() => DX_STATE.state === 'title'); await p1.click('#likeBtn'); await p1.waitForTimeout(300);
    ok('counter offline: like still works, no number, no errors', (await p1.textContent('#likeBtn')).trim() === '❤️ אהבתי' && e1.length === 0, await p1.textContent('#likeBtn') + e1.join('|'));
    ok('counter offline: game still starts', await p1.click('#newGame').then(() => p1.evaluate(() => DX_STATE.state === 'cutscene')));
    await ctx1.close();
  }

  // ---------- 2b. locked until finished ----------
  console.log('\n[2b] Decade save: unlocked only after finishing');
  {
    const {page, ctx} = await open(browser, {viewport: {width: 1280, height: 720}});
    const st = await page.evaluate(() => [...document.querySelectorAll('#decades button')].map(b => b.disabled));
    ok('fresh save: 1980 open, later decades locked', st[0] === false && st.slice(1).every(d => d), JSON.stringify(st));
    ok('fresh save: no "continue" button', !(await page.isVisible('#contBtn')));
    await page.evaluate(() => { DX_TEST.start(1, null); DX_TEST.play(); });
    await page.waitForTimeout(300);
    const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('dx-time-travel') || '{"unlocked":[]}'));
    ok('just entering 1990 does not save it', !sv.unlocked.includes('1990'), JSON.stringify(sv));
    await ctx.close();
  }

  // ---------- 3. play every decade start to finish ----------
  console.log('\n[3] Full play-through of every decade (bot)');
  {
    const {page, errors, ctx} = await open(browser, {viewport: {width: 1280, height: 720}});
    for (let i = 0; i < ids.length; i++) {
      const isMode = await page.evaluate(i => !!DX.levels[i].mode, i);
      if (isMode) await modeChecks(page, i, ids[i]);
      const r = isMode ? await playMode(page, i) : await playLevel(page, i);
      const snow = ids[i] === '2000', bike = ids[i] === '2021';
      if (isMode) ok(`${ids[i]}: bot rode the whole trail and did tricks`, r.maxSeg > r.bossSeg - 20 && r.tricks > 0, JSON.stringify(r));
      if (isMode) ok(`${ids[i]}: trick combos build up (x3 or more)`, r.maxCombo >= 3, JSON.stringify(r));
      if (snow) ok(`${ids[i]}: bot slid along rails and boxes`, r.grinds >= 2, JSON.stringify(r));
      if (snow) ok(`${ids[i]}: rode through the ice cave`, r.caveSeen && r.caveDone, JSON.stringify(r));
      if (snow) ok(`${ids[i]}: giant cliff jump landed`, r.cliffs >= 1, JSON.stringify(r));
      if (bike) ok(`${ids[i]}: backflips and wheelies landed`, r.flips >= 1 && r.wheelies >= 1, JSON.stringify(r));
      if (bike) ok(`${ids[i]}: jumped every water gap, incl. the step-up and the MEGA JUMP`, r.gaps >= 7 && r.megas >= 1, JSON.stringify(r));
      ok(`${ids[i]}: bot reached the boss`, r.bossSeen, JSON.stringify(r));
      ok(`${ids[i]}: never fell into a pit`, !r.fell, 'at x=' + r.maxX);
      ok(`${ids[i]}: boss beaten and level cleared (${r.secs}s)`, r.cleared, JSON.stringify(r));
      if (r.cleared) {
        await page.waitForFunction(() => DX_STATE.state === 'cutscene' || DX_STATE.state === 'card' || DX_STATE.state === 'tbc', null, {timeout: 12000}).catch(() => {});
        if (SHOTS) { await page.waitForTimeout(1200); await page.screenshot({path: `${shotDir}/${ids[i]}-outro.png`}); }
        const after = await page.evaluate(() => new Promise(r => { const t0 = Date.now(); const iv = setInterval(() => { if (DX_STATE.state !== 'cutscene' && DX_STATE.state !== 'clear' || Date.now() - t0 > 15000) { clearInterval(iv); r({s: DX_STATE.state, i: DX_STATE.levelIndex}); } }, 100); }));
        if (i < ids.length - 1) ok(`${ids[i]}: time portal leads to ${ids[i + 1]}`, after.s === 'card' && after.i === i + 1, JSON.stringify(after));
        else {
          ok(`${ids[i]}: last decade shows "to be continued"`, after.s === 'tbc', JSON.stringify(after));
          const txt = await page.textContent('#msg');
          ok('end screen shows every level (' + ids.join(', ') + ') as finished', ids.every(y => txt.includes(y)) && (await page.$$('#msg .dec.ok')).length === ids.length, txt);
          if (SHOTS) await page.screenshot({path: `${shotDir}/end-decades.png`});
        }
        if (isMode) ok(`${ids[i]}: Pedros is rescued at the end (lands safe)`, await page.evaluate(i => DX.levels[i].mode.rescued, i));
      }
      if (SHOTS && !isMode) {
        await page.evaluate(i => { DX_TEST.start(i, null); DX_TEST.play(); }, i);
        await page.waitForTimeout(600);
        await page.evaluate(() => { DX_TEST.player.x = 40; });
        await page.waitForTimeout(1200);
        await page.screenshot({path: `${shotDir}/${ids[i]}-play.png`});
        await page.evaluate(() => { DX_TEST.god(true); const z = DX_TEST.ents.find(e => e.t === 'Z'); DX_TEST.player.x = z ? z.x - 1 : DX_TEST.cols - 20; });
        await page.waitForTimeout(3500);
        await page.screenshot({path: `${shotDir}/${ids[i]}-boss.png`});
        await page.evaluate(() => DX_TEST.god(false));
      }
    }
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('dx-time-travel') || '{}'));
    ok('progress saved: every decade finished and the next one unlocked', ids.every(id => (saved.done || []).includes(id)) && ids.slice(1).every(id => saved.unlocked.includes(id)), JSON.stringify(saved));
    ok('best score saved per decade', ids.every(id => saved.bestBy && saved.bestBy[id] > 0), JSON.stringify(saved));
    await page.reload(); await page.waitForFunction(() => DX_STATE.state === 'title');
    ok('after reload: menu offers "continue from ' + ids[ids.length - 1] + '"', await page.isVisible('#contBtn') && (await page.textContent('#contBtn')).includes(ids[ids.length - 1]));
    ok('after reload: every saved decade can be picked (incl. 1980)', await page.evaluate(n => [...document.querySelectorAll('#decades button')].filter(b => !b.disabled).length === n, ids.length));
    await page.click('#decades button >> nth=0'); await page.waitForTimeout(300);
    ok('picking 1980 from the menu replays the 80s', await page.evaluate(() => DX_STATE.levelIndex === 0 && DX_STATE.state === 'card'));
    await page.evaluate(() => document.getElementById('menu').hidden = false); await page.click('#contBtn'); await page.waitForTimeout(300);
    ok('continue button starts the latest decade', await page.evaluate(n => DX_STATE.levelIndex === n && DX_STATE.state === 'card', ids.length - 1));
    ok('no JS errors during play-throughs', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---------- 4. phones ----------
  for (const dev of ['iPhone 13', 'iPhone 13 landscape']) {
    console.log(`\n[4] ${dev}`);
    const {page, errors, ctx} = await open(browser, {...devices[dev]});
    const sb = await page.evaluate(() => ['likeBtn', 'shareBtn', 'ghBtn', 'newGame'].map(id => { const r = document.getElementById(id).getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); return {id, in: r.top >= s.top - 1 && r.bottom <= s.bottom + 1 && r.left >= s.left - 1 && r.right <= s.right + 1, h: r.height}; }));
    ok('menu (with like/share) fits inside the game screen', sb.every(b => b.in), JSON.stringify(sb));
    await page.tap('#newGame'); await page.waitForTimeout(400); await page.tap('#skip');
    await page.waitForTimeout(300);
    await page.tap('canvas').catch(() => page.tap('#stage'));
    await page.waitForFunction(() => DX_STATE.state === 'play', null, {timeout: 5000}).catch(() => {});
    ok('tap through intro and card into play', await page.evaluate(() => DX_STATE.state === 'play'));
    ok('touch controls visible', await page.isVisible('#controls'));
    const vp = page.viewportSize();
    const boxes = await page.evaluate(() => ['left', 'right', 'jump', 'fire', 'pauseBtn', 'stage'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return {id, x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width}; }));
    const off = boxes.filter(b => b.x < -1 || b.y < -1 || b.r > vp.width + 1 || b.b > vp.height + 1);
    ok('all buttons and game fully on screen', off.length === 0, JSON.stringify(off));
    const small = boxes.filter(b => ['left', 'right', 'jump', 'fire'].includes(b.id) && b.w < 56);
    ok('main buttons (incl. weapon) at least 56px', small.length === 0, JSON.stringify(small));
    const st = boxes.find(b => b.id === 'stage');
    ok('game uses most of the screen width or height', st.w > vp.width * .55 || (st.b - st.y) > vp.height * .5, JSON.stringify(st));
    const over = (a, b) => a.x < b.r && a.r > b.x && a.y < b.b && a.b > b.y;
    if (!dev.includes('landscape')) ok('portrait: buttons do not cover the game', !boxes.filter(b => b.id !== 'stage').some(b => over(b, st)));
    const x0 = await page.evaluate(() => DX_TEST.player.x);
    const rb = await page.$('#right'); const bb = await rb.boundingBox();
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.up();
    ok('holding ▶ moves her right', await page.evaluate(x0 => DX_TEST.player.x > x0 + .8, x0));
    await page.tap('#jump'); await page.waitForTimeout(120);
    ok('▲ jumps', await page.evaluate(() => !DX_TEST.player.onGround));
    if (SHOTS) { await page.waitForTimeout(500); await page.screenshot({path: `${shotDir}/${dev.replace(/ /g, '_')}.png`}); }
    await page.waitForTimeout(700);
    await page.evaluate(() => { const P = DX_TEST.player; P.missiles = 2; P.hasSword = false; });
    await page.tap('#fire'); await page.waitForTimeout(100);
    ok('weapon button fires', await page.evaluate(() => DX_TEST.player.missiles === 1));
    ok('no trick button in the side-view decades', await page.evaluate(() => document.getElementById('trick').hidden));
    await page.tap('#pauseBtn');
    ok('pause button works on phone', await page.evaluate(() => DX_STATE.state === 'paused'));
    if (!dev.includes('landscape')) {
      const z = await page.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return {vc: DX_TEST.viewCols, w: r.width, h: r.height, cw: document.querySelector('canvas').width}; });
      ok('portrait: zoomed in, game screen almost square (big)', z.vc <= 10 && z.h >= z.w * .85 && z.h > 330, JSON.stringify(z));
      await page.evaluate(() => DX_STATE.state === 'paused' && dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyP'})));
      for (let i = 0; i < ids.length; i++) {
        if (await page.evaluate(i => !!DX.levels[i].mode, i)) {
          await page.evaluate(i => { DX_TEST.start(i, null); DX_TEST.play(); }, i); await page.waitForTimeout(4000);
          ok(`portrait: trick button shown in ${ids[i]}, at least 56px`, await page.evaluate(() => { const b = document.getElementById('trick'); return !b.hidden && b.getBoundingClientRect().width >= 56; }));
          if (ids[i] === '2021') {
            const rb = await (await page.$('#right')).boundingBox();
            await page.mouse.move(rb.x + rb.width / 2, rb.y + rb.height / 2); await page.mouse.down(); await page.waitForTimeout(900);
            ok('portrait: holding ▶ opens the throttle', await page.evaluate(() => DX_TEST.mode.state.speed > 4));
            await page.tap('#trick'); await page.waitForTimeout(150);
            ok('portrait: tapping the trick button on the ground pulls a wheelie', await page.evaluate(() => DX_TEST.mode.state.wheelie));
            await page.mouse.up(); await page.waitForTimeout(1500);
            await page.tap('#jump'); await page.waitForTimeout(100); await page.tap('#trick'); await page.waitForTimeout(100);
            ok('portrait: ▲ then the trick button does a backflip', await page.evaluate(() => DX_TEST.mode.state.flip));
            ok('portrait: the game canvas is high resolution', await page.evaluate(() => document.querySelector('canvas').height === 720));
          } else {
            await page.tap('#trick'); await page.waitForTimeout(150);
            ok('portrait: tapping the trick button jumps and does a trick', await page.evaluate(() => DX_TEST.mode.state.air && DX_TEST.player.trick > 0));
          }
          const r = await playMode(page, i);
          ok(`portrait: bot finishes ${ids[i]} (3D run)`, r.cleared && !r.fell, JSON.stringify(r));
          await page.waitForTimeout(500);
          const f = await playMode(page, i, {god: false, fromSeg: 'boss', limitMs: 60000});
          ok(`portrait: ${ids[i]} boss beatable with X only, without losing a life`, f.cleared && !f.lost, JSON.stringify(f));
          if (SHOTS) { await page.evaluate(i => { DX_TEST.start(i, null); DX_TEST.play(); DX_TEST.mode.autopilot = true; }, i); await page.waitForTimeout(6000); await page.screenshot({path: `${shotDir}/${ids[i]}-portrait.png`}); await page.evaluate(() => DX_TEST.mode.autopilot = false); }
          continue;
        }
        const r = await playLevel(page, i);
        ok(`portrait: bot finishes ${ids[i]} in the zoomed view`, r.cleared && !r.fell, JSON.stringify(r));
        await page.waitForTimeout(500);
        const fair = await page.evaluate(i => new Promise(r => { DX_TEST.start(i, null); DX_TEST.play(); const lives = DX_STATE.lives;
          const z = DX_TEST.ents.find(e => e.t === 'Z'); DX_TEST.player.x = z.x - 4;
          const t0 = Date.now(); let seen = false; const iv = setInterval(() => { const b = DX_TEST.boss, P = DX_TEST.player;
            if (b && !b.dead) { const lo = DX_STATE.cam, hi = lo + DX_TEST.viewCols; if (b.x >= lo - .1 && b.x + b.w <= hi + .1) seen = true;
              dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyX'})); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyX'})); }
            if ((b && b.dead) || (P && P.dead) || DX_STATE.lives < lives || Date.now() - t0 > 30000) { clearInterval(iv); r({dead: !!(b && b.dead), died: !!(P && P.dead) || DX_STATE.lives < lives, seen}); } }, 200); }), i);
        ok(`portrait: ${ids[i]} boss is on screen and beatable with X only`, fair.dead && !fair.died && fair.seen, JSON.stringify(fair));
      }
    } else {
      ok('landscape: full 16-column view', await page.evaluate(() => DX_TEST.viewCols === 16));
    }
    ok('no JS errors on ' + dev, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  await browser.close();
  console.log(`\n${fail ? '❌' : '✅'} ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
