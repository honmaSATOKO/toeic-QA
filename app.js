{
// ===== 保存まわり =====
const store = {
  get(k, d) { try { const v = localStorage.getItem('toeicqa.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('toeicqa.' + k, JSON.stringify(v)); } catch {} }
};
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const LET = ['A', 'B', 'C', 'D'];

const settings = Object.assign({ rate: 0.95, accent: 'any', showText: false, autoPlay: true, apiKey: '', model: 'claude-haiku-5-5' }, store.get('settings', {}));
const stats = Object.assign({ 1: [0, 0], 2: [0, 0], 5: [0, 0], best: 0 }, store.get('stats', {}));
let mistakes = store.get('mistakes', []);
let streak = 0;

// ===== 問題データを共通形式に =====
const fromP1 = r => ({ part: 1, emoji: r[0], scene: r[1], choices: r[2], ans: r[3], expl: r[4] });
const fromP2 = r => ({ part: 2, q: r[0], choices: r[1], ans: r[2], expl: r[3] });
const fromP5 = r => ({ part: 5, q: r[0], choices: r[1], ans: r[2], expl: r[3] });
const famItems = [];
for (const [words, sents] of window.P5_FAMILIES) {
  for (const [q, ans, code] of sents) {
    famItems.push({ part: 5, q, choices: words, ans, expl: `正解は ${words[ans]}。${window.P5_REASONS[code]}。選択肢が同じ語の品詞ちがいのときは、意味より先に空欄の位置で決める。` });
  }
}
const BANK = {
  1: window.BANK_P1.map(fromP1),
  2: window.BANK_P2.map(fromP2),
  5: window.BANK_P5.map(fromP5).concat(famItems)
};
// 一巡するまで同じ問題を出さない山札
const decks = { 1: [], 2: [], 5: [] };
const drawBank = p => { if (!decks[p].length) decks[p] = shuffle(BANK[p]); return decks[p].pop(); };

// ===== AI生成（任意） =====
const aiQ = { 1: [], 2: [], 5: [] };
const aiBusy = { 1: false, 2: false, 5: false };
let aiMsg = '';
const THEMES = ['オフィス業務', '出張・空港', 'ホテル', 'レストラン', '人事・採用', '経理・予算', '製造・工場', 'IT・システム', '小売店・買い物', '不動産・オフィス移転', 'イベント・会議', '広告・マーケティング', '物流・配送', '研修・セミナー', '顧客対応'];
const SPEC = {
  1: `TOEIC L&R Part 1（写真描写問題）を {n} 問。写真の代わりに場面を日本語1文で描写する。各問は {"emoji":"場面を表す絵文字2〜3個","scene":"写真に写っている内容を日本語1文で（人数・動作・物の位置が分かるように）","choices":["英語の描写文4つ"],"answer":正解の番号0〜3,"explanation":"日本語で正解の根拠と他の選択肢がなぜ違うか"}。誤答は「動作の取り違え」「写真にない物」「人がいないのに being+過去分詞」など本番の典型パターンで作る。`,
  2: `TOEIC L&R Part 2（応答問題）を {n} 問。各問は {"question":"英語の質問または発言1文","choices":["英語の応答3つ"],"answer":正解の番号0〜2,"explanation":"日本語で正解の根拠とひっかけの種類"}。疑問詞疑問文・Yes/No疑問文・否定疑問文・付加疑問文・選択疑問文・依頼・提案・平叙文をまんべんなく。誤答は「質問中の単語の繰り返し」「似た音の単語」「Wh疑問文にYes/No」「時制や疑問詞のずれ」で作る。間接的な正解（I haven't decided yet. / 質問返し）もときどき入れる。`,
  5: `TOEIC L&R Part 5（短文穴埋め問題）を {n} 問。各問は {"sentence":"空欄を ___ で示した英文","choices":["選択肢4つ"],"answer":正解の番号0〜3,"explanation":"日本語で文法的な根拠"}。品詞・動詞の形・前置詞と接続詞・代名詞・関係詞・語彙をまんべんなく。正解はひとつだけに決まるようにする。`
};
// Claude の中で開いたときはキー不要で Claude に頼める
let sampleFn = null;
if (window.claude && window.claude.use) {
  window.claude.use('sample').then(s => { if (s) { sampleFn = s; if (!$('#home').hidden) goHome(); } }).catch(() => {});
}
function aiReady() { return settings.aiOn !== false && (!!sampleFn || !!settings.apiKey.trim()); }
async function aiText(prompt) {
  if (sampleFn) {
    try { return (await sampleFn(prompt, { modelTier: 'quick' })).text; }
    catch (e) {
      if (e && e.code === 'not_granted') sampleFn = null;
      if (e && e.code === 'rate_limited') aiPauseUntil = Date.now() + 60000;
      if (!settings.apiKey.trim()) throw new Error(e && e.message || 'Claude に頼めなかった');
    }
  }
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': settings.apiKey.trim(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model: settings.model.trim() || 'claude-haiku-5-5', max_tokens: 3000, messages: [{ role: 'user', content: prompt }] })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || ('HTTP ' + res.status));
  return (data.content || []).map(c => c.text || '').join('');
}
let aiPauseUntil = 0;
async function aiFill(part) {
  if (!aiReady() || aiBusy[part] || aiQ[part].length >= 3 || Date.now() < aiPauseUntil) return;
  aiBusy[part] = true; setAiStatus('AI生成：問題を作成中…');
  const n = 5;
  const theme = shuffle(THEMES).slice(0, 2).join('と');
  const prompt = `${SPEC[part].replace('{n}', n)}\n難易度は TOEIC 500〜650点の人向け。テーマは「${theme}」を中心に。ビジネスや日常の自然な英語で、正解の位置は散らす。\n出力は JSON 配列だけ。前置きやコードブロックは書かない。`;
  try {
    const text = await aiText(prompt);
    const arr = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
    let added = 0;
    for (const o of arr) {
      const need = part === 2 ? 3 : 4;
      if (!Array.isArray(o.choices) || o.choices.length !== need || !(o.answer >= 0 && o.answer < need)) continue;
      const base = { part, choices: o.choices.map(String), ans: o.answer | 0, expl: String(o.explanation || ''), src: 'ai' };
      if (part === 1 && o.scene) aiQ[1].push({ ...base, emoji: String(o.emoji || '📷'), scene: String(o.scene) });
      if (part === 2 && o.question) aiQ[2].push({ ...base, q: String(o.question) });
      if (part === 5 && o.sentence && String(o.sentence).includes('_')) aiQ[5].push({ ...base, q: String(o.sentence) });
      added++;
    }
    setAiStatus(`AI生成：オン（Part ${part} を ${added} 問追加）`);
  } catch (e) {
    setAiStatus('AI生成：エラー → 内蔵問題で続行中（' + e.message + '）');
  } finally { aiBusy[part] = false; }
}
function setAiStatus(m) { aiMsg = m; const el = $('#aiStatus'); if (el) el.textContent = m; }

// ===== 読み上げ =====
// Claude の中で開いたときは Claude の自然な声、それ以外はブラウザの声（なるべく高品質なもの）
const synth = window.speechSynthesis;
let ttsApi = null;
if (window.claude && window.claude.use) window.claude.use('tts').then(t => { if (t) ttsApi = t; }).catch(() => {});
const CLAUDE_VOICES = ['airy', 'rounded', 'glassy', 'buttery'];
let allVoices = [];
const loadVoices = () => { allVoices = synth ? synth.getVoices() : []; };
if (synth) { loadVoices(); synth.addEventListener ? synth.addEventListener('voiceschanged', loadVoices) : (synth.onvoiceschanged = loadVoices); }
const GOOD = /enhanced|premium|natural|neural|siri|google|samantha|daniel|karen|moira|serena|kyoko|otoya/i;
function browserVoices(lang) {
  let pool = allVoices.filter(v => (lang === 'ja' ? /^ja/i : /^en/i).test(v.lang));
  if (lang !== 'ja') {
    const want = settings.accent !== 'any' ? settings.accent : null;
    const f = pool.filter(v => want ? v.lang.replace('_', '-').startsWith(want) : /^en-(US|GB|AU|CA)/i.test(v.lang.replace('_', '-')));
    if (f.length) pool = f;
  }
  const good = pool.filter(v => GOOD.test(v.name));
  return good.length ? good : pool;
}
const useClaude = () => !!ttsApi && settings.voiceMode !== 'browser';
// 1問ぶんの話者2人（Part 2 は質問と応答で声を変える）
function pickPair() {
  if (useClaude()) { const s = shuffle(CLAUDE_VOICES); return [{ c: s[0] }, { c: s[1] }]; }
  const s = shuffle(browserVoices('en'));
  return [{ b: s[0] || null }, { b: s[1] || s[0] || null }];
}
async function speakText(text, o = {}, live = () => true) {
  if (!text || !live()) return;
  touch();
  const lang = o.lang || 'en', rate = o.rate || settings.rate || 0.95;
  if (useClaude()) {
    try { await ttsApi.speak(text, { voice: o.who?.c || (lang === 'ja' ? 'rounded' : 'airy'), language: lang, rate: Math.min(1.5, Math.max(0.7, rate)) }); return; }
    catch (e) { if (!live()) return; if (e && e.code === 'not_granted') ttsApi = null; }
  }
  if (!synth || !live()) return;
  await new Promise(res => {
    const u = new SpeechSynthesisUtterance(text), v = o.who?.b || browserVoices(lang)[0];
    if (v) u.voice = v;
    u.lang = v ? v.lang : (lang === 'ja' ? 'ja-JP' : 'en-US');
    u.rate = rate;
    // 一部ブラウザで onend が来ないことがあるので、長さから見積もった時間で打ち切る
    const t = setTimeout(res, (1500 + text.length * (lang === 'ja' ? 260 : 110)) / rate);
    u.onend = u.onerror = () => { clearTimeout(t); res(); };
    synth.speak(u);
  });
}
function stopSpeech() { if (ttsApi) { try { ttsApi.stop(); } catch {} } if (synth) synth.cancel(); }
let playToken = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
const say = (text, who, tok) => speakText(text, { who }, () => tok === playToken);
async function playItem(it) {
  if (!synth && !ttsApi) { $('#playBtn').textContent = 'このブラウザは読み上げ非対応'; return; }
  const tok = ++playToken;
  stopSpeech();
  await wait(80);
  const [v1, v2] = it.voices || (it.voices = pickPair());
  const lis = $('#listen');
  if (lis) lis.classList.add('on');
  $('#playBtn').disabled = true;
  if (it.part === 2) { await say(it.q, v1, tok); await wait(700); }
  for (let i = 0; i < it.choices.length; i++) {
    if (tok !== playToken) break;
    if (lis) lis.textContent = '(' + LET[i] + ')';
    await say(LET[i] + '.', it.part === 2 ? v2 : v1, tok);
    await wait(150);
    await say(it.choices[i], it.part === 2 ? v2 : v1, tok);
    await wait(600);
  }
  if (tok === playToken) { $('#playBtn').disabled = false; if (lis) { lis.classList.remove('on'); lis.textContent = '♪'; } }
}
function stopAudio() { playToken++; stopSpeech(); }

// ===== 出題 =====
let mode = null, cur = null, done = false;
function nextItem() {
  if (mode === 'review') {
    if (!mistakes.length) return null;
    const m = mistakes[Math.floor(Math.random() * mistakes.length)];
    return { ...m, src: 'review' };
  }
  const part = mode === 'mix' ? [1, 2, 5][Math.floor(Math.random() * 3)] : +mode;
  aiFill(part);
  if (aiQ[part].length && Math.random() < 0.7) return aiQ[part].shift();
  return { ...drawBank(part), src: 'bank' };
}
function prepare(it) {
  // 選択肢の並びを毎回シャッフル
  const order = shuffle(it.choices.map((_, i) => i));
  return { ...it, orig: it, choices: order.map(i => it.choices[i]), ans: order.indexOf(it.ans), voices: null };
}
function show() {
  stopAudio();
  const raw = nextItem();
  if (!raw) { goHome(); $('#srcNote').textContent = '間違えた問題はいまゼロ。いいね。'; return; }
  cur = prepare(raw);
  render();
}
function render() {
  stopAudio();
  done = false;
  const raw = cur.orig;
  $('#qPart').textContent = 'Part ' + cur.part;
  $('#qSrc').textContent = raw.src === 'ai' ? 'AI生成' : raw.src === 'review' ? '復習' : '内蔵';
  $('#streak').textContent = streak >= 2 ? streak + '問連続正解' : '';
  const card = $('#card');
  if (cur.part === 1) {
    card.innerHTML = `<div class="scene"><span class="emoji" aria-hidden="true">${esc(cur.emoji)}</span><p>${esc(cur.scene)}</p></div><p class="inst">写真の代わりの場面説明。音声の (A)〜(D) から、この場面を正しく表すものを選ぶ。</p>`;
  } else if (cur.part === 2) {
    card.innerHTML = `<div class="listen" id="listen">♪</div><p class="inst">質問（または発言）のあとに流れる (A)〜(C) から、いちばん自然な応答を選ぶ。</p>`;
  } else {
    card.innerHTML = `<p class="sent">${esc(cur.q).replace(/_{2,}/, '<span class="blank">?</span>')}</p>`;
  }
  const listening = cur.part !== 5;
  $('#ctrl').hidden = !listening;
  const showT = !listening || settings.showText;
  const box = $('#choices');
  box.className = 'choices' + (showT ? '' : ' row');
  box.innerHTML = cur.choices.map((c, i) => `<button class="ch${showT ? '' : ' letter'}" data-i="${i}"><span class="l">(${LET[i]})</span>${showT ? `<span class="t">${esc(c)}</span>` : ''}</button>`).join('');
  $('#fb').hidden = true; $('#nextBtn').hidden = true;
  $('#home').hidden = true; $('#quiz').hidden = false;
  window.scrollTo(0, 0);
  if (listening && settings.autoPlay) playItem(cur);
}
function answer(i) {
  if (done || !cur) return;
  done = true;
  const ok = i === cur.ans;
  const p = cur.part;
  stats[p][1]++; if (ok) stats[p][0]++;
  streak = ok ? streak + 1 : 0;
  if (streak > stats.best) stats.best = streak;
  store.set('stats', stats);
  // 間違えた問題リスト
  const key = cur.orig.q || cur.orig.scene;
  if (!ok && !mistakes.some(m => (m.q || m.scene) === key)) { const { src, voices, ...m } = cur.orig; mistakes.push(m); if (mistakes.length > 300) mistakes.shift(); }
  if (ok && cur.src === 'review') mistakes = mistakes.filter(m => (m.q || m.scene) !== key);
  store.set('mistakes', mistakes);

  document.querySelectorAll('.ch').forEach((b, j) => {
    b.disabled = true;
    if (j === cur.ans) b.classList.add('ok'); else if (j === i) b.classList.add('ng');
  });
  const fb = $('#fb');
  fb.className = 'fb' + (ok ? '' : ' bad');
  let body = `<h2>${ok ? '正解！' : `不正解　正解は (${LET[cur.ans]})`}</h2>`;
  if (p === 2) body += `<p class="qtxt">${esc(cur.q)}</p>`;
  if (p !== 5) body += `<ol>${cur.choices.map((c, j) => `<li class="${j === cur.ans ? 'ans' : ''}">(${LET[j]}) ${esc(c)}</li>`).join('')}</ol>`;
  body += `<p class="ex">${esc(cur.expl)}</p>`;
  fb.innerHTML = body; fb.hidden = false;
  $('#nextBtn').hidden = false;
  $('#streak').textContent = streak >= 2 ? streak + '問連続正解' : '';
  updateStats();
  $('#nextBtn').focus({ preventScroll: true });
}

// ===== 勉強時間 =====
const time = Object.assign({ total: 0, days: {} }, store.get('time', {}));
let session = 0, lastAct = 0, dirty = 0;
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayKey = () => dayKey(new Date());
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const hm = s => { const m = Math.floor(s / 60); if (s > 0 && m === 0) return '1分未満'; return m < 60 ? `${m}分` : `${Math.floor(m / 60)}時間${m % 60}分`; };
const touch = () => { lastAct = Date.now(); };
function saveTime() { if (dirty) { store.set('time', time); dirty = 0; } }
setInterval(() => {
  const active = (!$('#quiz').hidden || !$('#vocab').hidden) && !$('#setDlg').open && document.visibilityState === 'visible' && Date.now() - lastAct < 180000;
  if (!active) return;
  const k = todayKey();
  session++; time.total++; time.days[k] = (time.days[k] || 0) + 1; dirty++;
  $('#timer').textContent = mmss(session);
  const vt = $('#vTimer'); if (vt) vt.textContent = mmss(session);
  if (dirty >= 10) saveTime();
}, 1000);
document.addEventListener('visibilitychange', saveTime);
window.addEventListener('pagehide', saveTime);
['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, touch, { passive: true }));
function renderTime() {
  const t = time.days[todayKey()] || 0;
  $('#timeBox').innerHTML = `<div><b>${hm(t)}</b><span>今日</span></div><div><b>${hm(time.total)}</b><span>累計</span></div>`;
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push([d, time.days[dayKey(d)] || 0]); }
  const max = Math.max(60, ...days.map(x => x[1]));
  $('#weekBars').innerHTML = days.map(([d, s], i) => `<div class="wk${i === 6 ? ' today' : ''}"><span>${i === 6 ? '今日' : `${d.getMonth() + 1}/${d.getDate()}`}</span><i class="${s ? '' : 'z'}" style="width:${s ? Math.max(2, s / max * 100) : 0}%"></i><span>${hm(s)}</span></div>`).join('');
}

// ===== 表示まわり =====
function pct(a) { return a[1] ? Math.round(a[0] / a[1] * 100) + '%' : '—'; }
function updateStats() {
  const tot = [stats[1][0] + stats[2][0] + stats[5][0], stats[1][1] + stats[2][1] + stats[5][1]];
  $('#statLine').textContent = `${tot[1]}問 · 正答率 ${pct(tot)} · 今日 ${hm(time.days[todayKey()] || 0)}`;
  renderTime();
  for (const p of [1, 2, 5]) $('#s' + p).textContent = stats[p][1] ? `${stats[p][1]}問 · ${pct(stats[p])}` : 'まだ解いてない';
  $('#sr').textContent = mistakes.length + '問';
  $('#statTable').innerHTML = `<table><tr><th>パート</th><th>解いた数</th><th>正解</th><th>正答率</th></tr>${[1, 2, 5].map(p => `<tr><td>Part ${p}</td><td>${stats[p][1]}</td><td>${stats[p][0]}</td><td>${pct(stats[p])}</td></tr>`).join('')}<tr><td>最高連続正解</td><td colspan="3">${stats.best}</td></tr></table>`;
}
function goHome() {
  stopAudio(); mode = null; saveTime();
  if (window.TQvocab) window.TQvocab.close();
  $('#quiz').hidden = true; $('#vocab').hidden = true; $('#home').hidden = false;
  const n = BANK[1].length + BANK[2].length + BANK[5].length;
  $('#srcNote').textContent = `内蔵問題 ${n}問（Part 1：${BANK[1].length} / Part 2：${BANK[2].length} / Part 5：${BANK[5].length}）を一巡ごとにシャッフル。` + (aiReady() ? `AI生成オン${sampleFn ? '（Claude が作成）' : ''}：これに加えて新しい問題が次々に作られる。` : settings.aiOn === false ? 'AI生成はオフ。' : '設定でAPIキーを入れると、AIが新しい問題を無限に作る。');
  updateStats();
}

// ===== イベント =====
document.querySelectorAll('.part').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.mode === 'vocab') { stopAudio(); session = 0; $('#timer').textContent = '0:00'; touch(); if (window.TQvocab) window.TQvocab.open(); return; }
  mode = b.dataset.mode;
  if (mode === 'review' && !mistakes.length) { $('#srcNote').textContent = '間違えた問題はまだないよ。'; return; }
  streak = 0; session = 0; $('#timer').textContent = '0:00'; touch(); show();
}));
$('#choices').addEventListener('click', e => { const b = e.target.closest('.ch'); if (b) answer(+b.dataset.i); });
$('#nextBtn').addEventListener('click', show);
$('#playBtn').addEventListener('click', () => cur && playItem(cur));
$('#homeBtn').addEventListener('click', goHome);
document.addEventListener('keydown', e => {
  if ($('#quiz').hidden || $('#setDlg').open || e.target.matches('input,select,textarea')) return;
  const k = e.key.toLowerCase();
  const idx = 'abcd'.indexOf(k) >= 0 ? 'abcd'.indexOf(k) : '1234'.indexOf(k);
  if (!done && idx >= 0 && idx < (cur?.choices.length || 0)) { e.preventDefault(); answer(idx); }
  else if (done && (k === 'enter' || k === 'arrowright')) { e.preventDefault(); show(); }
  else if (k === 'r' && cur && cur.part !== 5) { e.preventDefault(); playItem(cur); }
});

// 設定ダイアログ
const dlg = $('#setDlg');
function fillSettings() {
  $('#rate').value = settings.rate; $('#rateOut').textContent = (+settings.rate).toFixed(2);
  $('#voiceMode').value = settings.voiceMode || 'claude';
  $('#accent').value = settings.accent; $('#showText').checked = settings.showText; $('#autoPlay').checked = settings.autoPlay;
  $('#apiKey').value = settings.apiKey; $('#model').value = settings.model;
  $('#aiOn').checked = settings.aiOn !== false; $('#aiImg').checked = settings.aiImg !== false;
  setAiStatus(aiReady() ? (aiMsg || (sampleFn ? 'AI生成：オン（Claude が作成・キー不要）' : 'AI生成：オン（APIキー）')) : settings.aiOn === false ? 'AI生成：オフ' : 'AI生成：オフ（キー未入力。内蔵問題だけで動作中）');
  updateStats();
}
function saveSettings() {
  settings.rate = +$('#rate').value; settings.accent = $('#accent').value; settings.voiceMode = $('#voiceMode').value;
  settings.showText = $('#showText').checked; settings.autoPlay = $('#autoPlay').checked; settings.aiOn = $('#aiOn').checked; settings.aiImg = $('#aiImg').checked;
  const keyChanged = settings.apiKey !== $('#apiKey').value;
  settings.apiKey = $('#apiKey').value; settings.model = $('#model').value;
  if (keyChanged) { aiMsg = ''; }
  store.set('settings', settings);
  $('#rateOut').textContent = settings.rate.toFixed(2);
}
$('#setBtn').addEventListener('click', () => { fillSettings(); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });
$('#setForm').addEventListener('input', saveSettings);
dlg.addEventListener('close', () => { saveSettings(); if (!$('#home').hidden) goHome(); else if (cur && !done) render(); });
$('#resetBtn').addEventListener('click', () => {
  for (const p of [1, 2, 5]) stats[p] = [0, 0];
  stats.best = 0; mistakes = []; streak = 0;
  store.set('stats', stats); store.set('mistakes', mistakes); updateStats();
  $('#resetBtn').textContent = 'リセットしたよ';
});

// 単語機能（vocab.js）に渡す共通の道具
window.TQ = { store, settings, aiText, aiReady, touch, stopDrill: stopAudio, shuffle, esc, goHome, hasClaude: () => !!sampleFn, speak: speakText, stopSpeech, canSpeak: () => !!(synth || ttsApi) };

goHome();
}
