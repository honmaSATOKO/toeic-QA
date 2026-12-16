// 単語帳1000：単語帳（絵→英単語）・聞き流し・クイズ・一覧と自分の単語
{
const T = window.TQ;
const $ = s => document.querySelector(s);
const esc = T.esc;
const synth = window.speechSynthesis;

// [番号, 単語, 品詞, 主な意味, 他の意味, 絵文字, 例文, 訳]
const BANK = (window.V1000 || []).map(r => ({ id: '#' + r[0], n: r[0], w: r[1], pos: r[2], m: r[3], o: r[4], e: r[5], ex: r[6], ja: r[7], src: 'bank' }));
const toMine = x => ({ id: 'm:' + x.w.toLowerCase(), n: null, w: x.w, pos: x.pos || '', m: x.m, o: x.o || '', e: x.e || '📝', ex: x.ex || '', ja: x.ja || '', src: 'mine' });
let mine = T.store.get('myWords', []).map(toMine);
let lv = T.store.get('cardLv', {});             // id → {lv, ok, ng}
const vs = Object.assign({ tab: 'cards', set: 'bank', range: 0, ja: true, hide: false, shuffle: false }, T.store.get('cardUi', {}));
let list = [], idx = 0, playing = false, tok = 0, qItem = null, qDone = false, revealed = false;

const levelOf = it => (lv[it.id] || { lv: 0 }).lv;
const known = it => levelOf(it) >= 2;
const saveUi = () => T.store.set('cardUi', vs);
const inRange = it => !vs.range || (it.n > (vs.range - 1) * 100 && it.n <= vs.range * 100);
const allWords = () => BANK.concat(mine);
function words() {
  const bank = BANK.filter(inRange);
  if (vs.set === 'mine') return mine.slice();
  if (vs.set === 'all') return bank.concat(mine);
  if (vs.set === 'weak') return bank.concat(mine).filter(it => !known(it));
  return bank;
}
function buildList() {
  const cur = list[idx]?.id;
  list = vs.shuffle ? T.shuffle(words()) : words();
  const k = cur ? list.findIndex(it => it.id === cur) : -1;
  idx = k >= 0 ? k : 0;
}

// ===== 絵（主な意味の場面を AI が SVG で描く。描けないときは絵文字） =====
const imgKey = it => 'img2.' + it.w.toLowerCase() + '|' + it.m;
const pending = new Set(), failed = new Set(), queue = [];
let imgBusy = false;
const canDraw = () => T.settings.aiImg !== false && (T.hasClaude() || !!(T.settings.apiKey || '').trim());
function cleanSvg(t) {
  const a = t.indexOf('<svg'), b = t.lastIndexOf('</svg>');
  if (a < 0 || b < a) return null;
  let s = t.slice(a, b + 6);
  if (s.length > 20000 || /<script|<foreignObject|<image|<iframe|<use|\son\w+\s*=|javascript:|href\s*=/i.test(s)) return null;
  if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  return s;
}
const imgTag = svg => `<img alt="" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}">`;
function showImage(it) {
  const box = $('#vImg'), svg = T.store.get(imgKey(it), null);
  if (svg) box.innerHTML = imgTag(svg);
  else { box.textContent = it.e || '📝'; wantImage(it); }
}
function wantImage(it) {
  const k = imgKey(it);
  if (!it || !canDraw() || pending.has(k) || failed.has(k) || T.store.get(k, null)) return;
  pending.add(k); queue.push(it); drawNext();
}
async function drawNext() {
  if (imgBusy || !queue.length) return;
  imgBusy = true;
  const it = queue.shift(), k = imgKey(it);
  const prompt = `英単語カード用のイラストを1枚描いてください。単語: "${it.w}"（${it.pos || ''}）。描くのは主な意味「${it.m}」の場面だけ` +
    (it.o ? `で、ほかの意味（${it.o}）は描かない。` : '。') +
    (it.ex ? `この例文の場面を描くとよい: "${it.ex}"。` : '') +
    `\n条件: 意味がひと目でわかる人や物の場面を、フラットでシンプルな絵にする。文字・数字・アルファベットは絵に入れない。` +
    `viewBox="0 0 200 200" の SVG 要素を1つだけ出力し、前置きや説明やコードブロックは書かない。図形は 40 個以内、塗りは単色、グラデーション・script・画像・リンクは使わない。背景は薄い色の四角で塗る。`;
  try {
    const svg = cleanSvg(await T.aiText(prompt));
    if (!svg) throw new Error('bad svg');
    T.store.set(k, svg);
    const cur = vs.tab === 'quiz' ? qItem : list[idx];
    if (cur && imgKey(cur) === k) showImage(cur);
  } catch { failed.add(k); }
  pending.delete(k); imgBusy = false;
  drawNext();
}

// ===== 読み上げ =====
let voices = [];
const loadVoices = () => { voices = synth ? synth.getVoices() : []; };
if (synth) { loadVoices(); synth.addEventListener?.('voiceschanged', loadVoices); }
const voiceFor = lang => lang === 'ja'
  ? voices.find(v => /^ja/i.test(v.lang))
  : (T.settings.accent && T.settings.accent !== 'any' && voices.find(v => v.lang.replace('_', '-').startsWith(T.settings.accent))) || voices.find(v => /^en[-_]US/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang));
const wait = ms => new Promise(r => setTimeout(r, ms));
function speak(text, lang, t, slow = 1) {
  return new Promise(res => {
    if (!synth || t !== tok || !text) return res();
    const u = new SpeechSynthesisUtterance(text), v = voiceFor(lang);
    if (v) u.voice = v;
    u.lang = v ? v.lang : (lang === 'ja' ? 'ja-JP' : 'en-US');
    u.rate = (T.settings.rate || 0.95) * slow;
    const to = setTimeout(res, (1500 + text.length * (lang === 'ja' ? 260 : 110)) / u.rate);
    u.onend = u.onerror = () => { clearTimeout(to); res(); };
    T.touch();
    synth.speak(u);
  });
}
function stop() { playing = false; tok++; if (synth) synth.cancel(); setPlayBtn(); }
const sayWord = it => { const t = ++tok; if (synth) synth.cancel(); speak(it.w, 'en', t); };

// ===== カード =====
function blankOut(ex, w) {
  const stem = w.length > 4 && /e$/.test(w) ? w.slice(0, -1) : w;
  const re = new RegExp('\\b' + stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[a-z]*', 'i');
  return re.test(ex) ? ex.replace(re, '_____') : ex;
}
function renderCard(it, o = {}) {
  showImage(it);
  $('#vNo').textContent = it.n ? 'No.' + String(it.n).padStart(3, '0') : '自分の単語';
  $('#vWord').textContent = o.hideWord ? '？' : it.w;
  $('#vPos').textContent = it.pos || ''; $('#vPos').hidden = !it.pos;
  $('#vMean').textContent = it.m;
  $('#vMean').classList.toggle('hid', !!o.hideMean);
  $('#vOther').textContent = o.hint || (o.hideMean || !it.o ? '' : 'ほかに：' + it.o);
  const ex = it.ex || '';
  $('#vEx').textContent = o.blank ? blankOut(ex, it.w) : ex;
  $('#vEx').classList.toggle('hid', !ex || !!o.hideEx);
  $('#vExJa').textContent = it.ja || '';
  $('#vExJa').classList.toggle('hid', !!o.hideJa || !it.ja);
  const nx = list[(idx + 1) % (list.length || 1)];
  if (nx) wantImage(nx);
}
function emptyCard() {
  $('#vImg').textContent = '✨';
  $('#vNo').textContent = '';
  $('#vWord').textContent = vs.set === 'weak' ? 'この範囲は全部覚えた！' : '単語がない';
  $('#vPos').hidden = true;
  $('#vMean').textContent = vs.set === 'mine' ? '「一覧」から自分の単語を追加してね' : '別の範囲を選んでね';
  $('#vMean').classList.remove('hid');
  $('#vOther').textContent = ''; $('#vEx').textContent = ''; $('#vExJa').textContent = '';
  $('#vCount').textContent = ''; $('#vCardCount').textContent = '';
  $('#vFront').hidden = $('#vBack').hidden = true;
}

// ===== 単語帳：絵を見て英単語を思い出す =====
function cardCount() {
  const k = list.filter(known).length;
  $('#vCardCount').textContent = list.length ? `${idx + 1} / ${list.length} · この範囲で覚えた ${k}語` : '';
}
function front() {
  stop(); revealed = false;
  const it = list[idx];
  if (!it) { emptyCard(); return; }
  renderCard(it, { hideWord: true, hideMean: true, hideEx: true, hideJa: true });
  $('#vFront').hidden = false; $('#vBack').hidden = true;
  cardCount();
}
function hint() {
  const it = list[idx]; if (!it || revealed) return;
  const n = it.w.replace(/[^a-zA-Z]/g, '').length;
  renderCard(it, { hideWord: true, hideMean: true, hideJa: true, blank: true, hint: `ヒント：${it.w[0]} で始まる ${n}文字・意味は「${it.m}」` });
}
function reveal() {
  const it = list[idx]; if (!it) return;
  revealed = true;
  renderCard(it, {});
  $('#vFront').hidden = true; $('#vBack').hidden = false;
  sayWord(it);
}
function grade(ok) {
  const it = list[idx]; if (!it || !revealed) return;
  const r = lv[it.id] || { lv: 0, ok: 0, ng: 0 };
  lv[it.id] = ok ? { lv: r.lv + 1, ok: r.ok + 1, ng: r.ng } : { lv: 0, ok: r.ok, ng: r.ng + 1 };
  T.store.set('cardLv', lv);
  idx = (idx + 1) % list.length;
  front(); updateHome();
}

// ===== 聞き流し =====
function setPlayBtn() { const b = $('#vPlay'); if (b) b.textContent = playing ? '⏸ 停止' : '▶ 再生'; }
function showListen() {
  const it = list[idx];
  $('#vCount').textContent = list.length ? `${idx + 1} / ${list.length}` : '';
  if (!it) { emptyCard(); return; }
  renderCard(it, {});
}
async function playLoop() {
  const t = ++tok;
  playing = true; setPlayBtn();
  while (playing && t === tok && list.length) {
    const it = list[idx];
    renderCard(it, { hideMean: vs.hide, hideJa: vs.hide });
    $('#vCount').textContent = `${idx + 1} / ${list.length}`;
    await speak(it.w, 'en', t); await wait(500);
    await speak(it.w, 'en', t, 0.85); await wait(vs.hide ? 1500 : 600);
    if (t !== tok) break;
    renderCard(it, { hideJa: true });
    if (vs.ja) { await speak(it.m, 'ja', t); await wait(500); }
    if (it.ex) {
      await speak(it.ex, 'en', t); await wait(600);
      if (t !== tok) break;
      $('#vExJa').classList.toggle('hid', !it.ja);
      if (vs.ja && it.ja) await speak(it.ja, 'ja', t);
    }
    await wait(1200);
    if (t !== tok || !playing) break;
    idx = (idx + 1) % list.length;
  }
}
function step(d) {
  const was = playing;
  stop();
  if (!list.length) return;
  idx = (idx + d + list.length) % list.length;
  if (vs.tab === 'cards') front();
  else if (was) playLoop(); else showListen();
}

// ===== クイズ：絵と穴あき例文から英単語を選ぶ =====
function pickWeighted() {
  const pool = list.filter(it => it.id !== qItem?.id), src = pool.length ? pool : list;
  const ws = src.map(it => 1 / (1 + levelOf(it) * 2));
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < src.length; i++) { r -= ws[i]; if (r <= 0) return src[i]; }
  return src[src.length - 1];
}
function quizNext() {
  stop();
  if (!list.length) { emptyCard(); $('#vChoices').innerHTML = ''; $('#vQNext').hidden = true; return; }
  qItem = pickWeighted(); qDone = false;
  const pool = (list.length >= 8 ? list : allWords()).filter(it => it.w.toLowerCase() !== qItem.w.toLowerCase());
  const others = [];
  for (const it of T.shuffle(pool)) { if (others.length === 3) break; if (!others.some(o => o.w === it.w)) others.push(it); }
  qItem.choices = T.shuffle([qItem, ...others]);
  renderCard(qItem, { hideWord: true, hideMean: !!qItem.ex, hideJa: true, blank: true });
  $('#vChoices').innerHTML = qItem.choices.map((c, i) => `<button class="ch" data-i="${i}"><span class="l">(${'ABCD'[i]})</span><span class="t">${esc(c.w)}</span></button>`).join('');
  $('#vQNext').hidden = true;
}
function quizAnswer(i) {
  if (qDone || !qItem) return;
  qDone = true;
  const ok = qItem.choices[i] === qItem, r = lv[qItem.id] || { lv: 0, ok: 0, ng: 0 };
  lv[qItem.id] = ok ? { lv: r.lv + 1, ok: r.ok + 1, ng: r.ng } : { lv: 0, ok: r.ok, ng: r.ng + 1 };
  T.store.set('cardLv', lv);
  document.querySelectorAll('#vChoices .ch').forEach((b, j) => {
    b.disabled = true;
    if (qItem.choices[j] === qItem) b.classList.add('ok'); else if (j === i) b.classList.add('ng');
  });
  renderCard(qItem, {});
  $('#vQNext').hidden = false;
  $('#vQNext').focus({ preventScroll: true });
  sayWord(qItem);
  updateHome();
}

// ===== 一覧と追加 =====
function renderList() {
  const ws = words();
  $('#vListCount').textContent = `${ws.length}語 · 覚えた ${ws.filter(known).length}語`;
  $('#vTable').innerHTML = `<ul class="vlist">${ws.map(it => {
    const n = levelOf(it), drawn = T.store.get(imgKey(it), null);
    return `<li><span class="e">${drawn ? '🖼️' : esc(it.e || '📝')}</span><span><span class="w">${it.n ? String(it.n).padStart(3, '0') + ' ' : ''}${esc(it.w)}</span><br><span class="m">${esc(it.m)}${it.o ? '／' + esc(it.o) : ''}</span></span>` +
      `<span><span class="lv${n >= 2 ? ' ok' : ''}">${n >= 2 ? '覚えた' : 'あと' + (2 - n) + '回'}</span>${it.src === 'mine' ? ` <button data-del="${esc(it.id)}">消す</button>` : ''}</span></li>`;
  }).join('')}</ul>`;
}
function saveMine() { T.store.set('myWords', mine.map(({ w, pos, m, o, e, ex, ja }) => ({ w, pos, m, o, e, ex, ja }))); }
function addWords() {
  const lines = $('#vAddText').value.split('\n').map(s => s.trim()).filter(Boolean);
  let n = 0;
  for (const line of lines) {
    const p = line.split(/\s*[,，、\t]\s*/);
    if (p.length < 2 || !p[0] || !p[1]) continue;
    if (mine.some(it => it.w.toLowerCase() === p[0].toLowerCase())) continue;
    mine.push(toMine({ w: p[0], m: p[1], ex: p[2], ja: p[3] }));
    n++;
  }
  saveMine();
  $('#vAddMsg').textContent = n ? `${n}語を追加したよ` : '追加できる行がなかった（「単語, 意味」の形で書いてね）';
  if (n) $('#vAddText').value = '';
  buildList(); renderList(); updateHome();
}

// ===== 画面 =====
function setTab(tab) {
  stop();
  vs.tab = tab; saveUi();
  document.querySelectorAll('.vtab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === tab)));
  $('#vCard').hidden = tab === 'list';
  $('#vCardsCtrl').hidden = tab !== 'cards';
  $('#vListenCtrl').hidden = $('#vListenOpts').hidden = tab !== 'listen';
  $('#vQuiz').hidden = tab !== 'quiz';
  $('#vList').hidden = tab !== 'list';
  if (tab === 'cards') front();
  if (tab === 'listen') showListen();
  if (tab === 'quiz') quizNext();
  if (tab === 'list') renderList();
}
function updateHome() {
  const el = $('#sv'); if (el) el.textContent = `覚えた ${BANK.filter(known).length} / ${BANK.length}語`;
}

$('#vRange').innerHTML = '<option value="0">001–1000 全部</option>' + Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}">${String(i * 100 + 1).padStart(3, '0')}–${String((i + 1) * 100).padStart(3, '0')}</option>`).join('');
document.querySelectorAll('.vtab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.v)));
$('#vRange').addEventListener('change', e => { vs.range = +e.target.value; saveUi(); stop(); list = []; buildList(); setTab(vs.tab); });
$('#vSet').addEventListener('change', e => { vs.set = e.target.value; saveUi(); stop(); list = []; buildList(); setTab(vs.tab); });
$('#vHint').addEventListener('click', hint);
$('#vReveal').addEventListener('click', reveal);
$('#vAgain').addEventListener('click', () => grade(false));
$('#vGot').addEventListener('click', () => grade(true));
$('#vSay').addEventListener('click', () => list[idx] && sayWord(list[idx]));
$('#vPlay').addEventListener('click', () => (playing ? (stop(), showListen()) : playLoop()));
$('#vPrev').addEventListener('click', () => step(-1));
$('#vNext').addEventListener('click', () => step(1));
$('#vJa').addEventListener('change', e => { vs.ja = e.target.checked; saveUi(); });
$('#vHide').addEventListener('change', e => { vs.hide = e.target.checked; saveUi(); });
$('#vShuffle').addEventListener('change', e => { vs.shuffle = e.target.checked; saveUi(); const was = playing; stop(); buildList(); if (was) playLoop(); else showListen(); });
$('#vChoices').addEventListener('click', e => { const b = e.target.closest('.ch'); if (b) quizAnswer(+b.dataset.i); });
$('#vQNext').addEventListener('click', quizNext);
$('#vAddBtn').addEventListener('click', addWords);
$('#vTable').addEventListener('click', e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  mine = mine.filter(it => it.id !== b.dataset.del);
  saveMine(); buildList(); renderList(); updateHome();
});
document.addEventListener('keydown', e => {
  if ($('#vocab').hidden || $('#setDlg').open || e.target.matches('input,select,textarea')) return;
  const k = e.key.toLowerCase();
  if (vs.tab === 'cards') {
    if ((k === ' ' || k === 'enter') && !revealed) { e.preventDefault(); reveal(); }
    else if (k === 'h' && !revealed) { e.preventDefault(); hint(); }
    else if (revealed && (k === '1' || k === 'n')) { e.preventDefault(); grade(false); }
    else if (revealed && (k === '2' || k === 'y' || k === 'enter')) { e.preventDefault(); grade(true); }
    else if (k === 'arrowright') { e.preventDefault(); step(1); }
    else if (k === 'arrowleft') { e.preventDefault(); step(-1); }
  } else if (vs.tab === 'listen') {
    if (k === ' ') { e.preventDefault(); $('#vPlay').click(); }
    else if (k === 'arrowright') { e.preventDefault(); step(1); }
    else if (k === 'arrowleft') { e.preventDefault(); step(-1); }
  } else if (vs.tab === 'quiz') {
    const i = 'abcd'.indexOf(k) >= 0 ? 'abcd'.indexOf(k) : '1234'.indexOf(k);
    if (!qDone && i >= 0) { e.preventDefault(); quizAnswer(i); }
    else if (qDone && (k === 'enter' || k === 'arrowright')) { e.preventDefault(); quizNext(); }
  }
});

window.TQvocab = {
  open() {
    T.stopDrill();
    $('#home').hidden = true; $('#quiz').hidden = true; $('#vocab').hidden = false;
    $('#vRange').value = String(vs.range); $('#vSet').value = vs.set;
    $('#vJa').checked = vs.ja; $('#vHide').checked = vs.hide; $('#vShuffle').checked = vs.shuffle;
    buildList(); setTab(vs.tab);
    window.scrollTo(0, 0);
  },
  close() { stop(); },
};
updateHome();
}
