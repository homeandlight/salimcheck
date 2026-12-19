/* app.js — 운명팔자 사주: 입력 폼 · 쉬운 5쪽 맛보기 렌더 · 01~10 목차 미리보기 · 클릭 트래킹 */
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

  // ---------- 01~10 목차 미리보기 (랜딩) ----------
  function tocSectionsLine(ch) {
    const secs = ch.sections || [];
    let line = secs.slice(0, 4).map(function (s) { return s.title; }).join(' · ');
    if (secs.length > 4) line += ' · 외 ' + (secs.length - 4) + '개';
    return line;
  }
  function tocCard(ch) {
    return '<div class="toc-item' + (ch.badge ? ' hot' : '') + '">' +
      '<div class="th"><span class="tt"><span>' + esc(ch.no) + '</span>' + esc(ch.title) + (ch.badge ? '<em>[' + esc(ch.badge) + ']</em>' : '') + '</span>' +
      '<span class="pp">p' + ch.start + '–' + ch.end + ' · ' + ch.pages + 'p</span></div>' +
      '<div class="ss">' + esc(ch.summary || '') + '</div>' +
      '<div class="sl">' + esc(tocSectionsLine(ch)) + '</div></div>';
  }
  function renderLandingToc() {
    const box = $('landingToc');
    if (!box) return;
    const toc = window.SAJU_TOC || [];
    const numbered = toc.filter(function (ch) { return ch.no !== '표지'; });
    box.innerHTML = numbered.map(tocCard).join('');
  }
  renderLandingToc();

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
    $('resultMeta').textContent = '계산 완료 · ' + (r.category ? r.category.title : '') + ' 맞춤 미리보기';
    const html = [page1(r), page2(r), page3(r), page4(r), page5(r)].join('');
    $('pages').innerHTML = html;
    const buyBtn = $('buyBtn');
    if (buyBtn) buyBtn.addEventListener('click', onBuyClick);
  }

  function page1(r) {
    let head = '<thead><tr><th class="rowhead" style="background:#16233b;color:#c9a967;"></th>';
    r.pillars.forEach(function (p) { head += '<th>' + esc(p.easy_label) + '</th>'; });
    head += '</tr></thead>';
    let tgRow = '<tr><td class="rowhead">타고난 기운</td>', stemRow = '<tr><td class="rowhead">위 글자</td>', branchRow = '<tr><td class="rowhead">아래 글자</td>', hidRow = '<tr><td class="rowhead">숨은 기운</td>', stRow = '<tr><td class="rowhead">기운의 세기</td>';
    r.pillars.forEach(function (p) {
      if (p.empty) {
        tgRow += '<td class="tg" style="color:#b3ac9e;">—</td>'; stemRow += '<td class="tg" style="color:#b3ac9e;">시간 모름</td>'; branchRow += '<td class="tg" style="color:#b3ac9e;">—</td>'; hidRow += '<td style="color:#b3ac9e;">—</td>'; stRow += '<td class="stage" style="color:#b3ac9e;">—</td>';
        return;
      }
      tgRow += '<td class="tg">' + esc(p.ten_god_easy) + (p.key === 'day' ? '<br><span class="dm-mark">중심</span>' : '') + '</td>';
      stemRow += '<td><span class="hanja" style="color:' + p.stem_color + ';">' + p.stem + '</span><span class="ko">' + esc(p.stem_ko) + ' · ' + esc(p.stem_elem) + ' · ' + esc(p.stem_yy) + '</span></td>';
      branchRow += '<td><span class="hanja" style="color:' + p.branch_color + ';">' + p.branch + '</span><span class="ko">' + esc(p.branch_ko) + ' · ' + esc(p.branch_elem) + ' · ' + esc(p.branch_yy) + '</span></td>';
      hidRow += '<td class="hidden-cell">' + p.hidden.map(function (h) { return '<span class="hitem"><span style="color:' + window.SajuInterpret.ELEM_COLORS[h.elem] + ';"><b>' + h.stem + '</b></span> ' + esc(h.ten_god_easy) + '</span>'; }).join(' <span style="color:#c9b892;">·</span> ') + '</td>';
      stRow += '<td class="stage">' + esc(p.twelve_easy) + '</td>';
    });
    tgRow += '</tr>'; stemRow += '</tr>'; branchRow += '</tr>'; hidRow += '</tr>'; stRow += '</tr>';

    const bars = r.elements.bars.map(function (b) {
      return '<div class="ebar"><span class="cnt">' + b.count + '</span><span class="fill" style="height:' + Math.max(b.height, 3) + '%;background:' + b.color + ';opacity:' + (b.missing ? 0.35 : 1) + ';"></span><span class="nm"><b style="color:' + b.color + ';">' + b.hanja + '</b> ' + esc(b.name) + '</span></div>';
    }).join('');

    const basis = r.basis_lines.map(function (b) { return '<div class="bline"><span class="k">' + esc(b.label) + '</span><span>' + esc(b.text) + '</span></div>'; }).join('');
    const sums = r.cover_summary.map(function (c) { return '<div class="cs"><div class="k">' + esc(c.k) + '</div><div class="v">' + esc(c.v) + '</div></div>'; }).join('');
    const missNote = r.elements.missing_names.length ? ' · 비어 있는 기운: <b style="color:#a67c3d;">' + esc(r.elements.missing_names.join(', ')) + '</b>' : '';

    return '' +
      '<article class="pagecard" data-page="1">' +
      '<div class="phead"><span class="pt">01 · 내 사주 8글자 · 다섯 기운</span><span class="pn">01 / 05</span></div>' +
      '<div class="pbody">' +
      '<h3><span class="kicker">MY SAJU 8 LETTERS</span>내 사주 8글자 (만세력)</h3>' +
      '<div class="manse-wrap"><table class="manse">' + head + '<tbody>' + tgRow + stemRow + branchRow + hidRow + stRow + '</tbody></table></div>' +
      '<div class="section-label">다섯 기운의 분포</div>' +
      '<div class="ebars">' + bars + '</div>' +
      '<div class="elem-note">위 글자 4개 + 아래 글자 4개의 대표 기운 (합 ' + r.elements.total + '개)' + missNote + '</div>' +
      '<div class="cover-summary" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:12px;">' +
      sums.replace(/class="cs"/g, 'style="background:#16233b;color:#efe7d5;border-radius:10px;padding:9px 11px;"') +
      '</div>' +
      '<details class="basis" open><summary>계산 근거 — 24절기 · 진태양시 · 60갑자</summary><div class="blines">' + basis + '</div></details>' +
      '<div style="font-size:12.5px;color:#6f6a5e;margin-top:10px;line-height:1.6;">' + esc(r.reading_guide) + '</div>' +
      '</div></article>';
  }

  function page2(r) {
    const dm = r.day_master;
    const strength = r.strength_bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('');
    const shadow = r.shadow_bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('');
    const maxG = Math.max.apply(null, r.group_bars.map(function (g) { return g.count; }).concat([1]));
    const tgBars = r.group_bars.map(function (g) {
      return '<div class="tg-item"><div class="cnt' + (g.count === 0 ? ' zero' : '') + '">' + g.count + '</div><div class="nm">' + esc(g.label) + '</div><div class="sub">' + esc(g.short) + '</div><div class="bar"><i style="width:' + Math.round(g.count / maxG * 100) + '%;"></i></div></div>';
    }).join('');
    const elText = r.elements.sentences.map(function (s) { return '<p>' + esc(s) + '</p>'; }).join('');

    return '' +
      '<article class="pagecard" data-page="2">' +
      '<div class="phead"><span class="pt">01 · 나의 기본 성격과 강점</span><span class="pn">02 / 05</span></div>' +
      '<div class="pbody">' +
      '<h3><span class="kicker">CHAPTER 01</span>타고난 성격과 내 안의 숨은 무기</h3>' +
      '<div class="dm-hero"><div class="dm-glyph"><div class="h">' + dm.stem + '</div><div class="k">' + esc(dm.stem_name) + '</div></div>' +
      '<div class="dm-info"><div class="t">' + esc(dm.title) + '</div><div class="l">' + esc(dm.one_line) + '</div>' +
      '<div class="kw">' + dm.keywords.map(function (k) { return '<span># ' + esc(k) + '</span>'; }).join('') + '</div></div></div>' +
      '<div class="panel"><div class="pt">타고난 강점</div><ul class="bullets">' + strength + '</ul></div>' +
      '<div class="panel dark"><div class="pt">조심하면 좋은 약점</div><ul class="bullets">' + shadow + '</ul></div>' +
      (dm.weapon ? '<div class="weapon-band"><div class="lab">내 안의 숨은 무기</div><div class="txt">' + esc(dm.weapon) + '</div></div>' : '') +
      '<div class="section-label">나를 움직이는 다섯 가지 힘</div>' +
      '<div class="tg-bars">' + tgBars + '</div>' +
      '<div class="section-label">다섯 기운으로 본 나</div>' +
      '<div class="elem-text">' + elText + '</div>' +
      '<div class="guide-band"><span class="lab">읽는 법</span><span class="txt">' + esc(r.reading_guide) + '</span></div>' +
      '</div></article>';
  }

  function page3(r) {
    const cards = r.career.map(function (c, i) {
      return '<div class="career-card"><div class="num">' + String(i + 1).padStart(2, '0') + '</div><div><div class="ct">' + esc(c.title) + '</div><div class="cb">' + esc(c.body) + '</div></div></div>';
    }).join('');
    const steps = r.daewun.steps.map(function (d) {
      const now = r.daewun.now && d.step === r.daewun.now.step;
      return '<div class="dw-item' + (now ? ' now' : '') + '"><div class="gz2">' + d.ganzhi + '<small>' + esc(d.ganzhi_ko) + '</small></div><div class="age">' + d.start_age + '~' + d.end_age + '세</div><div class="tg2">' + esc(d.ten_god_easy) + '</div>' + (now ? '<div><span class="nowtag">지금 · 2027</span></div>' : '') + '</div>';
    }).join('');
    return '' +
      '<article class="pagecard" data-page="3">' +
      '<div class="phead"><span class="pt">02 · 평생 재물운 | 03 · 직업 · 사업 · 이직운</span><span class="pn">03 / 05</span></div>' +
      '<div class="pbody">' +
      '<h3><span class="kicker">CHAPTER 02 – 03</span>돈이 모이는 그릇과 잘 맞는 일의 방향</h3>' +
      cards +
      '<div class="fit-band"><div class="lab">잘 맞는 일</div><div class="txt">' + esc(r.day_master.fit) + '</div></div>' +
      '<div class="section-label">10년 큰 흐름 — 10년마다 바뀌는 큰 물결</div>' +
      '<div style="font-size:12.5px;color:#4a4f5c;">첫 큰 흐름은 ' + r.daewun.start_age + '세 무렵(정밀 ' + esc(r.daewun.exact) + ' 뒤) 시작 · ' + esc(r.daewun.direction) + '</div>' +
      '<div class="dw-strip">' + steps + '</div>' +
      '</div></article>';
  }

  function page4(r) {
    const sw = r.sewoon;
    const rows = sw.monthly.map(function (m) {
      return '<tr class="' + (m.signal === 'move' ? 'hi' : '') + '"><td class="m">' + m.month + '월</td><td class="j">' + m.jie_in_date + ' ' + esc(m.jie_in_name) + '</td>' +
        '<td class="g"><b>' + m.ganzhi + '</b><small>' + esc(m.ganzhi_ko) + '</small></td>' +
        '<td class="sig"><span class="sig ' + m.signal + '">' + esc(m.signal_label) + '</span></td>' +
        '<td class="line">' + esc(m.line) + '</td></tr>';
    }).join('');
    const dwNow = r.daewun.now;
    return '' +
      '<article class="pagecard" data-page="4">' +
      '<div class="phead"><span class="pt">09 · 2027년 월별 운세 &amp; 날짜별 행동 지침</span><span class="pn">04 / 05</span></div>' +
      '<div class="pbody">' +
      '<h3><span class="kicker">CHAPTER 09</span>2027년, 달마다 무엇을 해야 하는가</h3>' +
      '<div class="sw-head"><div class="sw-big"><div class="yr">2027</div><div class="gz3">' + sw.ganzhi + '</div><div class="ko2">' + esc(sw.ganzhi_ko) + '</div><div class="tag">' + esc(sw.stem_easy) + ' · ' + esc(sw.branch_easy) + '</div></div>' +
      '<div class="sw-text"><div class="l">한 해 한 줄 — ' + esc(sw.line) + '</div><div class="d">' + esc(sw.general) + ' 이 해의 열쇠는 <b>' + esc(sw.stem_easy) + '</b>(위 기운)와 <b>' + esc(sw.branch_easy) + '</b>(아래 기운)입니다.</div></div></div>' +
      '<div class="mt-scroll"><table class="month-table"><thead><tr><th>달</th><th>절입일</th><th>월의 기운</th><th>신호</th><th>이 달의 핵심</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div style="font-size:11px;color:#8a857a;margin-top:5px;">* 각 달의 기운은 표시된 절입일 시각부터 적용됩니다. 절입일 이전 며칠은 앞 달의 기운입니다.</div>' +
      '<div class="half-grid"><div class="half"><div class="h"><span>상반기 1~6월</span> — ' + esc(sw.half1.summary) + '</div><div class="b">' + esc(sw.half1.tip) + '</div></div>' +
      '<div class="half"><div class="h"><span>하반기 7~12월</span> — ' + esc(sw.half2.summary) + '</div><div class="b">' + esc(sw.half2.tip) + '</div></div></div>' +
      (dwNow ? '<div class="dw-now-line"><b>2027년은 10년 큰 흐름 \'' + esc(dwNow.ganzhi_ko) + '\'(' + dwNow.ganzhi + ') 구간 · ' + dwNow.start_age + '~' + dwNow.end_age + '세</b> — ' + esc(dwNow.ten_god_easy) + ' · ' + esc(dwNow.branch_ten_god_easy) + '의 기운이 함께 오는 때입니다. 2027년의 \'' + esc(sw.stem_easy) + ' · ' + esc(sw.branch_easy) + '\'과 겹쳐 한 해의 방향이 또렷해집니다.</div>' : '') +
      '</div></article>';
  }

  function page5(r) {
    const intro = r.toc_intro;
    const toc = r.toc_numbered.map(tocCard).join('');
    const introHtml = intro ? ('<div class="toc-intro"><b>' + esc(intro.no) + '</b><span>' + esc(intro.title) + ' — ' + intro.sections.map(function (s) { return esc(s.title); }).join(' · ') + '</span><span class="pp">p' + intro.start + '–' + intro.end + ' · ' + intro.pages + '쪽</span></div>') : '';
    return '' +
      '<article class="pagecard" data-page="5">' +
      '<div class="phead"><span class="pt">100쪽 전체 리포트 목차 · 01~10</span><span class="pn">05 / 05</span></div>' +
      '<div class="pbody">' +
      '<h3><span class="kicker">FULL REPORT · 100 PAGES</span>운명팔자 100쪽, 이렇게 구성했습니다</h3>' +
      introHtml +
      '<div class="toc-grid">' + toc + '</div>' +
      '<div class="qa-preview"><div class="q">08 내 고민 1:1 맞춤 답변 미리보기 — <b>' + esc(r.category.title) + '</b>' + (r.concern ? ' · “' + esc(r.concern) + '”' : '') + '</div><div class="a">' + esc(r.preview_paragraph) + '</div></div>' +
      '<div class="cta-box"><div class="p1">100쪽 전체 리포트 받기 (' + r.cta.price + ')</div><div class="p2">' + esc(r.cta.note) + '<br>08 내 고민 1:1 맞춤 답변 12쪽 · 09 2027년 월별 운세 &amp; 날짜별 행동 지침 12쪽 · 10 실천 팁 6쪽까지 모두 들어 있습니다.</div>' +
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
