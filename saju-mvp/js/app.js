/* app.js — 입력 폼 · 결과 렌더 · 클릭 트래킹 */
(function () {
  'use strict';
  const CFG = window.SAJU_CONFIG || {};
  const $ = function (id) { return document.getElementById(id); };
  const esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // ---------- 로컬 통계 (익명) ----------
  const STATS_KEY = 'saju_mvp_stats_v1';
  function loadStats() {
    try { return JSON.parse(localStorage.getItem(STATS_KEY)) || { preview_opens: 0, buy_clicks: 0, events: [] }; }
    catch (e) { return { preview_opens: 0, buy_clicks: 0, events: [] }; }
  }
  function saveStats(s) {
    s.events = (s.events || []).slice(-200);
    try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); } catch (e) { /* 사파리 사생활 모드 등 */ }
  }
  function todayStr() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function trackLocal(type, meta) {
    const s = loadStats();
    if (type === 'preview') s.preview_opens = (s.preview_opens || 0) + 1;
    if (type === 'buy_click') s.buy_clicks = (s.buy_clicks || 0) + 1;
    s.events.push(Object.assign({ type: type, t: new Date().toISOString(), day: todayStr() }, meta || {}));
    saveStats(s);
  }
  function trackRemote(key) {
    if (!CFG.counterBase) return;
    const url = CFG.counterBase + '/hit/' + encodeURIComponent(CFG.ns) + '/' + encodeURIComponent(key);
    try { fetch(url, { mode: 'cors', cache: 'no-store' }).catch(function () {}); } catch (e) { /* noop */ }
  }

  // ---------- 폼 동작 ----------
  const form = $('formCard');
  const calSolar = $('calSolar'), calLunar = $('calLunar');
  const leapWrap = $('leapWrap'), leapMonth = $('leapMonth');
  const timeUnknown = $('timeUnknown'), birthTime = $('birthTime');
  const errBox = $('formErr');

  function syncCalendarUI() {
    const lunar = calLunar.checked;
    leapWrap.style.display = lunar ? 'inline-flex' : 'none';
    if (!lunar) leapMonth.checked = false;
  }
  calSolar.addEventListener('change', syncCalendarUI);
  calLunar.addEventListener('change', syncCalendarUI);
  timeUnknown.addEventListener('change', function () {
    birthTime.disabled = timeUnknown.checked;
    if (timeUnknown.checked) birthTime.value = '';
  });
  syncCalendarUI();

  function showError(msg) {
    errBox.textContent = msg;
    errBox.classList.add('show');
    errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function clearError() { errBox.classList.remove('show'); errBox.textContent = ''; }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    clearError();

    const dateVal = $('birthDate').value;
    if (!dateVal) return showError('생년월일을 입력해 주세요.');
    const dm = dateVal.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!dm) return showError('생년월일 형식이 올바르지 않습니다.');
    const year = +dm[1], month = +dm[2], day = +dm[3];
    const calendar = calLunar.checked ? 'lunar' : 'solar';
    if (calendar === 'lunar' && (year < 1900 || year > 2050)) return showError('음력 변환은 1900~2050년까지 지원합니다. 양력으로 바꿔 입력해 주세요.');

    let hour = null, minute = null;
    if (!timeUnknown.checked) {
      if (!birthTime.value) return showError('출생시간을 입력하거나, 모르면 ‘출생시간을 몰라요’를 체크해 주세요.');
      const tm = birthTime.value.match(/^(\d{2}):(\d{2})$/);
      if (!tm) return showError('출생시간 형식이 올바르지 않습니다.');
      hour = +tm[1]; minute = +tm[2];
    }
    if (!$('agree1').checked || !$('agree2').checked || !$('agree3').checked) {
      return showError('필수 동의 3가지를 모두 체크해 주세요.');
    }
    const email = $('email').value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('이메일 형식이 올바르지 않습니다. (선택 입력)');

    const inp = {
      year: year, month: month, day: day, calendar: calendar, leapMonth: leapMonth.checked,
      hour: hour, minute: minute, gender: $('gender').value,
      region: $('region').value || null, useTrueSolar: true
    };
    let result;
    try {
      result = window.SajuEngine.computeSaju(inp);
    } catch (e) {
      return showError(e.message || '계산 중 문제가 발생했습니다. 입력값을 확인해 주세요.');
    }
    const category = (document.querySelector('input[name="category"]:checked') || {}).value || '재물·사업';
    const concern = $('concern').value.trim().slice(0, 60);
    const report = window.SajuInterpret.buildReport(result, category, concern);

    renderResult(result, report);

    // 익명 통계: 맛보기 열람 1회(세션당 1회 원격 +1) · 개인정보 미포함
    trackLocal('preview', { category: category, time_known: result.input.time_known, lunar: calendar === 'lunar' });
    try {
      if (!sessionStorage.getItem('saju_mvp_preview_counted')) {
        sessionStorage.setItem('saju_mvp_preview_counted', '1');
        trackRemote(CFG.keys.preview);
      }
    } catch (e) { /* noop */ }

    $('result').classList.add('show');
    $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('againBtn').addEventListener('click', function () {
    $('result').classList.remove('show');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  $('printBtn').addEventListener('click', function () { window.print(); });

  // ---------- 결과 렌더 ----------
  function renderResult(result, r) {
    $('birthLine').textContent = r.birth_line;
    $('resultMeta').textContent = '계산 완료 · ' + (r.category ? r.category.title : '') + ' 미리보기';
    const html = [page1(r), page2(r), page3(r), page4(r), page5(r)].join('');
    $('pages').innerHTML = html;
    const buyBtn = $('buyBtn');
    if (buyBtn) buyBtn.addEventListener('click', onBuyClick);
  }

  function page1(r) {
    let head = '<thead><tr><th class="rowhead" style="background:#16233b;color:#c9a967;"></th>';
    r.pillars.forEach(function (p) { head += '<th>' + esc(p.label) + (p.key === 'day' ? ' · 일간' : '') + '</th>'; });
    head += '</tr></thead>';
    let tgRow = '<tr><td class="rowhead">천간 십성</td>', stemRow = '<tr><td class="rowhead">천간</td>', branchRow = '<tr><td class="rowhead">지지</td>', hidRow = '<tr><td class="rowhead">지장간</td>', stRow = '<tr><td class="rowhead">12운성</td>';
    r.pillars.forEach(function (p) {
      if (p.empty) {
        tgRow += '<td class="tg" style="color:#b3ac9e;">—</td>'; stemRow += '<td class="tg" style="color:#b3ac9e;">시간 모름</td>'; branchRow += '<td class="tg" style="color:#b3ac9e;">—</td>'; hidRow += '<td style="color:#b3ac9e;">—</td>'; stRow += '<td class="stage" style="color:#b3ac9e;">—</td>';
        return;
      }
      tgRow += '<td class="tg">' + esc(p.ten_god) + (p.key === 'day' ? '<br><span class="dm-mark">일간</span>' : '') + '</td>';
      stemRow += '<td><span class="hanja" style="color:' + p.stem_color + ';">' + p.stem + '</span><span class="ko">' + esc(p.stem_ko) + ' · ' + esc(p.stem_elem) + ' · ' + esc(p.stem_yy) + '</span></td>';
      branchRow += '<td><span class="hanja" style="color:' + p.branch_color + ';">' + p.branch + '</span><span class="ko">' + esc(p.branch_ko) + ' · ' + esc(p.branch_elem) + ' · ' + esc(p.branch_yy) + '</span></td>';
      hidRow += '<td class="hidden-cell">' + p.hidden.map(function (h) { return '<span style="color:' + window.SajuInterpret.ELEM_COLORS[h.elem] + ';"><b>' + h.stem + '</b></span><span style="font-size:10px;color:#7d7a72;"> ' + esc(h.ten_god) + '</span>'; }).join(' <span style="color:#c9b892;">·</span> ') + '</td>';
      stRow += '<td class="stage">' + esc(p.twelve_stage) + '</td>';
    });
    tgRow += '</tr>'; stemRow += '</tr>'; branchRow += '</tr>'; hidRow += '</tr>'; stRow += '</tr>';

    const bars = r.elements.bars.map(function (b) {
      return '<div class="ebar"><span class="cnt">' + b.count + '</span><span class="fill" style="height:' + Math.max(b.height, 3) + '%;background:' + b.color + ';opacity:' + (b.missing ? 0.35 : 1) + ';"></span><span class="nm"><b style="color:' + b.color + ';">' + b.hanja + '</b> ' + esc(b.elem) + '</span></div>';
    }).join('');

    const basis = r.basis_lines.map(function (b) { return '<div class="bline"><span class="k">' + esc(b.label) + '</span><span>' + esc(b.text) + '</span></div>'; }).join('');
    const sums = r.cover_summary.map(function (c) { return '<div class="cs"><div class="k">' + esc(c.k) + '</div><div class="v">' + esc(c.v) + '</div></div>'; }).join('');

    return '' +
      '<article class="pagecard" data-page="1">' +
      '<div class="phead"><span class="pt">01 · 표지 · 만세력 · 오행</span><span class="pn">01 / 05</span></div>' +
      '<div class="pbody">' +
      '<h3><span class="kicker">SAJU MAJOR CHART</span>사주팔자 만세력</h3>' +
      '<div class="manse-wrap"><table class="manse">' + head + '<tbody>' + tgRow + stemRow + branchRow + hidRow + stRow + '</tbody></table></div>' +
      '<div class="section-label">오행 분포</div>' +
      '<div class="ebars">' + bars + '</div>' +
      '<div class="elem-note">천간 4자 + 지지 4자의 대표 오행 (합 ' + r.elements.total + '자)' + (r.elements.missing.length ? ' · 빠진 오행: <b style="color:#a67c3d;">' + r.elements.missing.join(', ') + '</b>' : '') + '</div>' +
      '<div class="cover-summary" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:12px;">' +
      sums.replace(/class="cs"/g, 'style="background:#16233b;color:#efe7d5;border-radius:10px;padding:9px 11px;"') +
      '</div>' +
      '<details class="basis" open><summary>계산 근거 — 절기 · 진태양시 · 60갑자</summary><div class="blines">' + basis + '</div></details>' +
      '<div style="font-size:12px;color:#8a857a;margin-top:10px;">' + esc(r.reading_guide) + '</div>' +
      '</div></article>';
  }

  function page2(r) {
    const dm = r.day_master;
    const strength = r.strength_bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('');
    const shadow = r.shadow_bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('');
    const groups = r.groups, maxG = Math.max.apply(null, Object.keys(groups).map(function (k) { return groups[k]; }).concat([1]));
    const tgBars = ['비겁', '식상', '재성', '관성', '인성'].map(function (g) {
      return '<div class="tg-item"><div class="cnt' + (groups[g] === 0 ? ' zero' : '') + '">' + groups[g] + '</div><div class="nm">' + g + '</div><div class="bar"><i style="width:' + Math.round(groups[g] / maxG * 100) + '%;"></i></div></div>';
    }).join('');
    const elText = r.elements.sentences.map(function (s) { return '<p>' + esc(s) + '</p>'; }).join('');

    return '' +
      '<article class="pagecard" data-page="2">' +
      '<div class="phead"><span class="pt">02 · 타고난 일간과 기질</span><span class="pn">02 / 05</span></div>' +
      '<div class="pbody">' +
      '<h3><span class="kicker">DAY MASTER</span>일간이 말하는 타고난 기질</h3>' +
      '<div class="dm-hero"><div class="dm-glyph"><div class="h">' + dm.stem + '</div><div class="k">' + esc(dm.title.split('·')[0].trim()) + '</div></div>' +
      '<div class="dm-info"><div class="t">' + esc(dm.title) + '</div><div class="l">' + esc(dm.one_line) + '</div>' +
      '<div class="kw">' + dm.keywords.map(function (k) { return '<span># ' + esc(k) + '</span>'; }).join('') + '</div></div></div>' +
      '<div class="panel"><div class="pt">타고난 강점</div><ul class="bullets">' + strength + '</ul></div>' +
      '<div class="panel dark"><div class="pt">그림자 · 주의점</div><ul class="bullets">' + shadow + '</ul></div>' +
      '<div class="section-label">십성 분포 — 삶이 움직이는 다섯 기운</div>' +
      '<div class="tg-bars">' + tgBars + '</div>' +
      '<div class="section-label">오행으로 본 기질</div>' +
      '<div class="elem-text">' + elText + '</div>' +
      '</div></article>';
  }

  function page3(r) {
    const cards = r.career.map(function (c, i) {
      return '<div class="career-card"><div class="num">' + String(i + 1).padStart(2, '0') + '</div><div><div class="ct">' + esc(c.title) + '</div><div class="cb">' + esc(c.body) + '</div></div></div>';
    }).join('');
    const steps = r.daewun.steps.map(function (d) {
      const now = r.daewun.now && d.step === r.daewun.now.step;
      return '<div class="dw-item' + (now ? ' now' : '') + '"><div class="gz2">' + d.ganzhi + '</div><div class="age">' + d.start_age + '~' + d.end_age + '세</div><div class="tg2">' + esc(d.ten_god) + '</div>' + (now ? '<div><span class="nowtag">2027 현재</span></div>' : '') + '</div>';
    }).join('');
    return '' +
      '<article class="pagecard" data-page="3">' +
      '<div class="phead"><span class="pt">03 · 재물과 직업의 강점</span><span class="pn">03 / 05</span></div>' +
      '<div class="pbody">' +
      '<h3><span class="kicker">WEALTH &amp; CAREER</span>재물과 직업, 어디서 승부가 나는가</h3>' +
      cards +
      '<div class="fit-band"><div class="lab">잘 맞는 일</div><div class="txt">' + esc(r.day_master.fit) + '</div></div>' +
      '<div class="section-label">대운 흐름 — 10년마다 바뀌는 큰 물결</div>' +
      '<div style="font-size:12.5px;color:#4a4f5c;">' + esc(r.daewun.basis) + ' · 대운수 ' + r.daewun.start_age + '세(정밀 ' + esc(r.daewun.exact) + ') · ' + esc(r.daewun.direction) + '</div>' +
      '<div class="dw-strip">' + steps + '</div>' +
      '</div></article>';
  }

  function page4(r) {
    const sw = r.sewoon;
    const rows = sw.monthly.map(function (m) {
      const hi = ['식신', '상관', '편재', '정재'].indexOf(m.ten_god_stem) >= 0;
      return '<tr class="' + (hi ? 'hi' : '') + '"><td class="m">' + m.month + '월</td><td class="j">' + m.jie_in_date + ' ' + esc(m.jie_in_name) + '</td>' +
        '<td class="g"><b>' + m.ganzhi + '</b><small>' + esc(m.ganzhi_ko) + '</small></td>' +
        '<td class="tg10">' + esc(m.ten_god_stem) + '</td><td class="tg10">' + esc(m.ten_god_branch) + '</td>' +
        '<td class="line">' + esc(m.line) + '</td></tr>';
    }).join('');
    const dwNow = r.daewun.now;
    return '' +
      '<article class="pagecard" data-page="4">' +
      '<div class="phead"><span class="pt">04 · 2027년 핵심 흐름</span><span class="pn">04 / 05</span></div>' +
      '<div class="pbody">' +
      '<h3><span class="kicker">YEAR 2027</span>2027년 ' + esc(sw.ganzhi_ko) + '년, 열두 달의 핵심 흐름</h3>' +
      '<div class="sw-head"><div class="sw-big"><div class="yr">2027</div><div class="gz3">' + sw.ganzhi + '</div><div class="ko2">' + esc(sw.ganzhi_ko) + '</div><div class="tag">' + esc(sw.ten_god) + ' · ' + esc(sw.branch_ten_god) + '</div></div>' +
      '<div class="sw-text"><div class="l">세운 한 줄 — ' + esc(sw.line) + '</div><div class="d">' + esc(sw.general) + ' 이 해의 초점은 <b>' + esc(sw.ten_god) + '</b>(천간)과 <b>' + esc(sw.branch_ten_god) + '</b>(지지)에 놓입니다.</div></div></div>' +
      '<div class="mt-scroll"><table class="month-table"><thead><tr><th>월</th><th>절입일</th><th>월주</th><th>천간 십성</th><th>지지 십성</th><th>이 달의 한 줄</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div style="font-size:11px;color:#8a857a;margin-top:5px;">* 각 달의 월주는 표시된 절입일 시각부터 적용됩니다. 절입일 이전 며칠은 앞 달의 월주입니다.</div>' +
      '<div class="half-grid"><div class="half"><div class="h"><span>상반기</span> 1 ~ 6월 — 준비와 씨앗</div><div class="b">초반은 나를 세우고 배우는 달, 늦봄부터 표현과 결과물이 트이는 달이 이어집니다. 큰 지출보다 <b>준비된 사람·자료</b>를 갖추는 데 힘을 쓰고, 5~6월 식상·상관의 달에 결과물을 밖으로 꺼내는 것이 좋습니다.</div></div>' +
      '<div class="half"><div class="h"><span>하반기</span> 7 ~ 12월 — 수확과 정리</div><div class="b">여름 식신·편재의 달에 결실이 열리고, 가을에는 재성·관성의 달로 책임과 계약이 붙습니다. 10~11월 공식 절차·계약서를 꼼꼼히 보고, 12월은 정리와 재충전으로 마무리하세요.</div></div></div>' +
      (dwNow ? '<div class="dw-now-line"><b>2027년은 대운 ' + dwNow.ganzhi + '(' + esc(dwNow.ten_god) + '·' + esc(dwNow.branch_ten_god) + ') 구간 (' + dwNow.start_age + '~' + dwNow.end_age + '세)</b> — 세운 ' + sw.ganzhi + '와 겹쳐 ' + esc(sw.ten_god) + '·' + esc(sw.branch_ten_god) + '의 기운이 한층 또렷해지는 해입니다.</div>' : '') +
      '</div></article>';
  }

  function page5(r) {
    const toc = r.toc.map(function (ch) {
      return '<div class="toc-item"><div class="th"><span class="tt"><span>' + esc(ch.no) + '</span>' + esc(ch.title) + '</span><span class="pp">p' + ch.start + '–' + ch.end + ' · ' + ch.pages + 'p</span></div>' +
        '<div class="ss">' + ch.sections.map(function (s) { return esc(s.title); }).join(' · ') + '</div></div>';
    }).join('');
    return '' +
      '<article class="pagecard" data-page="5">' +
      '<div class="phead"><span class="pt">05 · 정식 100쪽 리포트 전체 목차</span><span class="pn">05 / 05</span></div>' +
      '<div class="pbody">' +
      '<h3><span class="kicker">FULL REPORT 100 P</span>정식 100쪽 리포트는 이렇게 구성됩니다</h3>' +
      '<div class="toc-grid">' + toc + '</div>' +
      '<div class="qa-preview"><div class="q">내 고민 답변 미리보기 — <b>' + esc(r.category.title) + '</b>' + (r.concern ? ' · “' + esc(r.concern) + '”' : '') + '</div><div class="a">' + esc(r.preview_paragraph) + '</div></div>' +
      '<div class="cta-box"><div class="p1">100쪽 전체 리포트 받기 (' + r.cta.price + ')</div><div class="p2">' + esc(r.cta.note) + '<br>무료 맛보기는 여기까지 — 전체 리포트에는 ' + esc(r.category.title) + ' 고민 Q&amp;A 14쪽, 2027년 12개월 날짜별 지침, 대운 10년 주기 해석이 모두 들어 있습니다.</div>' +
      '<button type="button" class="btn btn-gold" id="buyBtn">' + esc(r.cta.label) + ' →</button><div class="price-note">지금은 결제 없이 ‘구매 의사’만 기록합니다 · 개인정보 저장 없음</div></div>' +
      '</div></article>';
  }

  // ---------- 구매 의사 클릭 ----------
  function onBuyClick() {
    trackLocal('buy_click', {});
    trackRemote(CFG.keys.buyClick);
    $('buyModal').classList.add('show');
  }
  $('buyModalClose').addEventListener('click', function () { $('buyModal').classList.remove('show'); });
  $('buyModal').addEventListener('click', function (e) { if (e.target === $('buyModal')) $('buyModal').classList.remove('show'); });

  // 디버그/통계용으로 노출
  window.SajuApp = { loadStats: loadStats, trackLocal: trackLocal };
})();
