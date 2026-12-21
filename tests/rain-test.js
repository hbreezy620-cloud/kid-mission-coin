(() => {
  /* 🌧️ 단어·구구단 비 게임 검증: 브라우저 콘솔에 붙여 넣으면 결과를 돌려줍니다.
     사용법) console.log(__kmcRainTest())   또는   await copy(__kmcRainTest())
     화면·저장 기록을 초기화하므로 아이가 쓰는 기기에서는 돌리지 마세요. */
  const A = window.__kmc;
  if (!A || !A.rain) return { error: 'no rain hook' };
  const G = A.rain, W = A.words;
  const R = [];
  const ok = (name, cond, detail) => R.push({ name, pass: !!cond, detail: detail === undefined ? '' : String(detail) });
  const addD = (s, n) => {
    const [y, m, d] = s.split('-').map(Number);
    const t = new Date(y, m - 1, d + n, 12);
    return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D = '2026-11-18';
  const html = () => document.getElementById('view').innerHTML;
  // reset() 뒤 화면이 시작일을 '오늘'로 잡으므로, 기준 날짜와 시작일을 명시적으로 고정한다
  const resetAt = (iso, startISO) => { A.reset(); A.setDate(iso); A.state().words.start = startISO || iso; };

  // 진짜 영단어 퀴즈 흐름으로 n개를 맞힌 날 기록 만들기
  const study = (date, n) => {
    const list = W.ofDate(date);
    W.go('quiz', date);
    for (let i = 0; i < n; i++) { W.startAt(i); W.setInput(list[i].word); W.submit(); }
    return list;
  };
  // 게임 한 판 이어서 하기(정답만 계속 누름) — 20문제
  const playWin = () => {
    for (let k = 0; k < G.win; k++) {
      const st = G.state();
      if (st.phase !== 'play') break;
      const res = G.answer(st.correctIndex);
      if (res !== 'correct') return res;
    }
    return G.state().phase;
  };

  /* ===== 1. 단어 풀: 공부한 단어 우선 · 10개 미만은 초등 기본 단어 보충 ===== */
  ok('판 크기: 20문제 = 영어 단어 10 + 구구단 10', G.win === 20 && G.wordCount === 10 && G.mathCount === 10,
     JSON.stringify({ win: G.win, w: G.wordCount, m: G.mathCount }));
  resetAt(D);
  let P = G.pool();
  ok('공부 0개: 초등 기본 10개', P.studiedCount === 0 && P.pool.length === 10 && P.supplemented === 10,
     JSON.stringify({ s: P.studiedCount, p: P.pool.length, sup: P.supplemented }));
  ok('보충 단어는 모두 초등(stage 0)', P.pool.every(w => w.stage === 0));
  ok('보충 단어 중복 없음', new Set(P.pool.map(w => w.word.toLowerCase())).size === 10);
  ok('공부 0개 안내 문구', G.poolNote(P).indexOf('초등 기본 단어 10개') >= 0, G.poolNote(P));

  const L1 = W.ofDate(D);
  study(D, 3);                                  // 7개 중 3개만 맞힘
  P = G.pool();
  ok('3개 공부: studiedCount 3', P.studiedCount === 3, P.studiedCount);
  ok('3개 공부: 3개 + 기본 7개 보충', P.supplemented === 7 && P.pool.length === 10, P.supplemented + '/' + P.pool.length);
  ok('공부한 3단어가 풀에 포함', L1.slice(0, 3).every(w => P.pool.some(p => p.word === w.word)));
  ok('보충 7개는 공부한 단어와 안 겹침', new Set(P.pool.map(w => w.word.toLowerCase())).size === 10);
  ok('안내: 공부한 단어 3개 + 기본 단어 7개 보충', G.poolNote(P) === '공부한 단어 3개 + 기본 단어 7개 보충', G.poolNote(P));

  study(D, 7);                                  // 하루치 7개 완료(done)
  P = G.pool();
  ok('7개 완료: studiedCount 7 · 기본 3개 보충', P.studiedCount === 7 && P.supplemented === 3 && P.pool.length === 10,
     P.studiedCount + '/' + P.supplemented + '/' + P.pool.length);

  study(addD(D, 1), 3);                         // 다음 날 3개 더 (총 10)
  P = G.pool();
  ok('10개 공부: 보충 없음', P.studiedCount === 10 && P.supplemented === 0 && P.pool.length === 10,
     P.studiedCount + '/' + P.supplemented + '/' + P.pool.length);
  ok('안내: 공부한 단어 10개로 도전', G.poolNote(P) === '공부한 단어 10개로 도전! (10개를 골라 나와요)', G.poolNote(P));

  study(addD(D, 1), 7);                         // 다음 날 완료 (총 14)
  P = G.pool();
  ok('14개 공부: 풀 14개 · 보충 0', P.studiedCount === 14 && P.supplemented === 0 && P.pool.length === 14,
     P.studiedCount + '/' + P.pool.length);

  /* ===== 1-2. 한 판 구성: 단어 10 + 구구단 10, 섞어서 ===== */
  let T = G.buildTargets(P.pool);
  ok('buildTargets: 20문제(단어 10 + 구구단 10)',
     T.length === 20 && T.filter(t => t.kind === 'word').length === 10 && T.filter(t => t.kind === 'math').length === 10,
     T.map(t => t.kind[0]).join(''));
  ok('단어 문제 10개는 단어 풀에서 골고루 · 서로 다름',
     T.filter(t => t.kind === 'word').every(t => P.pool.some(w => w.word === t.word)) &&
     new Set(T.filter(t => t.kind === 'word').map(t => t.word.toLowerCase())).size === 10);
  ok('단어 문제에는 바닥에 보여 줄 한글 뜻(prompt)이 있음',
     T.filter(t => t.kind === 'word').every(t => t.prompt === t.meaning && t.meaning.length > 0));

  /* ===== 1-3. 구구단 문제: 2~12단 · 10~12단 대표 · 한 판에 중복 없음 ===== */
  let mathOk = true, mathDetail = '';
  const seenA = new Set(), seenB = new Set(), seenPairs = new Set();
  for (let r = 0; r < 300 && mathOk; r++) {
    const M = G.mathTargets();
    if (M.length !== 10) { mathOk = false; mathDetail = 'len ' + M.length; break; }
    const keys = new Set(), highAs = new Set();
    let high = 0, low = 0;
    for (const t of M) {
      if (t.kind !== 'math' || t.a < 2 || t.a > 12 || t.b < 1 || t.b > 9) { mathOk = false; mathDetail = JSON.stringify(t); break; }
      if (t.answer !== t.a * t.b || t.word !== String(t.answer)) { mathOk = false; mathDetail = 'ans ' + JSON.stringify(t); break; }
      if (t.prompt !== t.a + ' × ' + t.b + ' = ?') { mathOk = false; mathDetail = 'prompt ' + t.prompt; break; }
      const key = t.a + '×' + t.b;
      if (keys.has(key)) { mathOk = false; mathDetail = 'dup ' + key; break; }
      keys.add(key);
      seenPairs.add(key); seenA.add(t.a); seenB.add(t.b);
      if (t.a >= 10) { high++; highAs.add(t.a); } else low++;
    }
    if (high !== 4 || low !== 6) { mathOk = false; mathDetail = 'high/low ' + high + '/' + low; break; }
    if (highAs.size !== 3 || !highAs.has(10) || !highAs.has(11) || !highAs.has(12)) { mathOk = false; mathDetail = 'high tables ' + [...highAs].join(','); break; }
  }
  ok('구구단 10문제: 2~12단 · 10·11·12단 각각 나옴(10~12단 4문제 + 2~9단 6문제) · 중복 없음',
     mathOk, mathDetail);
  ok('구구단 전체 범위(2~12단 × 1~9) 고루 출제',
     seenA.size === 11 && seenB.size === 9 && seenPairs.size > 60,
     'a ' + seenA.size + ' b ' + seenB.size + ' pairs ' + seenPairs.size);
  ok('구구단 문제 형식: "a × b = ?" · 정답은 a×b', G.mathTargets().every(t => t.prompt.indexOf(' = ?') > 0 && t.answer === t.a * t.b));

  /* ===== 1-4. 구구단 오답 숫자: 양의 정수 · 정답/중복 없음 · 그럴듯한 수 ===== */
  let wrongOk = true, wd = '';
  for (let a = 2; a <= 12 && wrongOk; a++) {
    for (let b = 1; b <= 9 && wrongOk; b++) {
      const t = { a: a, b: b, answer: a * b };
      for (const need of [2, 3]) {
        const Wn = G.mathWrongs(t, need);
        if (Wn.length !== need) { wrongOk = false; wd = a + '×' + b + ' need ' + need + ' got ' + Wn.length; break; }
        if (new Set(Wn).size !== need) { wrongOk = false; wd = 'dup ' + a + '×' + b + ' ' + Wn.join(','); break; }
        if (!Wn.every(n => Number.isInteger(n) && n > 0 && n !== t.answer)) { wrongOk = false; wd = 'bad ' + a + '×' + b + ' ' + Wn.join(','); break; }
        if (!Wn.every(n => Math.abs(n - t.answer) <= 10 || n % a === 0 || n % b === 0)) { wrongOk = false; wd = 'far ' + a + '×' + b + ' ' + Wn.join(','); break; }
      }
    }
  }
  ok('구구단 오답 숫자: 모든 2~12단 × 1~9에서 2~3개 · 양의 정수 · 정답/중복 없음 · 가까운 곱셈 결과나 정답 근처',
     wrongOk, wd);

  /* ===== 2. 준비 화면 · 시작 · 현재 문제 ===== */
  resetAt(D);
  study(D, 3);
  A.setView('rain');
  let h = html();
  ok('준비 화면: 제목 · 20문제 안내 · 시작 버튼',
     h.indexOf('단어·구구단 비 내리기') >= 0 && h.indexOf('영어단어 + 구구단(2~12단) 20문제') >= 0 &&
     h.indexOf('공부한 단어 3개 + 기본 단어 7개 보충') >= 0 && h.indexOf('게임 시작') >= 0);
  ok('준비 화면: 구구단 2~12단 10문제 안내 · 20문제 코인 안내',
     h.indexOf('구구단 2~12단 10문제') >= 0 && h.indexOf('20문제를 맞히면 오늘 처음 한 번') >= 0);
  ok('탭에 단어·구구단 비 추가', document.getElementById('tabs').innerHTML.indexOf('data-view="rain"') >= 0 &&
     document.getElementById('tabs').innerHTML.indexOf('단어·<br>구구단 비') >= 0);
  ok('오늘 화면 게임 배너가 단어·구구단 20문제를 알려 줌', (() => {
    A.setView('today'); const t = html(); A.setView('rain');
    return t.indexOf('data-view="rain"') >= 0 && t.indexOf('단어·구구단 비 게임') >= 0 && t.indexOf('20개 맞히면 코인 +1') >= 0;
  })());

  G.start();
  let s = G.state();
  ok('시작: phase play', s.phase === 'play', s.phase);
  ok('시작: 점수 0 · 레벨 1 · 12초', s.score === 0 && s.level === 1 && s.duration === 12, JSON.stringify({ sc: s.score, lv: s.level, d: s.duration }));
  ok('한 판 20문제: 단어 10 + 구구단 10', s.targetKinds.length === 20 &&
     s.targetKinds.filter(k => k === 'word').length === 10 && s.targetKinds.filter(k => k === 'math').length === 10,
     s.targetKinds.map(k => k[0]).join(''));
  ok('1단계: 보기 3개 · 정답 1개', s.options === 3 && s.correctIndex >= 0, s.options + '/' + s.correctIndex);
  ok('정답 보기가 현재 문제 정답과 정확히 1개', s.optionWords.filter(w => w === s.targetWord).length === 1 &&
     s.optionWords[s.correctIndex] === s.targetWord, s.optionWords.join(',') + ' / ' + s.targetWord);
  ok('보기 중복 없음', new Set(s.optionWords.map(w => w.toLowerCase())).size === s.options);
  h = html();
  ok('놀이 화면: 보기 버튼 3개', (h.match(/data-act="rainTap"/g) || []).length === 3);
  ok('놀이 화면: 점수 0/20 · 속도 1/20', h.indexOf('id="rainScore">0<') >= 0 && h.indexOf('/ 20') >= 0 && h.indexOf('속도 1/20') >= 0);
  ok('놀이 화면: 현재 문제 종류에 맞는 바닥 안내', s.kind === 'math'
     ? (h.indexOf(s.targetPrompt) >= 0 && h.indexOf('정답 숫자를 눌러요!') >= 0)
     : (h.indexOf(s.targetMeaning) >= 0 && h.indexOf('이 뜻에 맞는 영어 단어를 눌러요!') >= 0), s.kind + ' / ' + s.targetPrompt);
  ok('놀이 화면: 떨어지는 보기 모두 표시', s.optionWords.every(w => h.indexOf('<span class="rw">' + esc(w) + '</span>') >= 0), s.optionWords.join(','));
  ok('놀이 화면: 라운드 안내에 구구단 10문제', h.indexOf('구구단 10문제') >= 0 && G.roundNote().indexOf('구구단 10문제') >= 0, G.roundNote());
  ok('놀이 화면: 그만하기 버튼', h.indexOf('data-act="rainQuit"') >= 0);
  ok('1번 문제 바닥 내용: ' + (s.kind === 'math' ? '구구단 식' : '한글 뜻'),
     s.kind === 'math'
       ? (s.targetPrompt === s.targetNum.a + ' × ' + s.targetNum.b + ' = ?' && html().indexOf(s.targetPrompt) >= 0)
       : (s.targetMeaning === W.all().find(w => w.word === s.targetWord).meaning && html().indexOf(s.targetMeaning) >= 0),
     s.kind + ' / ' + s.targetPrompt);

  /* ===== 3. 섞어서 나오기: 순서 무작위 · 40판 모두 같은 순서가 아님 ===== */
  resetAt(D); study(D, 3);
  const kindSeqs = new Set();
  let compOk = true;
  for (let r = 0; r < 40; r++) {
    G.start();
    const st = G.state();
    const wc = st.targetKinds.filter(k => k === 'word').length;
    const mc = st.targetKinds.filter(k => k === 'math').length;
    if (st.targetKinds.length !== 20 || wc !== 10 || mc !== 10) compOk = false;
    kindSeqs.add(st.targetKinds.map(k => k[0]).join(''));
  }
  const seqs = [...kindSeqs];
  const startsW = seqs.some(q => q[0] === 'w'), startsM = seqs.some(q => q[0] === 'm');
  const earlyMath = seqs.some(q => q.indexOf('m') < 10), earlyWord = seqs.some(q => q.indexOf('w') < 10);
  ok('40판 모두 20문제(단어 10 + 구구단 10)', compOk);
  ok('영어 단어·구구단이 섞여서 나옴(순서 무작위)', kindSeqs.size > 20 && startsW && startsM && earlyMath && earlyWord,
     'patterns ' + kindSeqs.size);

  /* ===== 4. 구구단 오답 누르기: 아깝다! · 계속 진행 ===== */
  resetAt(D); study(D, 3);
  G.start();
  const firstMath = G.state().targetKinds.indexOf('math');
  for (let k = 0; k < firstMath; k++) G.answer(G.state().correctIndex);
  let st0 = G.state();
  ok('구구단 문제 차례가 됨', st0.kind === 'math' && st0.targetNum && st0.targetWord === String(st0.targetNum.a * st0.targetNum.b),
     JSON.stringify({ kind: st0.kind, num: st0.targetNum, tw: st0.targetWord }));
  let hMath = html();
  ok('구구단 화면: 바닥에 "a × b = ?" · "정답 숫자를 눌러요!"',
     hMath.indexOf(st0.targetNum.a + ' × ' + st0.targetNum.b + ' = ?') >= 0 && hMath.indexOf('정답 숫자를 눌러요!') >= 0 &&
     hMath.indexOf('이 뜻에 맞는 영어 단어를 눌러요!') < 0, st0.targetPrompt);
  ok('구구단 화면: 떨어지는 보기가 모두 숫자(정답 1 + 오답)',
     st0.optionWords.length === st0.options && st0.optionWords.every(w => /^[1-9][0-9]*$/.test(w)) &&
     st0.optionWords[st0.correctIndex] === st0.targetWord, st0.optionWords.join(','));
  const mathWrongNums = st0.optionWords.filter(w => w !== st0.targetWord).map(Number);
  ok('구구단 오답 보기: 양의 정수 · 정답 아님 · 서로 다름',
     mathWrongNums.length === st0.options - 1 && mathWrongNums.every(n => n > 0 && n !== st0.targetAnswer) &&
     new Set(mathWrongNums).size === mathWrongNums.length, mathWrongNums.join(','));
  ok('구구단 오답 보기: 가까운 곱셈 결과나 정답 근처',
     mathWrongNums.every(n => Math.abs(n - st0.targetAnswer) <= 10 || n % st0.targetNum.a === 0 || n % st0.targetNum.b === 0),
     mathWrongNums.join(',') + ' / ans ' + st0.targetAnswer);
  let wi = (st0.correctIndex + 1) % st0.options;
  G.tick(0.5);
  const progA = G.state().progress;
  let r = G.answer(wi);
  s = G.state();
  ok('구구단 오답: wrong 반환', r === 'wrong', r);
  ok('구구단 오답: 점수 그대로 · 계속 놀이', s.score === st0.score && s.phase === 'play');
  ok('구구단 오답: 아깝다 횟수 +1', s.wrong === 1, s.wrong);
  ok('구구단 오답: "아깝다!" 표시', document.getElementById('rainMsg').textContent === '아깝다!' &&
     document.getElementById('rainMsg').className.indexOf('bad') >= 0, document.getElementById('rainMsg').textContent);
  ok('구구단 오답: 이미 없어진 오답은 무시', G.answer(wi) === 'ignored' && G.state().wrong === 1);
  ok('구구단 오답: 정답 숫자와 보기 그대로', G.state().targetWord === st0.targetWord && G.state().correctIndex === st0.correctIndex);
  G.tick(0.5);
  ok('구구단 오답 후에도 낙하는 계속', G.state().progress > progA, G.state().progress + ' vs ' + progA);
  ok('구구단 오답 뒤 정답 누르면 통과', G.answer(G.state().correctIndex) === 'correct' && G.state().score === st0.score + 1);
  ok('구구단 다음 문제로 넘어감', G.state().qi === firstMath + 1 && G.state().phase === 'play');

  /* ===== 5. 영어 단어 오답 누르기: 아깝다! · 계속 진행 ===== */
  resetAt(D); study(D, 3);
  G.start();
  const firstWord = G.state().targetKinds.indexOf('word');
  for (let k = 0; k < firstWord; k++) G.answer(G.state().correctIndex);
  st0 = G.state();
  ok('영어 단어 문제 차례가 됨', st0.kind === 'word' && st0.targetMeaning === W.all().find(w => w.word === st0.targetWord).meaning);
  h = html();
  ok('영어 단어 화면: 바닥에 한글 뜻 · "이 뜻에 맞는 영어 단어를 눌러요!"',
     h.indexOf(st0.targetMeaning) >= 0 && h.indexOf('이 뜻에 맞는 영어 단어를 눌러요!') >= 0 &&
     h.indexOf('정답 숫자를 눌러요!') < 0, st0.targetMeaning);
  wi = (st0.correctIndex + 1) % st0.options;
  r = G.answer(wi);
  s = G.state();
  ok('영어 단어 오답: wrong 반환 · 아깝다 +1 · 계속 놀이', r === 'wrong' && s.wrong === 1 && s.phase === 'play' && s.score === st0.score, r);
  ok('영어 단어 오답: "아깝다!" 표시', document.getElementById('rainMsg').textContent === '아깝다!');
  ok('영어 단어 오답 뒤 정답 누르면 통과', G.answer(G.state().correctIndex) === 'correct' && G.state().score === st0.score + 1);

  /* ===== 6. 20문제 완주: 문제마다 화면 확인 · 속도 상승 · 보기 3→4개 ===== */
  resetAt(D); study(D, 3); G.start();
  const levels = [], durations = [], counts = [], kinds = [];
  const mathKeys = new Set();
  let allValid = true, detail = '';
  for (let k = 0; k < 20; k++) {
    const st = G.state();
    if (st.phase !== 'play') { allValid = false; detail = 'phase ' + st.phase + ' at ' + k; break; }
    levels.push(st.level); durations.push(st.duration); counts.push(st.options); kinds.push(st.kind);
    const need = st.level <= 8 ? 3 : 4;
    if (st.options !== need) { allValid = false; detail = 'options ' + st.options + ' at level ' + st.level; break; }
    if (st.optionWords[st.correctIndex] !== st.targetWord) { allValid = false; detail = 'correct idx at ' + k; break; }
    if (st.optionWords.indexOf(st.targetWord) < 0) { allValid = false; detail = 'correct missing at ' + k; break; }
    if (new Set(st.optionWords.map(w => String(w).toLowerCase())).size !== st.options) { allValid = false; detail = 'dup option at ' + k; break; }
    const hh = html();
    if (st.kind === 'math') {
      const n = st.targetNum;
      if (!n || n.a < 2 || n.a > 12 || n.b < 1 || n.b > 9) { allValid = false; detail = 'range ' + JSON.stringify(n); break; }
      if (st.targetWord !== String(n.a * n.b) || st.targetAnswer !== n.a * n.b) { allValid = false; detail = 'ans ' + k; break; }
      if (st.targetPrompt !== n.a + ' × ' + n.b + ' = ?') { allValid = false; detail = 'prompt ' + st.targetPrompt; break; }
      if (hh.indexOf(st.targetPrompt) < 0) { allValid = false; detail = 'prompt not shown ' + st.targetPrompt; break; }
      if (hh.indexOf('정답 숫자를 눌러요!') < 0 || hh.indexOf('이 뜻에 맞는 영어 단어를 눌러요!') >= 0) { allValid = false; detail = 'math gcap at ' + k; break; }
      if (hh.indexOf(' num"') < 0 && !st.optionWords.every(w => hh.indexOf('<span class="rw">' + esc(w) + '</span>') >= 0)) { allValid = false; detail = 'math bubbles at ' + k; break; }
      if (!st.optionWords.every(w => /^[1-9][0-9]*$/.test(w))) { allValid = false; detail = 'non int option at ' + k; break; }
      if (!st.optionWords.every(w => hh.indexOf('<span class="rw">' + esc(w) + '</span>') >= 0)) { allValid = false; detail = 'bubble missing at ' + k; break; }
      const key = n.a + '×' + n.b;
      if (mathKeys.has(key)) { allValid = false; detail = 'dup math ' + key; break; }
      mathKeys.add(key);
    } else {
      if (!st.targetMeaning || st.targetMeaning !== W.all().find(w => w.word === st.targetWord).meaning) { allValid = false; detail = 'meaning ' + k; break; }
      if (hh.indexOf(st.targetMeaning) < 0) { allValid = false; detail = 'meaning not shown ' + st.targetMeaning; break; }
      if (hh.indexOf('이 뜻에 맞는 영어 단어를 눌러요!') < 0 || hh.indexOf('정답 숫자를 눌러요!') >= 0) { allValid = false; detail = 'word gcap at ' + k; break; }
      if (!st.optionWords.every(w => hh.indexOf('<span class="rw">' + esc(w) + '</span>') >= 0)) { allValid = false; detail = 'bubble missing at ' + k; break; }
    }
    if (k === 0 && (hh.indexOf('id="rainScore">0<') < 0 || hh.indexOf('속도 1/20') < 0)) { allValid = false; detail = 'hud start'; break; }
    if (k === 19 && hh.indexOf('/ 20') < 0) { allValid = false; detail = 'hud 20'; break; }
    if (G.answer(st.correctIndex) !== 'correct') { allValid = false; detail = 'answer failed at ' + k; break; }
  }
  s = G.state();
  ok('20문제 내내 보기·바닥 문제·보기 개수가 규칙대로', allValid, detail);
  ok('레벨 1→20 상승', levels.join(',') === '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20', levels.join(','));
  ok('속도가 점점 빨라짐(20단계 단조 감소)', durations.length === 20 && durations.every((d, i) => i === 0 || d < durations[i - 1]), durations.join(','));
  ok('1단계 12초 · 20단계 4.4초', durations[0] === 12 && durations[19] === 4.4, durations[0] + ' / ' + durations[19]);
  ok('속도 배열 20개(Y=20)와 진행 단계 일치', G.seconds.length === 20 &&
     Array.from({ length: 20 }, (_, i) => G.duration(i + 1)).join(',') === G.seconds.join(','));
  ok('1~8단계 보기 3개 · 9~20단계 보기 4개',
     counts.slice(0, 8).every(n => n === 3) && counts.slice(8).every(n => n === 4), counts.join(','));
  ok('한 판에 영어 단어 10문제 + 구구단 10문제', kinds.filter(k => k === 'word').length === 10 && kinds.filter(k => k === 'math').length === 10, kinds.join(','));
  ok('한 판 구구단 10문제 서로 다름', mathKeys.size === 10, [...mathKeys].join(' '));
  ok('20문제 맞히면 성공(win)', s.phase === 'win' && s.score === 20, JSON.stringify({ p: s.phase, sc: s.score }));
  const wordTargets = s.targets.filter((w, i) => s.targetKinds[i] === 'word');
  ok('라운드 영어 단어 10개는 모두 서로 다름', wordTargets.length === 10 && new Set(wordTargets.map(w => w.toLowerCase())).size === 10, wordTargets.join(','));

  /* ===== 7. 코인: 하루 한 번 +1 · 장부 기록 ===== */
  ok('승리 → 코인 +1', A.Logic.balance(A.state()) === 1, A.Logic.balance(A.state()));
  const led1 = A.state().ledger.filter(e => e.type === 'rain');
  ok('장부 rain 기록 1건', led1.length === 1);
  ok('장부 금액 1 · 날짜 오늘', led1[0].amount === 1 && led1[0].dateKey === D);
  ok('장부 문구', led1[0].label === '단어·구구단 비 게임 20개 완성', led1[0].label);
  h = html();
  ok('승리 화면: 성공! 20개를 모두 맞혔어요 · 코인 +1 안내',
     h.indexOf('성공! 20개를 모두 맞혔어요 🎉') >= 0 && h.indexOf('코인 +1') >= 0 && h.indexOf('20 / 20') >= 0);
  ok('승리 화면: 진행 점 20개 모두 켜짐', (h.match(/<i class="on"><\/i>/g) || []).length === 20 && (h.match(/<i class="/g) || []).length === 20,
     ((h.match(/<i class="/g) || []).length) + ' dots');
  ok('이번 주 모은 코인 합계에 포함', A.Logic.weekCoinTotal(A.state(), '2026-11-16') === 1, A.Logic.weekCoinTotal(A.state(), '2026-11-16'));
  ok('코인 = 100원 환산 그대로', A.Logic.balance(A.state()) * 100 === 100);

  G.start();
  ok('같은 날 두 번째 판도 20문제 성공', playWin() === 'win');
  s = G.state();
  ok('같은 날 두 번째 승리: 코인 지급 없음', s.coinWon === false && s.coinAlready === true, JSON.stringify({ cw: s.coinWon, ca: s.coinAlready }));
  ok('같은 날 잔액 그대로 1코인', A.Logic.balance(A.state()) === 1, A.Logic.balance(A.state()));
  ok('이미 받았어요 안내 표시', html().indexOf('오늘 게임 코인은 이미 받았어요') >= 0);
  ok('장부 rain 여전히 1건', A.state().ledger.filter(e => e.type === 'rain').length === 1);

  A.setDate(addD(D, 1));
  G.start();
  ok('다음 날 다시 20문제 성공', playWin() === 'win');
  s = G.state();
  ok('다음 날 코인 다시 +1 (총 2코인)', s.coinWon === true && A.Logic.balance(A.state()) === 2, A.Logic.balance(A.state()));
  ok('장부 rain 2건', A.state().ledger.filter(e => e.type === 'rain').length === 2);
  G.start(); playWin();
  ok('다음 날 두 번째 승리도 중복 없음', A.Logic.balance(A.state()) === 2 && A.state().ledger.filter(e => e.type === 'rain').length === 2);

  /* ===== 8. 실패: 바닥에 닿으면 아쉽다! 다시 도전 ===== */
  resetAt(D); study(D, 3); G.start();
  G.tick(11.9);
  ok('11.9초(1단계 12초)엔 아직 진행', G.state().phase === 'play', G.state().progress);
  G.tick(0.2);
  s = G.state();
  ok('바닥에 닿으면 실패', s.phase === 'fail' && s.progress === 1, JSON.stringify({ p: s.phase, pr: s.progress }));
  ok('실패 화면: 아쉽다! 다시 도전! · 점수 0 / 20 · 재도전 버튼',
     html().indexOf('아쉽다! 다시 도전!') >= 0 && html().indexOf('0 / 20') >= 0 && html().indexOf('data-act="rainStart"') >= 0);
  ok('실패 시 코인 없음', A.Logic.balance(A.state()) === 0);

  // 3개 맞히고(레벨 4 · 10.5초) 실패 → 점수 3 유지
  resetAt(D); study(D, 3); G.start();
  for (let k = 0; k < 3; k++) G.answer(G.state().correctIndex);
  s = G.state();
  const d4 = G.seconds[3];
  ok('3개 맞히면 레벨 4 · ' + d4 + '초', s.score === 3 && s.level === 4 && s.duration === d4, s.level + '/' + s.duration);
  G.tick(d4 - 0.1);
  ok(d4 - 0.1 + '초엔 아직 진행', G.state().phase === 'play');
  G.tick(0.2);
  ok(d4 + '초 지나면 실패 · 점수 3 보존', G.state().phase === 'fail' && G.state().score === 3 && html().indexOf('3 / 20') >= 0);

  /* ===== 9. 10개 이상 공부: 단어 문제는 공부한 단어만 사용 ===== */
  resetAt(addD(D, 1), D);                      // 오늘 = D+1, 단어 시작일 = D
  study(D, 7);                                 // 어제 학습(복습 → 코인 없음)
  study(addD(D, 1), 5);                        // 오늘 5개만 → 영단어 코인은 아직 없음
  const studied = G.studied();
  const studiedSet = new Set(studied.map(w => w.word));
  ok('공부한 단어 12개', studied.length === 12, studied.length);
  P = G.pool();
  ok('10개 이상: 보충 0 · 풀 12개', P.supplemented === 0 && P.pool.length === 12, P.supplemented + '/' + P.pool.length);
  ok('10개 이상: 풀이 전부 공부한 단어', P.pool.every(w => studiedSet.has(w.word)));
  G.start();
  s = G.state();
  const stWordTargets = s.targets.filter((w, i) => s.targetKinds[i] === 'word');
  ok('라운드 단어 10문제가 모두 공부한 단어', stWordTargets.length === 10 && stWordTargets.every(w => studiedSet.has(w)), stWordTargets.join(','));
  let onlyStudied = true;
  for (let k = 0; k < 20; k++) {
    const st = G.state();
    if (st.phase !== 'play') break;
    if (st.kind === 'word') {
      if (!st.optionWords.every(w => studiedSet.has(w))) onlyStudied = false;
      if (st.targetMeaning !== W.all().find(w => w.word === st.targetWord).meaning) onlyStudied = false;
    } else {
      if (!st.optionWords.every(w => /^[1-9][0-9]*$/.test(w))) onlyStudied = false;
    }
    G.answer(st.correctIndex);
  }
  ok('20문제 보기 구성이 모두 규칙대로(단어 보기는 공부한 단어)', onlyStudied);
  ok('10개 이상 공부했을 때도 승리 시 코인 +1', G.state().phase === 'win' && A.Logic.balance(A.state()) === 1, A.Logic.balance(A.state()));

  /* ===== 10. 정답 탭 직후 애니메이션 잠금(비동기 경로) ===== */
  resetAt(D); study(D, 3); G.start();
  s = G.state();
  ok('tap(correct) → correct 반환', G.tap(s.correctIndex) === 'correct');
  ok('정답 탭 직후 잠금', G.state().locked === true);
  const pr = G.state().progress;
  G.tick(5);
  ok('잠금 중에는 낙하 정지 · 실패 없음', G.state().progress === pr && G.state().phase === 'play');
  ok('잠금 중 추가 탭 무시', G.answer(0) === 'ignored');
  G.quit();
  ok('그만하기 → 준비 화면', G.state().phase === 'ready' && html().indexOf('게임 시작') >= 0);

  /* ===== 11. 기존 영단어 코인 · 미션 코인과 함께 ===== */
  resetAt(D);
  study(D, 7);                                 // 영단어 7문제 완주 → 코인 +1
  ok('영단어 코인 +1', A.Logic.balance(A.state()) === 1 && A.state().ledger.filter(e => e.type === 'words').length === 1);
  G.start(); playWin();
  ok('게임 코인까지 합산 2코인', A.Logic.balance(A.state()) === 2, A.Logic.balance(A.state()));
  ok('장부 종류 구분(words 1 · rain 1)',
     A.state().ledger.filter(e => e.type === 'words').length === 1 && A.state().ledger.filter(e => e.type === 'rain').length === 1);
  const Sm = A.state(), mon = '2026-11-16';
  A.Logic.addMission(Sm, mon, D, '양치하기', '🪥');
  const mid = Sm.weeks[mon].dayMissions[D][0].id;
  A.Logic.toggle(Sm, D, mid, D);
  ok('하루 미션 코인까지 합산 3코인', A.Logic.balance(Sm) === 3, A.Logic.balance(Sm));

  /* ===== 12. 초기화 · 저장 ===== */
  A.reset();
  ok('초기화 시 게임 상태도 준비 화면', G.state().phase === 'ready' && G.state().score === 0 && A.Logic.balance(A.state()) === 0);
  ok('저장 키는 kidMissionCoin.v1 그대로', !!JSON.parse(localStorage.getItem('kidMissionCoin.v1') || '{}'));

  return { failed: R.filter(x => !x.pass).length, total: R.length, results: R };
})()
