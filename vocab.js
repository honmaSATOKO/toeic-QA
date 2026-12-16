// 画像で単語：聞き流し・画像クイズ・自分の単語
{
const T = window.TQ;
const $ = s => document.querySelector(s);
const esc = T.esc;
const synth = window.speechSynthesis;

const BANK = window.BANK_VOCAB.map(r => ({ w: r[0], pos: r[1], m: r[2], e: r[3], ex: r[4], ja: r[5], src: 'bank' }));
let mine = T.store.get('myWords', []);
let lv = T.store.get('vocabLv', {});           // 単語 → {lv, ok, ng}
const vs = Object.assign({ tab: 'listen', set: 'all', ja: true, hide: false, shuffle: false }, T.store.get('vocabUi', {}));
let list = [], idx = 0, playing = false, tok = 0, qItem = null, qDone = false;

const key = w => w.toLowerCase();
const levelOf = w => (lv[key(w)] || { lv: 0 }).lv;
const known = w => levelOf(w) >= 2;
const saveUi = () => T.store.set('vocabUi', vs);
const allWords = () => BANK.concat(mine);
function words() {
  if (vs.set === 'bank') return BANK.slice();
  if (vs.set === 'mine') return mine.slice();
  if (vs.set === 'weak') return allWords().filter(it => !known(it.w));
  return allWords();
}
function buildList() {
  const cur = list[idx]?.w;
  list = vs.shuffle ? T.shuffle(words()) : words();
  const k = cur ? list.findIndex(it => it.w === cur) : -1;
  idx = k >= 0 ? k : 0;
}

// ===== 絵 =====
const imgKey = w => 'img.' + key(w);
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
function imgTag(svg) { return `<img alt="" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}">`; }
function showImage(it, box = $('#vImg')) {
  const svg = T.store.get(imgKey(it.w), null);
  if (svg) box.innerHTML = imgTag(svg);
  else { box.textContent = it.e || '📝'; wantImage(it); }
}
function wantImage(it) {
  if (!canDraw() || pending.has(it.w) || failed.has(it.w) || T.store.get(imgKey(it.w), null)) return;
  pending.add(it.w); queue.push(it); drawNext();
}
async function drawNext() {
  if (imgBusy || !queue.length) return;
  imgBusy = true;
  const it = queue.shift();
  const prompt = `英単語カード用のイラストを1枚描いてください。単語: "${it.w}"（意味: ${it.m}）。` +
    (it.ex ? `例文: "${it.ex}"。` : '') +
    `\n条件: 単語の意味がひと目でわかる場面や物を、フラットでシンプルな絵にする。文字・数字・アルファベットは絵に入れない。` +
    `viewBox="0 0 200 200" の SVG 要素を1つだけ出力し、前置きや説明やコードブロックは書かない。図形は 40 個以内、塗りは単色、グラデーション・script・画像・リンクは使わない。背景は薄い色の四角で塗る。`;
  try {
    const svg = cleanSvg(await T.aiText(prompt));
    if (!svg) throw new Error('bad svg');
    T.store.set(imgKey(it.w), svg);
    const cur = tabItem();
    if (cur && cur.w === it.w) showImage(cur);
    if (vs.tab === 'list') renderList();
  } catch { failed.add(it.w); }
  pending.delete(it.w); imgBusy = false;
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

// ===== カード =====
function renderCard(it, o = {}) {
  showImage(it);
  $('#vWord').textContent = o.hideWord ? '？' : it.w;
  $('#vPos').textContent = it.pos || '';
  $('#vPos').hidden = !it.pos;
  $('#vMean').textContent = it.m;
  $('#vMean').classList.toggle('hid', !!o.hideMean);
  const ex = it.ex || '';
  $('#vEx').textContent = o.blank ? blankOut(ex, it.w) : ex;
  $('#vEx').classList.toggle('hid', !ex);
  $('#vExJa').textContent = it.ja || '';
  $('#vExJa').classList.toggle('hid', !!o.hideJa || !it.ja);
  // 次の単語の絵を先に頼んでおく
  const nx = list[(idx + 1) % (list.length || 1)];
  if (nx) wantImage(nx);
}
function blankOut(ex, w) {
  const stem = w.length > 4 && /e$/.test(w) ? w.slice(0, -1) : w;
  const re = new RegExp('\\b' + stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[a-z]*', 'i');
  return re.test(ex) ? ex.replace(re, '_____') : ex;
}
const tabItem = () => (vs.tab === 'quiz' ? qItem : list[idx]);

// ===== 聞き流し =====
function setPlayBtn() { $('#vPlay').textContent = playing ? '⏸ 停止' : '▶ 再生'; }
function showListen() {
  const it = list[idx];
  $('#vCount').textContent = list.length ? `${idx + 1} / ${list.length}` : '';
  if (!it) { emptyCard(); return; }
  renderCard(it, { hideMean: vs.hide && playing, hideJa: vs.hide && playing });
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
    $('#vMean').classList.remove('hid');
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
  if (was) playLoop(); else showListen();
}

// ===== 画像クイズ =====
function pickWeighted() {
  const pool = list.filter(it => it.w !== qItem?.w);
  const src = pool.length ? pool : list;
  const ws = src.map(it => 1 / (1 + levelOf(it.w) * 2));
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < src.length; i++) { r -= ws[i]; if (r <= 0) return src[i]; }
  return src[src.length - 1];
}
function quizNext() {
  stop();
  if (!list.length) { emptyCard(); $('#vChoices').innerHTML = ''; $('#vQNext').hidden = true; return; }
  qItem = pickWeighted(); qDone = false;
  const others = T.shuffle(allWords().filter(it => key(it.w) !== key(qItem.w))).slice(0, 3);
  qItem.choices = T.shuffle([qItem, ...others]);
  renderCard(qItem, { hideWord: true, hideMean: !!qItem.ex, hideJa: true, blank: true });
  $('#vChoices').innerHTML = qItem.choices.map((c, i) => `<button class="ch" data-i="${i}"><span class="l">(${'ABCD'[i]})</span><span class="t">${esc(c.w)}</span></button>`).join('');
  $('#vQNext').hidden = true;
}
function quizAnswer(i) {
  if (qDone || !qItem) return;
  qDone = true;
  const ok = qItem.choices[i] === qItem, k = key(qItem.w), r = lv[k] || { lv: 0, ok: 0, ng: 0 };
  lv[k] = ok ? { lv: r.lv + 1, ok: r.ok + 1, ng: r.ng } : { lv: 0, ok: r.ok, ng: r.ng + 1 };
  T.store.set('vocabLv', lv);
  document.querySelectorAll('#vChoices .ch').forEach((b, j) => {
    b.disabled = true;
    if (qItem.choices[j] === qItem) b.classList.add('ok'); else if (j === i) b.classList.add('ng');
  });
  renderCard(qItem, {});
  $('#vQNext').hidden = false;
  $('#vQNext').focus({ preventScroll: true });
  const t = ++tok;
  speak(qItem.w, 'en', t);
  updateHome();
}

// ===== 単語リストと追加 =====
function renderList() {
  const ws = allWords();
  $('#vListCount').textContent = `全${ws.length}語 · 覚えた ${ws.filter(it => known(it.w)).length}語`;
  $('#vTable').innerHTML = `<ul class="vlist">${ws.map((it, i) => {
    const svg = T.store.get(imgKey(it.w), null), n = levelOf(it.w);
    return `<li><span class="e">${svg ? '🖼️' : esc(it.e || '📝')}</span><span><span class="w">${esc(it.w)}</span><br><span class="m">${esc(it.m)}</span></span>` +
      `<span><span class="lv${n >= 2 ? ' ok' : ''}">${n >= 2 ? '覚えた' : 'あと' + (2 - n) + '回'}</span>${it.src === 'mine' ? ` <button data-del="${i - BANK.length}">消す</button>` : ''}</span></li>`;
  }).join('')}</ul>`;
}
function addWords() {
  const lines = $('#vAddText').value.split('\n').map(s => s.trim()).filter(Boolean);
  let n = 0;
  for (const line of lines) {
    const p = line.split(/\s*[,，、\t]\s*/);
    if (p.length < 2 || !p[0] || !p[1]) continue;
    if (allWords().some(it => key(it.w) === key(p[0]))) continue;
    mine.push({ w: p[0], pos: '', m: p[1], e: '📝', ex: p[2] || '', ja: p[3] || '', src: 'mine' });
    n++;
  }
  T.store.set('myWords', mine.map(({ w, pos, m, e, ex, ja }) => ({ w, pos, m, e, ex, ja, src: 'mine' })));
  $('#vAddMsg').textContent = n ? `${n}語を追加したよ` : '追加できる行がなかった（「単語, 意味」の形で書いてね）';
  if (n) $('#vAddText').value = '';
  buildList(); renderList(); updateHome();
}

// ===== 画面 =====
function emptyCard() {
  $('#vImg').textContent = '✨';
  $('#vWord').textContent = vs.set === 'weak' ? '全部覚えた！' : '単語がない';
  $('#vPos').hidden = true;
  $('#vMean').textContent = vs.set === 'mine' ? '「単語リスト」から自分の単語を追加してね' : '別の単語セットを選んでね';
  $('#vMean').classList.remove('hid');
  $('#vEx').textContent = ''; $('#vExJa').textContent = '';
  $('#vCount').textContent = '';
}
function setTab(tab) {
  stop();
  vs.tab = tab; saveUi();
  document.querySelectorAll('.vtab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === tab)));
  $('#vCard').hidden = tab === 'list';
  $('#vListenCtrl').hidden = $('#vListenOpts').hidden = tab !== 'listen';
  $('#vQuiz').hidden = tab !== 'quiz';
  $('#vList').hidden = tab !== 'list';
  $('#vSet').parentElement.hidden = tab === 'list';
  if (tab === 'listen') showListen();
  if (tab === 'quiz') quizNext();
  if (tab === 'list') renderList();
}
function updateHome() {
  const ws = allWords();
  const el = $('#sv'); if (el) el.textContent = `覚えた ${ws.filter(it => known(it.w)).length} / ${ws.length}語`;
}

document.querySelectorAll('.vtab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.v)));
$('#vSet').addEventListener('change', e => { vs.set = e.target.value; saveUi(); stop(); buildList(); setTab(vs.tab); });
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
  mine.splice(+b.dataset.del, 1);
  T.store.set('myWords', mine);
  buildList(); renderList(); updateHome();
});
document.addEventListener('keydown', e => {
  if ($('#vocab').hidden || $('#setDlg').open || e.target.matches('input,select,textarea')) return;
  const k = e.key.toLowerCase();
  if (vs.tab === 'listen') {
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
    $('#vSet').value = vs.set; $('#vJa').checked = vs.ja; $('#vHide').checked = vs.hide; $('#vShuffle').checked = vs.shuffle;
    buildList(); setTab(vs.tab);
    window.scrollTo(0, 0);
  },
  close() { stop(); },
};
updateHome();
}
