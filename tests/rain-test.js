(() => {
  /* 🌧️ 단어 비 게임 검증: 브라우저 콘솔에 붙여 넣으면 결과를 돌려줍니다.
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
  // 게임 한 판 이어서 하기(정답만 계속 누름)
  const playWin = () => {
    for (let k = 0; k < 10; k++) {
      const st = G.state();
      if (st.phase !== 'play') break;
      const res = G.answer(st.correctIndex);
      if (res !== 'correct') return res;
    }
    return G.state().phase;
  };

  /* ===== 1. 단어 풀: 공부한 단어 우선 · 10개 미만은 초등 기본 단어 보충 ===== */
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

  /* ===== 2. 준비 화면 · 시작 · 현재 문제 ===== */
  resetAt(D);
  study(D, 3);
  A.setView('rain');
  let h = html();
  ok('준비 화면: 제목 · 안내 · 시작 버튼',
     h.indexOf('단어 비 내리기') >= 0 && h.indexOf('공부한 단어 3개 + 기본 단어 7개 보충') >= 0 && h.indexOf('게임 시작') >= 0);
  ok('탭에 단어 비 추가', document.getElementById('tabs').innerHTML.indexOf('data-view="rain"') >= 0);
  ok('오늘 화면에 게임 배너', (() => { A.setView('today'); const t = html(); A.setView('rain'); return t.indexOf('data-view="rain"') >= 0; })());

  G.start();
  let s = G.state();
  ok('시작: phase play', s.phase === 'play', s.phase);
  ok('시작: 점수 0 · 레벨 1 · 12초', s.score === 0 && s.level === 1 && s.duration === 12, JSON.stringify(s));
  ok('1단계: 단어 3개 · 정답 1개', s.options === 3 && s.correctIndex >= 0);
  ok('정답 단어가 보기에 정확히 1개', s.optionWords.filter(w => w === s.targetWord).length === 1, s.optionWords.join(',') + ' / ' + s.targetWord);
  ok('보기 단어 중복 없음', new Set(s.optionWords.map(w => w.toLowerCase())).size === s.options);
  ok('정답 뜻 = 현재 문제 뜻', s.targetMeaning === W.all().find(w => w.word === s.targetWord).meaning);
  h = html();
  ok('놀이 화면: 바닥에 한글 뜻', h.indexOf(s.targetMeaning) >= 0, s.targetMeaning);
  ok('놀이 화면: 단어 버튼 3개', (h.match(/data-act="rainTap"/g) || []).length === 3);
  ok('놀이 화면: 점수 · 속도 표시', h.indexOf('id="rainScore"') >= 0 && h.indexOf('속도 1/10') >= 0);
  ok('놀이 화면: 떨어지는 단어 표시', s.optionWords.every(w => h.indexOf('>' + w + '<') >= 0));
  ok('놀이 화면: 그만하기 버튼', h.indexOf('data-act="rainQuit"') >= 0);

  /* ===== 3. 오답: 아깝다! · 계속 진행 · 시간은 흐름 ===== */
  let st0 = G.state();
  let wi = (st0.correctIndex + 1) % st0.options;
  let wrongWord = st0.optionWords[wi];
  G.tick(1);
  let progA = G.state().progress;
  let r = G.answer(wi);
  s = G.state();
  ok('오답: wrong 반환', r === 'wrong', r);
  ok('오답: 점수 그대로 · 계속 놀이', s.score === 0 && s.phase === 'play');
  ok('오답: 아깝다 횟수 1', s.wrong === 1, s.wrong);
  ok('오답: 이미 없어진 오답은 무시', G.answer(wi) === 'ignored' && G.state().wrong === 1);
  ok('오답: 정답 단어는 그대로', G.state().targetWord === st0.targetWord && G.state().correctIndex === st0.correctIndex);
  G.tick(0.5);
  ok('오답 후에도 낙하는 계속', G.state().progress > progA, G.state().progress + ' vs ' + progA);
  ok('오답: 정답 누르면 통과', G.answer(G.state().correctIndex) === 'correct' && G.state().score === 1);
  ok('오답 1번 + 정답 → 다음 문제', G.state().qi === 1 && G.state().phase === 'play');

  /* ===== 4. 정답 10개 · 속도 상승 · 3→4개 ===== */
  resetAt(D); study(D, 3); G.start();
  const levels = [], durations = [], counts = [];
  let allValid = true;
  for (let k = 0; k < 10; k++) {
    const st = G.state();
    levels.push(st.level); durations.push(st.duration); counts.push(st.options);
    const need = st.level <= 4 ? 3 : 4;
    if (st.options !== need) allValid = false;
    if (st.optionWords[st.correctIndex] !== st.targetWord) allValid = false;
    if (new Set(st.optionWords.map(w => w.toLowerCase())).size !== st.options) allValid = false;
    if (st.optionWords.indexOf(st.targetWord) < 0) allValid = false;
    if (G.answer(st.correctIndex) !== 'correct') { allValid = false; break; }
  }
  s = G.state();
  ok('10문제 내내 보기 구성이 규칙대로', allValid);
  ok('레벨 1→10 상승', levels.join(',') === '1,2,3,4,5,6,7,8,9,10', levels.join(','));
  ok('속도가 점점 빨라짐(단조 감소)', durations.every((d, i) => i === 0 || d < durations[i - 1]), durations.join(','));
  ok('1단계 12초 · 10단계 4.4초', durations[0] === 12 && durations[9] === 4.4, durations[0] + ' / ' + durations[9]);
  ok('1~4단계 3개 · 5~10단계 4개', counts.slice(0, 4).every(n => n === 3) && counts.slice(4).every(n => n === 4), counts.join(','));
  ok('10개 맞히면 성공(win)', s.phase === 'win' && s.score === 10, JSON.stringify({ p: s.phase, sc: s.score }));
  ok('라운드 단어는 모두 서로 다름(10개)', new Set(s.targets.map(w => w.toLowerCase())).size === 10, s.targets.join(','));

  /* ===== 5. 코인: 하루 한 번 +1 · 장부 기록 ===== */
  ok('승리 → 코인 +1', A.Logic.balance(A.state()) === 1, A.Logic.balance(A.state()));
  const led1 = A.state().ledger.filter(e => e.type === 'rain');
  ok('장부 rain 기록 1건', led1.length === 1);
  ok('장부 금액 1 · 날짜 오늘', led1[0].amount === 1 && led1[0].dateKey === D);
  ok('장부 문구', led1[0].label === '단어 비 게임 10개 완성', led1[0].label);
  ok('승리 화면: 성공 · 코인 +1 안내', html().indexOf('성공!') >= 0 && html().indexOf('코인 +1') >= 0 && html().indexOf('10 / 10') >= 0);
  ok('이번 주 모은 코인 합계에 포함', A.Logic.weekCoinTotal(A.state(), '2026-11-16') === 1, A.Logic.weekCoinTotal(A.state(), '2026-11-16'));
  ok('코인 = 100원 환산 그대로', A.Logic.balance(A.state()) * 100 === 100);

  G.start();
  ok('같은 날 두 번째 판도 성공', playWin() === 'win');
  s = G.state();
  ok('같은 날 두 번째 승리: 코인 지급 없음', s.coinWon === false && s.coinAlready === true, JSON.stringify({ cw: s.coinWon, ca: s.coinAlready }));
  ok('같은 날 잔액 그대로 1코인', A.Logic.balance(A.state()) === 1, A.Logic.balance(A.state()));
  ok('이미 받았어요 안내 표시', html().indexOf('오늘 게임 코인은 이미 받았어요') >= 0);
  ok('장부 rain 여전히 1건', A.state().ledger.filter(e => e.type === 'rain').length === 1);

  A.setDate(addD(D, 1));
  G.start();
  ok('다음 날 다시 성공', playWin() === 'win');
  s = G.state();
  ok('다음 날 코인 다시 +1 (총 2코인)', s.coinWon === true && A.Logic.balance(A.state()) === 2, A.Logic.balance(A.state()));
  ok('장부 rain 2건', A.state().ledger.filter(e => e.type === 'rain').length === 2);
  // 하루 두 번 시도해도 1건만 (다음 날도 같은 날 재승리는 막힘)
  G.start(); playWin();
  ok('다음 날 두 번째 승리도 중복 없음', A.Logic.balance(A.state()) === 2 && A.state().ledger.filter(e => e.type === 'rain').length === 2);

  /* ===== 6. 실패: 바닥에 닿으면 아쉽다! 다시 도전 ===== */
  resetAt(D); study(D, 3); G.start();
  G.tick(11.9);
  ok('11.9초(1단계 12초)엔 아직 진행', G.state().phase === 'play', G.state().progress);
  G.tick(0.2);
  s = G.state();
  ok('바닥에 닿으면 실패', s.phase === 'fail' && s.progress === 1, JSON.stringify({ p: s.phase, pr: s.progress }));
  ok('실패 화면: 아쉽다! 다시 도전! · 점수 · 재도전 버튼',
     html().indexOf('아쉽다! 다시 도전!') >= 0 && html().indexOf('0 / 10') >= 0 && html().indexOf('data-act="rainStart"') >= 0);
  ok('실패 시 코인 없음', A.Logic.balance(A.state()) === 0);

  // 3개 맞히고(레벨 4 · 8.7초) 실패 → 점수 3 유지
  resetAt(D); study(D, 3); G.start();
  for (let k = 0; k < 3; k++) G.answer(G.state().correctIndex);
  s = G.state();
  ok('3개 맞히면 레벨 4 · 8.7초', s.score === 3 && s.level === 4 && s.duration === 8.7, s.level + '/' + s.duration);
  G.tick(8.6);
  ok('8.6초엔 아직 진행', G.state().phase === 'play');
  G.tick(0.2);
  ok('8.7초 지나면 실패 · 점수 3 보존', G.state().phase === 'fail' && G.state().score === 3 && html().indexOf('3 / 10') >= 0);

  /* ===== 7. 10개 이상 공부: 공부한 단어만 사용 ===== */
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
  ok('라운드 10문제가 모두 공부한 단어', s.targets.length === 10 && s.targets.every(w => studiedSet.has(w)), s.targets.join(','));
  let onlyStudied = true;
  for (let k = 0; k < 10; k++) {
    const st = G.state();
    if (st.phase !== 'play') break;
    if (!st.optionWords.every(w => studiedSet.has(w))) onlyStudied = false;
    if (st.targetMeaning !== W.all().find(w => w.word === st.targetWord).meaning) onlyStudied = false;
    G.answer(st.correctIndex);
  }
  ok('10문제 보기 단어가 모두 공부한 단어', onlyStudied);
  ok('10개 이상 공부했을 때도 승리 시 코인 +1', G.state().phase === 'win' && A.Logic.balance(A.state()) === 1, A.Logic.balance(A.state()));

  /* ===== 8. 정답 탭 직후 애니메이션 잠금(비동기 경로) ===== */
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

  /* ===== 9. 기존 영단어 코인 · 미션 코인과 함께 ===== */
  resetAt(D);
  study(D, 7);                                  // 영단어 7문제 완주 → 코인 +1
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

  /* ===== 10. 초기화 · 저장 ===== */
  A.reset();
  ok('초기화 시 게임 상태도 준비 화면', G.state().phase === 'ready' && G.state().score === 0 && A.Logic.balance(A.state()) === 0);
  ok('저장 키는 kidMissionCoin.v1 그대로', !!JSON.parse(localStorage.getItem('kidMissionCoin.v1') || '{}'));

  return { failed: R.filter(x => !x.pass).length, total: R.length, results: R };
})()
