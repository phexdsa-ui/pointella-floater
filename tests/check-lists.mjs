// Checks that every page's JavaScript parses and that the start page's lists
// (tests.js, home.js) are well formed. Run by CI on every push and pull
// request, and by the Pages workflow before it publishes, so one stray quote
// can't empty the start page again.
//
//   node tests/check-lists.mjs            check the repo
//   node tests/check-lists.mjs --self-test also check that a broken list is caught
//
// Prints "ok   ..." / "FAIL ..." lines and "N checks, all passed" (or
// "N checks, K FAILED"); exits 1 on a failure.

import { execFileSync, spawnSync } from 'node:child_process';
import { createHash, createPublicKey, generateKeyPairSync, verify } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { APP_PAGES, checkWeb } from '../android/tools/check-web.mjs';
import { BUNDLES } from '../android/tools/res-bundles.mjs';
import { splitRes } from '../android/tools/split-res.mjs';
import { nativeId, webSet } from '../android/tools/web-set.mjs';
import { appKey, signFile } from '../android/tools/sign-sets.mjs';
import { selfTest as affectedTest } from './affected.mjs';
import { selfTest as sharesTest } from './shares.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let count = 0;
let failed = 0;
function check(name, ok, detail = '') {
  count++;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${!ok && detail ? `\n     ${detail.split('\n').join('\n     ')}` : ''}`);
}

// Parses source as a module (or a plain script), returns '' or the error.
export function parseError(source, module = true) {
  const args = module ? ['--input-type=module', '--check'] : ['--check', '-'];
  const r = spawnSync(process.execPath, args, { input: source, encoding: 'utf8' });
  if (r.status === 0) return '';
  const lines = r.stderr.split('\n');
  const msg = lines.find((l) => /Error/.test(l)) || 'does not parse';
  const at = lines[0]?.match(/:(\d+)$/)?.[1];
  return at ? `${msg} (line ${at})` : msg;
}

// A page's own key, a viewer page's (viewer.js puts it in .vw-top), or a mini-game's (its page only opens overlay.html, the bar is games/kit.js).
const hasFullKey = (html) => /data-ic="full"|fullKey\(|fullCorner\(/.test(html) || /ui\/viewer\.js/.test(html) && /class="vw-top"|workshop\.css/.test(html) || /overlay\.html\?game=/.test(html);
const isModule = (src) => /^\s*(import|export)\b/m.test(src);

// Inline <script> blocks of a page: { module, code, line }.
export function inlineScripts(html) {
  const found = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  for (let m; (m = re.exec(html));) {
    if (/\bsrc\s*=/.test(m[1])) continue;
    const type = m[1].match(/\btype\s*=\s*["']?([^"'\s>]+)/)?.[1] || '';
    if (type && type !== 'module' && !/javascript/.test(type)) continue;
    const line = html.slice(0, m.index).split('\n').length;
    found.push({ module: type === 'module', code: m[2], line });
  }
  return found;
}

// What is wrong with the start page's lists; [] when nothing.
export function listProblems({ GROUPS, NEWEST, TESTS }, home, exists = () => true) {
  const bad = [];
  if (!Array.isArray(GROUPS) || !GROUPS.length) bad.push('GROUPS is empty');
  if (!Array.isArray(TESTS) || !TESTS.length) bad.push('TESTS is empty');
  if (!Number.isInteger(NEWEST) || NEWEST < 1) bad.push('NEWEST is not a positive number');
  const groups = new Set((GROUPS || []).map((g) => g.id));
  const seen = new Set();
  (TESTS || []).forEach((t, i) => {
    const at = `TESTS[${i}] ${t?.file || ''}`;
    for (const k of ['file', 'title', 'group', 'about']) {
      if (typeof t?.[k] !== 'string' || !t[k]) bad.push(`${at}: no ${k}`);
    }
    if (t?.group && !groups.has(t.group)) bad.push(`${at}: unknown group "${t.group}"`);
    if (t?.file && seen.has(t.file)) bad.push(`${at}: listed twice`);
    if (t?.file) seen.add(t.file);
    if (t?.file && !exists(t.file)) bad.push(`${at}: file missing`);
    if (t?.card && !exists(t.card)) bad.push(`${at}: card ${t.card} missing`);
    if (t?.limit !== undefined && !(t.limit > 0)) bad.push(`${at}: bad limit`);
  });
  if (home) {
    if (!Array.isArray(home.FEATURED) || !home.FEATURED.length) bad.push('FEATURED is empty');
    if (!Array.isArray(home.NEWS) || !home.NEWS.length) bad.push('NEWS is empty');
    (home.NEWS || []).forEach((n, i) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(n?.date || '')) bad.push(`NEWS[${i}]: bad date`);
      if (typeof n?.text !== 'string' || !n.text) bad.push(`NEWS[${i}]: no text`);
      if (n?.page && !exists(n.page)) bad.push(`NEWS[${i}]: page ${n.page} missing`);
    });
    (home.FEATURED || []).forEach((f, i) => {
      if (!['apk', 'page', 'video', 'image'].includes(f?.kind)) bad.push(`FEATURED[${i}]: unknown kind`);
      for (const k of ['file', 'card', 'video', 'poster', 'icon', 'image']) {
        if (f?.[k] && !exists(f[k])) bad.push(`FEATURED[${i}]: ${k} ${f[k]} missing`);
      }
    });
  }
  return bad;
}


// The shared lists merge by keeping both sides (.gitattributes, merge=union). A line both sides changed, or one side
// took out, then stays in its old form too: the twins. [] when none.
export function twins({ gaps = '', readme = '', news = [] }) {
  const bad = [], twice = (what, keys) => { const seen = new Set(); for (const k of keys) { if (seen.has(k)) bad.push(`${what}: twice "${k}"`); seen.add(k); } };
  twice('docs/gaps.md', gaps.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2, 62)));
  // a merge can put a new open line at the end of the file, below Solved, where nobody looks
  for (const l of (gaps.split('\n## Solved\n')[1] ?? '').split('\n')) if (/^- (?!\d{4}-\d\d-\d\d: )/.test(l)) bad.push(`docs/gaps.md: an open line under Solved "${l.slice(2, 62)}"`);
  twice('docs/README.md', [...readme.matchAll(/^\| \[([^\]]+)\]/gm)].map((m) => m[1]));
  twice('home.js NEWS', news.map((n) => `${n.date} ${n.text}`.slice(0, 80)));
  return bad;
}

// ---- the repo ----

const files = execFileSync('git', ['ls-files', '*.js', '*.mjs', '*.html'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').filter((f) => f && !f.startsWith('android/'));
let parsed = 0;
for (const f of files) {
  const src = readFileSync(join(ROOT, f), 'utf8');
  if (f.endsWith('.html')) {
    for (const s of inlineScripts(src)) {
      const err = parseError(s.code, s.module);
      parsed++;
      if (err) check(`${f} (script at line ${s.line}) parses`, false, err);
    }
  } else {
    const err = parseError(src, f.endsWith('.mjs') || isModule(src));
    parsed++;
    if (err) check(`${f} parses`, false, err);
  }
}
check(`all ${parsed} scripts in ${files.length} files parse`, failed === 0);

let tests = null;
let home = null;
try { tests = await import(pathToFileURL(join(ROOT, 'tests.js'))); check('tests.js loads', true); } catch (e) { check('tests.js loads', false, e.message); }
try { home = await import(pathToFileURL(join(ROOT, 'home.js'))); check('home.js loads', true); } catch (e) { check('home.js loads', false, e.message); }
if (tests) {
  const problems = listProblems(tests, home, (p) => existsSync(join(ROOT, p.split(/[?#]/)[0])));
  check(`the start page's lists are well formed (${tests.TESTS?.length} tests, ${home?.NEWS?.length} news)`, !problems.length, problems.join('\n'));
}

{
  const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
  const two = twins({ gaps: rd('docs/gaps.md'), readme: rd('docs/README.md'), news: home?.NEWS });
  check('after a merge that kept both sides: no line in twice (gaps, docs list, news), none open under Solved', !two.length, two.join('\n'));
}

// ---- Android's XML: no "--" inside a comment, the APK build stops there (2026-12-25) ----
export const xmlDashes = (text) => [...text.matchAll(/<!--([\s\S]*?)-->/g)].some((m) => m[1].includes('--'));
{
  const xml = execFileSync('git', ['ls-files', 'android/*.xml'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean), bad = xml.filter((f) => xmlDashes(readFileSync(join(ROOT, f), 'utf8')));
  check(`Android's ${xml.length} XML files have no "--" in a comment`, xml.length > 5 && !bad.length, bad.join('\n'));
  check('self-test: such a comment is caught', xmlDashes('<a/><!-- see --in-t -->') && !xmlDashes('<!-- a - b --><a/><!-- c -->'));
}

// ---- every page the app opens is there with all it loads ----
{
  const read = (f) => readFileSync(join(ROOT, f), 'utf8');
  const files = (dir) => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
  const java = ['android/app/src/main'].flatMap(files).filter((f) => /\.(java|xml)$/.test(f)).map(read).join('\n');
  const opened = [...java.matchAll(/(?:ROOT \+ "|name="dice_page"[^>]*>|assets\/web\/)([\w/-]+\.html)/g)].map((m) => m[1]);
  const unknown = [...new Set(opened)].filter((p) => !APP_PAGES.includes(p));
  check(`every page the app opens is one its files are checked for (${new Set(opened).size})`, opened.length >= 3 && !unknown.length, unknown.join('\n'));
  const miss = checkWeb(ROOT, APP_PAGES).missing.filter((m) => !/^mediapipe\//.test(m.file)).map((m) => `${m.file} (wanted by ${m.by})`);
  check('... with every file it loads', !miss.length, miss.join('\n'));
}

// ---- the apps' big files are taken out of the APK, each into a bundle (docs/resources.md) ----
{
  check('the app downloads its voice filter, face tracking and songs once', BUNDLES.app.map((b) => b.id).join() === 'voice-filter,face-tracking,songs');
  const web = mkdtempSync(join(tmpdir(), 'res-')), put = (f, s) => { mkdirSync(dirname(join(web, f)), { recursive: true }); writeFileSync(join(web, f), s); };
  try {
    put('web/m/a/x.glb', 'X'); put('web/m/b/x.glb', 'X'); put('web/m/b/y.glb', 'YY'); put('web/page.js', '1');
    const l = splitRes([{ id: 'models', title: 'T', files: ['m/*/*.glb'] }, { id: 'none', files: ['none/**'] }], join(web, 'web'), join(web, 'out'));
    const x = createHash('sha256').update('X').digest('hex');
    check('the build moves big files out under their hash and lists them', l.files['m/a/x.glb'].sha === x && l.files['m/b/y.glb'].size === 2 && l.files['m/b/x.glb'].bundle === 'models' && !l.bundles.none &&
      !existsSync(join(web, 'web/m/a/x.glb')) && existsSync(join(web, 'web/page.js')) && readdirSync(join(web, 'out')).length === 2 && readFileSync(join(web, 'out', x), 'utf8') === 'X' &&
      JSON.parse(readFileSync(join(web, 'web/res-list.json'), 'utf8')).files['m/b/x.glb'].sha === x);
    let refused = false; try { splitRes([{ id: 'code', files: ['*.js'] }], join(web, 'web'), join(web, 'out')); } catch { refused = existsSync(join(web, 'web/page.js')); }
    check('... and refuses scripts and pages', refused);
  } finally { rmSync(web, { recursive: true, force: true }); }
}

// ---- an app's pages and scripts as one signed set (docs/resources.md, "Pages and scripts") ----
{
  const dir = mkdtempSync(join(tmpdir(), 'set-')), put = (f, s) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), s); };
  try {
    put('web/page.html', 'P'); put('web/src/a.js', 'AA'); put('web/big.mp3', Buffer.alloc(1_000_001));
    const l = webSet({ app: 'app', web: join(dir, 'web'), out: join(dir, 'out'), build: 7, tag: 'app', native: 'n' });
    const bin = readFileSync(join(dir, 'out/web-app.bin')), mine = JSON.parse(readFileSync(join(dir, 'web/web-list.json'), 'utf8'));
    check('a set holds the pages and scripts, big files stay in the APK', gunzipSync(bin).toString() === 'PAA' && l.files.map((f) => f.path).join() === 'big.mp3,page.html,src/a.js' &&
      l.files[0].stay && mine.stay['big.mp3'] === l.files[0].sha && l.bundle.sha === createHash('sha256').update(bin).digest('hex') && !l.files.some((f) => f.path === 'web-list.json'));
    put('android/app/src/main/A.java', '1'); put('android/shell/src/main/B.java', '1'); put('android/app/src/test/T.java', '1'); put('android/lms/C.java', '1');
    const id = () => nativeId(join(dir, 'android'), 'app'), one = id();
    put('android/app/src/test/T.java', '2'); put('android/app/build/x', '2'); put('android/lms/C.java', '2');
    const same = id() === one; put('android/shell/src/main/B.java', '2');
    check('a set fits only the same Android part (tests and other apps do not count)', same && id() !== one);
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }), pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
    const file = join(dir, 'out/web-app.json');
    signFile(file, pem, publicKey.export({ type: 'spki', format: 'der' }).toString('base64'));
    let other = false; try { signFile(file, pem); } catch { other = true; }
    check('a list is signed, and only with the key the apps know', verify('sha256', readFileSync(file), publicKey, Buffer.from(readFileSync(`${file}.sig`, 'utf8'), 'base64')) && other && createPublicKey({ key: Buffer.from(appKey(), 'base64'), type: 'spki', format: 'der' }).asymmetricKeyType === 'ec');
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const silent = ['overlay.html'].filter((f) => !/\nwindow\.__started = true;[^\n]*\n(<\/script>\s*)?$/.test(readFileSync(join(ROOT, f), 'utf8')));
  check('the pages the apps start on say so as their last line (else the app drops a new set)', !silent.length, silent.join('\n'));
}

// ---- a long test page runs in parts on GitHub (tests/parts.js, docs/testing.md): one that did not split would run whole in every part ----
{
  const { TESTS } = await import('../tests.js'), long = TESTS.filter((t) => t.parts > 1), text = (f) => readFileSync(join(ROOT, f), 'utf8');
  const whole = long.filter((t) => !/\bmine\(|\bshare\(/.test(text(t.file))).map((t) => t.file);
  check('every test page with `parts` in tests.js is written in parts', !whole.length, whole.join('\n'));
  const lost = TESTS.filter((t) => !(t.parts > 1) && /from '\.\/parts\.js'/.test(text(t.file))).map((t) => t.file);
  check('every page written in parts has `parts` in tests.js', !lost.length, lost.join('\n'));
}

// ---- full screen is a standard feature of every page (docs/ui-patterns.md, "Full screen") ----
{
  const bad = readdirSync(join(ROOT, 'games')).filter((f) => f.endsWith('.html')).map((f) => `games/${f}`).filter((f) => !hasFullKey(readFileSync(join(ROOT, f), 'utf8')));
  check('every page in games/ has a full screen key (ui/viewer.js, or fullKey / fullCorner in ui/fullscreen.js)', !bad.length, bad.join(', '));
}

// ---- the checks catch what broke the start page (2026-12-14) ----

if (process.argv.includes('--self-test')) {
  for (const [name, ok] of [...affectedTest(), ...sharesTest()]) check(`self-test: ${name}`, ok);
  const broken = "export const TESTS = [\n  { file: 'a.html', title: 'A', group: 'core', about: 'the table's right side' },\n];\n";
  check('self-test: an unescaped quote in a list is caught', /line 2/.test(parseError(broken)));
  check('self-test: the escaped quote parses', parseError(broken.replace("table's", "table\\'s")) === '');
  check('self-test: a broken inline module is caught', inlineScripts('<script type="module">\nconst a = {;\n</script>').some((s) => parseError(s.code, s.module)));
  check('self-test: script src and JSON blocks are skipped', inlineScripts('<script src="x.js"></script><script type="application/json">{</script>').length === 0);
  const G = [{ id: 'core' }];
  check('self-test: a good list has no problems', listProblems({ GROUPS: G, NEWEST: 1, TESTS: [{ file: 'a', title: 'A', group: 'core', about: 'x' }] }).length === 0);
  check('self-test: unknown group, missing file and doubles are caught',
    listProblems({ GROUPS: G, NEWEST: 1, TESTS: [{ file: 'a', title: 'A', group: 'nope', about: 'x' }, { file: 'a', title: 'A', group: 'core', about: 'x' }] }, null, () => false).length === 4);
  check('self-test: a gap, a doc and a news line in twice are caught', twins({ gaps: '- A b\n- A b\n- C', readme: '| [x.md](x.md) | a |\n| [x.md](x.md) | b |', news: [{ date: 'd', text: 't' }, { date: 'd', text: 't' }] }).length === 3);
  check('self-test: an open line under Solved is caught', twins({ gaps: '- A\n\n## Solved\n\n- 2026-12-22: b\n- C' }).length === 1);
  check('self-test: ... and different ones are not', !twins({ gaps: '- A\n- B', readme: '| [x.md](x.md) |\n| [y.md](y.md) |', news: [{ date: 'd', text: 't' }] }).length);
  check('self-test: a page without a full screen key is caught', !hasFullKey('<canvas></canvas>') && hasFullKey('<button data-ic="full">') && !hasFullKey("<script>import '../ui/viewer.js'</script>"));
  check('self-test: empty news is caught', listProblems({ GROUPS: G, NEWEST: 1, TESTS: [{ file: 'a', title: 'A', group: 'core', about: 'x' }] }, { FEATURED: [], NEWS: [] }).length === 2);
}

console.log(failed ? `${count} checks, ${failed} FAILED` : `${count} checks, all passed`);
process.exit(failed ? 1 : 0);
