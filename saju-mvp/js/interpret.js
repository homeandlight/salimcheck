/*!
 * interpret.js — 명식 → 5쪽 맛보기 리포트 모델 (브라우저용)
 * interpretation.py 의 규칙을 옮긴 포트. 문장은 window.SAJU_CONTENT(해석 팩)에서 조합.
 */
(function (global) {
  'use strict';
  const E = global.SajuEngine;
  const C = global.SAJU_CONTENT;
  const ELEM_COLORS = { '목': '#4E8A5C', '화': '#C8573F', '토': '#B08948', '금': '#8E8E96', '수': '#3E6C9E' };
  const MONTH_LINES = {
    '비견': '내 힘을 세우는 달 · 혼자 결정하기보다 힘을 비축',
    '겁재': '경쟁·지출 주의 · 큰 결제는 미루고 동업 조건 점검',
    '식신': '표현과 결과물이 트이는 달 · 콘텐츠·상품 출시에 좋음',
    '상관': '재능이 드러나는 달 · 말과 계약서를 한 번 더 확인',
    '편재': '큰돈·기회가 열리는 달 · 과욕은 금물, 현금 흐름 관리',
    '정재': '안정 수입과 성실한 성과 · 계획한 일을 차분히 마감',
    '편관': '압박과 승부 · 무리한 확장보다 방어와 체력 관리',
    '정관': '직책·계약·명예가 자리 잡는 달 · 공식 절차에 유리',
    '편인': '새 배움과 전환의 영감 · 혼자 정리하는 시간이 약',
    '정인': '배움·귀인·보호 · 공부와 재충전, 어른의 조언이 도움'
  };
  const YUKHAP = [['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未']];
  function isYukhap(a, b) {
    return YUKHAP.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); });
  }
  function groupCounts(t) {
    return {
      '비겁': t['비견'] + t['겁재'], '식상': t['식신'] + t['상관'], '재성': t['편재'] + t['정재'],
      '관성': t['편관'] + t['정관'], '인성': t['편인'] + t['정인']
    };
  }
  function elementSentences(elements) {
    const out = [];
    const info = C.elements;
    let top = E.ELEMS[0];
    E.ELEMS.forEach(function (e) { if (elements[e] > elements[top]) top = e; });
    let low = E.ELEMS[0];
    E.ELEMS.forEach(function (e) { if (elements[e] < elements[low]) low = e; });
    const missing = E.ELEMS.filter(function (e) { return elements[e] === 0; });
    if (elements[top] >= 2) out.push(info[top].name + ' 기운이 ' + elements[top] + '개로 가장 두텁습니다 — ' + info[top].desc + '의 기운이 삶의 중심을 이룹니다.');
    if (missing.length) missing.forEach(function (e) { out.push(info[e].name + ' 기운이 0개입니다. ' + info[e].missing); });
    else if (elements[low] === 1) out.push(info[low].name + ' 기운이 1개로 옅습니다. ' + info[low].weak);
    return out;
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function monthly2027(dayStemIdx) {
    return E.monthPillarsForYear(2027).map(function (mp) {
      const st = E.STEMS.indexOf(mp.stem), br = E.BRANCHES.indexOf(mp.branch);
      const tgStem = E.tenGod(dayStemIdx, st);
      const tgBranch = E.tenGod(dayStemIdx, E.STEMS.indexOf(E.HIDDEN[mp.branch][0]));
      return {
        month: mp.month, month_label: mp.month_label, ganzhi: mp.ganzhi, ganzhi_ko: mp.ganzhi_ko,
        jie_in_name: mp.jie_in.name, jie_in_date: mp.jie_in.dt.slice(5, 10).replace('-', '.'), jie_in_dt: mp.jie_in.dt,
        ten_god_stem: tgStem, ten_god_branch: tgBranch, line: MONTH_LINES[tgStem] || ''
      };
    });
  }
  function birthLine(r) {
    const inp = r.input;
    const cal = inp.calendar === 'solar' ? '양력' : (inp.leap_month ? '음력 윤달' : '음력');
    const parts = [r.solar_date.replace(/-/g, '.'), cal];
    if (r.lunar_date) parts.push('음력 ' + r.lunar_date.replace('년 ', '.').replace('월 ', '.').replace('일', ''));
    if (inp.time_known) {
      parts.push(pad2(inp.hour) + ':' + pad2(inp.minute) + ' KST');
      if (r.true_solar) parts.push('진태양시 ' + r.true_solar.true_solar_time.slice(11) + ' (' + r.true_solar.label + ')');
    } else parts.push('출생시간 모름');
    parts.push(inp.gender === 'male' ? '남성' : '여성');
    return parts.join(' · ');
  }

  function buildReport(result, categoryKey, concern) {
    const dmIdx = result.pillars[2].stem_idx;
    const dmStem = E.STEMS[dmIdx];
    const dm = C.day_master[dmStem];
    const elements = result.elements;
    const groups = groupCounts(result.ten_gods_count);
    const pillars = result.pillars.map(function (p) {
      const o = Object.assign({}, p);
      o.stem_color = ELEM_COLORS[p.stem_elem]; o.branch_color = ELEM_COLORS[p.branch_elem];
      o.hidden_text = p.hidden.map(function (h) { return h.stem + '(' + h.ten_god + ')'; }).join(' · ');
      return o;
    });
    if (pillars.length === 3) pillars.push({ empty: true, label: '시주', key: 'hour' });

    const total = E.ELEMS.reduce(function (s, e) { return s + elements[e]; }, 0);
    const maxCount = Math.max.apply(null, E.ELEMS.map(function (e) { return elements[e]; }));
    const bars = E.ELEMS.map(function (e) {
      const cnt = elements[e];
      return { elem: e, hanja: E.ELEM_HANJA[e], count: cnt, pct: total ? Math.round(cnt / total * 100) : 0, height: Math.round(cnt / Math.max(1, maxCount) * 100), color: ELEM_COLORS[e], missing: cnt === 0 };
    });

    const basis = result.basis, tst = result.true_solar;
    const tstLine = tst
      ? ('진태양시 보정: ' + tst.label + ' 경도 ' + tst.longitude + '° → 경도 보정 ' + (tst.lng_corr_min > 0 ? '+' : '') + tst.lng_corr_min.toFixed(1) + '분 + 균시차 ' + (tst.eot_min > 0 ? '+' : '') + tst.eot_min.toFixed(1) + '분 = ' + (tst.total_min > 0 ? '+' : '') + tst.total_min.toFixed(1) + '분 → ' + tst.true_solar_time)
      : '진태양시 보정 없음 (한국표준시 그대로 사용)';
    const basisLines = [
      { label: '사주년', text: basis.year_boundary + ' → ' + pillars[0].ganzhi + '년 (' + basis.saju_year + ')' },
      { label: '월주 경계', text: '직전 절기 ' + basis.month_boundary.prev_jie.name + '(' + basis.month_boundary.prev_jie.hanja + ') ' + basis.month_boundary.prev_jie.dt + ' KST 경과 · 다음 절기 ' + basis.month_boundary.next_jie.name + ' ' + basis.month_boundary.next_jie.dt + ' KST → ' + pillars[1].ganzhi + '월' },
      { label: '일주', text: '양력 ' + result.solar_date + ' · 율리우스일 JDN ' + basis.day_jdn + ' → (' + basis.day_jdn + ' + 49) mod 60 = ' + basis.day_ganzhi_index + ' → ' + pillars[2].ganzhi + '일' },
      { label: '시주', text: pillars.length > 3 ? (tstLine + ' → ' + pillars[3].branch_ko + '시 → ' + pillars[3].ganzhi + '시') : '출생시간 미상 → 시주 제외(3기둥)' },
      { label: '음력', text: (result.lunar_date || '변환 범위 밖') + ' (한국 음력 · KST 신월 기준)' }
    ];

    const strength = dm.strength.slice();
    const shadow = dm.shadow.slice();
    if (groups['관성'] === 0) {
      strength.push('관성(官星)이 0 — 조직의 서열·규율보다 스스로 판을 만드는 사업·프리랜서형 구조입니다.');
      shadow.push('관성 0 — 마감·규율·경계가 느슨해지면 일이 흐트러지기 쉽습니다. 숫자로 된 기준이 필요합니다.');
    }
    if (groups['인성'] >= 2) strength.push('인성 ' + groups['인성'] + '개 — 배움과 기획, 어른·귀인의 도움이 따르는 구조입니다.');
    if (groups['재성'] >= 2) strength.push('재성 ' + groups['재성'] + '개 — 돈과 현실을 읽는 감각이 좋고, 결과를 수익으로 바꾸는 힘이 있습니다.');

    const career = [];
    career.push({
      title: '돈의 그릇 — 재성 ' + groups['재성'] + '개',
      body: "재성은 돈·사업·결과를 뜻합니다. 재성이 두텁다는 것은 '돈을 벌 기회를 알아보는 눈'이 있다는 것과 같습니다. 다만 재성은 나를 극하는 토(土)에서 오므로, 돈을 쫓을수록 몸과 마음이 먼저 지칩니다. 기회를 잡되 체력·휴식·현금 흐름을 함께 관리해야 오래 갑니다."
    });
    if (groups['식상'] >= 1 && groups['재성'] >= 1) {
      career.push({
        title: '식신생재 — 결과물이 돈이 되는 구조',
        body: '식상(표현·결과물) ' + groups['식상'] + '개가 재성 ' + groups['재성'] + '개로 이어집니다. 콘텐츠·상품·서비스처럼 \'보여 줄 수 있는 결과물\'이 수익으로 바뀌는 길이 가장 자연스럽습니다. 말만 앞서는 유행보다, 직접 만들어 파는 니치 상품에서 승부가 납니다.'
      });
    }
    if (groups['인성'] >= 2) {
      career.push({
        title: '인성 ' + groups['인성'] + '개 — 배움과 귀인, 기획력',
        body: '인성은 나를 채우는 힘입니다. 배움·자격·기획·어른의 조언이 재물의 밑천이 됩니다. 혼자 끙끙대기보다 한 번 배워서 두 배로 쓰는 방식이 잘 맞습니다.'
      });
    }
    if (result.elements_missing.length) {
      const miss = result.elements_missing.map(function (e) { return e + '(' + E.ELEM_HANJA[e] + ')'; }).join(', ');
      const el = result.elements_missing[0];
      const elemBody = {
        '금': '금(金)은 결단·규율·마감입니다. 금이 없다고 해서 돈을 못 버는 것이 아니라, \'끊고 맺는 장치\'를 일부러 만들어야 한다는 뜻입니다. 지출 한도·재고 기준·마감일을 숫자로 정해 두면 약점이 보완됩니다.',
        '목': '목(木)은 시작·기획·성장입니다. 목이 없다고 해서 성장하지 못하는 것이 아니라, 장기 목표와 학습 루틴을 일부러 만들어야 한다는 뜻입니다.',
        '화': '화(火)는 표현·열정·인지도입니다. 화가 없다고 해서 능력이 없는 것이 아니라, 결과물을 밖으로 보여 주는 습관이 필요하다는 뜻입니다.',
        '토': '토(土)는 안정·축적·신뢰입니다. 토가 없다고 해서 돈을 못 모으는 것이 아니라, 자동 저축·재고 관리처럼 쌓는 구조를 먼저 만들어야 한다는 뜻입니다.',
        '수': '수(水)는 지혜·유연·휴식입니다. 수가 없다고 해서 사람이 모자란 것이 아니라, 쉬고 정보를 모으는 시간을 의도적으로 두어야 한다는 뜻입니다.'
      }[el] || '';
      career.push({ title: el + '이 0개 — 비어 있는 ' + miss + '을 채우는 보완책', body: elemBody });
    }
    const dmBranch = pillars[2].branch;
    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      if (!p.empty && p.key !== 'day' && isYukhap(dmBranch, p.branch)) {
        career.push({
          title: '일지 ' + dmBranch + ' · ' + p.label.charAt(0) + '지 ' + p.branch + ' 육합',
          body: '일지(배우자·나의 자리)가 ' + p.label + ' 지지 ' + p.branch + '와 육합을 이룹니다. 주변과의 관계가 나를 돕는 방향으로 엮이기 쉬워, 함께하는 사람·파트너가 곧 자산이 됩니다.'
        });
        break;
      }
    }

    const sw = E.sewoonSummary(2027, dmIdx);
    const monthly = monthly2027(dmIdx);
    const tgBy = C.sewoon_2027.by_ten_god;
    const sewoonLine = '천간 ' + sw.stem + ' = ' + sw.ten_god + '(' + (tgBy[sw.ten_god] || '') + ') · 지지 ' + sw.branch + ' = ' + sw.branch_ten_god + '(' + (tgBy[sw.branch_ten_god] || '') + ') · 12운성 ' + sw.twelve_stage;
    let dwNow = null;
    result.daewun.list.forEach(function (d) { if (!dwNow && d.start_year <= 2027 && 2027 <= d.end_year) dwNow = d; });

    const topElem = E.ELEMS.reduce(function (a, e) { return elements[e] > elements[a] ? e : a; }, E.ELEMS[0]);
    const coverSummary = [
      { k: '일간 (나)', v: dmStem + E.ELEM_HANJA[E.STEM_ELEM[dmIdx]] + ' · ' + E.STEM_YY[dmIdx] + E.STEM_ELEM[dmIdx] },
      { k: '가장 두터운 기운', v: topElem + '(' + E.ELEM_HANJA[topElem] + ') ' + elements[topElem] + '개' },
      { k: '빠진 오행', v: result.elements_missing.length ? result.elements_missing.map(function (e) { return e + '(' + E.ELEM_HANJA[e] + ')'; }).join('·') + ' 0개' : '없음' },
      { k: '대운', v: result.daewun.direction + ' · ' + result.daewun.start_age + '세 시작' }
    ];

    const cat = C.categories[categoryKey] || C.categories['재물·사업'];
    let hook;
    if (groups['재성'] >= 2) hook = '이 명식은 재성(재물·현실)이 ' + groups['재성'] + '개로 두텁고 식상(표현·결과물)이 ' + groups['식상'] + '개로 재성을 받쳐, 결과물이 수익으로 바뀌는 구조입니다. ';
    else if (groups['관성'] >= 2) hook = '이 명식은 관성(직책·규율)이 ' + groups['관성'] + '개로 두터워, 조직 안에서 신뢰를 쌓을 때 강합니다. ';
    else hook = '이 명식은 ' + C.elements[topElem].name + ' 기운이 ' + elements[topElem] + '개로 가장 두텁습니다. ';
    const previewParagraph = cat.preview + ' ' + hook + '고민 문장을 그대로 인용해 100쪽 리포트의 Q&A 챕터에서 두 쪽에 걸쳐 구체적으로 답합니다.';

    const readingGuide = '이 리포트는 일간 ' + dmStem + '(' + dm.keywords[0] + ')을 중심으로 읽습니다. 재물·직업은 십성의 재성·식상·인성 분포(재성 ' + groups['재성'] + ' · 식상 ' + groups['식상'] + ' · 인성 ' + groups['인성'] + ')로, 2027년은 세운 ' + sw.ganzhi + '와 지금 대운' + (dwNow ? ' ' + dwNow.ganzhi : '') + '을 겹쳐서 봅니다.';

    const half1 = monthly.filter(function (m) { return m.month <= 6; }).map(function (m) { return m.month_label; });
    const half2 = monthly.filter(function (m) { return m.month >= 7; }).map(function (m) { return m.month_label; });

    return {
      birth_line: birthLine(result), pillars: pillars,
      day_master: { stem: dmStem, title: dm.title, one_line: dm.one_line, keywords: dm.keywords, fit: dm.fit, block: dm },
      elements: { bars: bars, total: total, missing: result.elements_missing, sentences: elementSentences(elements) },
      basis_lines: basisLines, groups: groups, ten_gods_count: result.ten_gods_count,
      strength_bullets: strength.slice(0, 5), shadow_bullets: shadow.slice(0, 4), career: career,
      daewun: { direction: result.daewun.direction, start_age: result.daewun.start_age, exact: result.daewun.start_age_exact, basis: result.daewun.basis, steps: result.daewun.list.slice(0, 5), now: dwNow },
      sewoon: { year: 2027, ganzhi: sw.ganzhi, ganzhi_ko: sw.ganzhi_ko, ten_god: sw.ten_god, branch_ten_god: sw.branch_ten_god, twelve_stage: sw.twelve_stage, line: sewoonLine, general: C.sewoon_2027.general, monthly: monthly, half1: half1, half2: half2 },
      toc: global.SAJU_TOC || [], category: cat, category_key: categoryKey, concern: concern || '', preview_paragraph: previewParagraph,
      cover_summary: coverSummary, reading_guide: readingGuide, disclaimer: C.disclaimer,
      cta: { price: '29,000원', pages: '100쪽', label: '100쪽 전체 리포트 받기 (29,000원)', note: '정식 오픈 전 구매 의사만 미리 받고 있습니다. 실제 결제는 오픈 후 안내드립니다.' }
    };
  }

  global.SajuInterpret = { buildReport: buildReport, ELEM_COLORS: ELEM_COLORS, groupCounts: groupCounts, monthly2027: monthly2027, birthLine: birthLine };
})(typeof window !== 'undefined' ? window : globalThis);
