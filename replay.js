/* UX Replay — HTML로 재현한 실제 화면 동작을 화면에 보일 때 자동 재생 */
(function () {
  var CUR = '<div class="cur"><svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.6L10 19z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg></div>';
  var ICON = {
    pause: '<svg data-ic="pause" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    play: '<svg data-ic="play" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
    restart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 4v4.5h4.5"/></svg>'
  };
  var q = function (r, s) { return r.querySelector(s); };
  var qa = function (r, s) { return [].slice.call(r.querySelectorAll(s)); };

  var MARKUP = {
    loma: '<div class="lm"><div class="lm__rail"><i class="lm__logo"></i><i></i><i></i><i></i><i></i><i></i><i class="lm__theme"></i></div>' +
      '<div class="lm__main"><svg class="lm__mark" viewBox="0 0 24 24" fill="none" stroke="#c13a98" stroke-width="1.8"><ellipse cx="12" cy="13" rx="10" ry="4"/><ellipse cx="12" cy="13" rx="4" ry="10"/><circle cx="6" cy="4" r="1.3" fill="#c13a98" stroke="none"/></svg>' +
      '<div class="lm__hi">좋은 아침이에요. 무엇을 도와드릴까요?</div>' +
      '<div class="lm__in"><span>+</span><em>LOMA에게 물어보기</em><b></b><span class="lm__send"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg></span></div>' +
      '<div class="lm__chips"><span>CTI</span><span>eCommerce</span><span>OSM</span></div>' +
      '<div class="lm__row"><b>Explore LOMA Agents</b><span class="lm__seg"><i class="on">Agent</i><i>Prompt</i></span></div>' +
      '<div class="lm__cards">' + [['AI Contents', 'AI 검색 노출 취약 토픽 기반 콘텐츠 자동 생성'], ['AI Slide', '데이터 소스 기반 슬라이드 보고서 생성'], ['AI Report', '정량 리포트 자동 생성과 다운로드'], ['URL Summary', 'URL 하나로 핵심 요약과 질의응답'], ['Ads Optimizer', '캠페인 설정과 최적화 자동 실행']].map(function (c) { return '<div class="lm__card"><div><i></i>' + c[0] + '</div><p>' + c[1] + '</p></div>'; }).join('') + '</div></div>' +
      '<div class="lm__toast"><i></i><span>AI Contents 실행 중…</span></div></div>',
    dsai: '<div class="ds"><div class="ds__canvas">' +
      '<div class="ds__frame" data-n="Home" style="left:40px;top:50px;width:240px;height:200px"><i style="left:14px;top:14px;width:120px;height:14px"></i><i style="left:14px;top:40px;width:210px;height:70px"></i><i style="left:14px;top:124px;width:96px;height:28px;background:#5A3CFA"></i><i style="left:120px;top:124px;width:96px;height:28px;background:#8e7bff"></i></div>' +
      '<div class="ds__frame" data-n="Checkout" style="left:310px;top:50px;width:240px;height:200px"><i style="left:14px;top:14px;width:150px;height:14px"></i><i style="left:14px;top:40px;width:210px;height:36px"></i><i style="left:14px;top:86px;width:210px;height:36px"></i><i style="left:14px;top:150px;width:210px;height:30px;background:#6a4cff"></i></div>' +
      '<div class="ds__frame" data-n="Settings" style="left:40px;top:300px;width:510px;height:220px"><i style="left:14px;top:14px;width:160px;height:14px"></i><i style="left:14px;top:44px;width:480px;height:40px"></i><i style="left:14px;top:96px;width:480px;height:40px"></i><i style="left:14px;top:160px;width:110px;height:30px;background:#5A3CFA"></i><i style="left:134px;top:160px;width:110px;height:30px;background:#7357ff"></i></div>' +
      '<div class="ds__scan"></div></div>' +
      '<div class="ds__p"><div class="ds__hd">Design System AI<span>Auditor</span></div>' +
      '<div class="ds__tabs"><i class="on">Overview</i><i>Tokens</i><i>Components</i><i>Code</i></div>' +
      '<div class="ds__btn">Scan entire file</div><div class="ds__prog"><b></b></div>' +
      '<div class="ds__score"><b>0</b><span>Design System Health</span></div>' +
      '<div class="ds__bars"><div>토큰 적용률<p><b></b></p></div><div>컴포넌트 재사용<p><b></b></p></div><div>라이브러리 연결<p><b></b></p></div></div>' +
      '<div class="ds__issues"><div><i></i>하드코딩된 색상 값 발견</div><div><i></i>라이브러리 연결이 끊긴 스타일</div><div><i></i>이름만 다른 중복 토큰</div></div>' +
      '<div class="ds__code"></div></div></div>',
    bi: '<div class="bi"><div class="bi__top"><div><b>BI</b>PORTAL</div><span>2025-10-01 · 데이터분석팀</span></div>' +
      '<div class="bi__nav"><span>사용자 META</span><span>데이터분석</span><span>이용통계</span><span>커뮤니케이션</span><span>SYSTEM</span><span>CRMS</span></div>' +
      '<div class="bi__body"><div class="bi__title">테이블 정보</div>' +
      '<div class="bi__filter">스키마<i>전체</i>테이블명<i class="bi__q"></i><em>조회</em></div>' +
      '<div class="bi__grid"><div class="bi__list"><div><span>스키마</span><span>테이블명</span></div>' +
      ['고객등급산출내역_샘플', '고객접촉이력_샘플', '고객세그먼트값_샘플', '고객이용실적_샘플', '고객동의내역_샘플', '고객채널정보_샘플'].map(function (t, i) { return '<div class="row"><span>S0' + (i < 3 ? 1 : 2) + '</span><span>' + t + '</span></div>'; }).join('') + '</div>' +
      '<div><div class="bi__head bi__fade"><b class="bi__name">테이블을 선택하세요</b><span style="color:#777">엑셀다운로드</span></div>' +
      '<div class="bi__tabs"><span class="on">테이블 정보</span><span>컬럼 목록</span><span>컬럼 매핑</span><span>변경이력</span><span>적재 이력</span><span>적재 프로그램</span></div>' +
      '<div class="bi__kv bi__fade">' + [['주제영역', 'SAMPLE.분석'], ['보관개월수', '영구'], ['컬럼수', '42'], ['최근적재일시', '2025-10-01'], ['적재주기', '일 배치'], ['테이블사이즈', '1,024MB'], ['주관부서', '데이터분석팀'], ['권한통제여부', 'N'], ['원천테이블', 'SRC0001']].map(function (k) { return '<div><b>' + k[0] + '</b><span>' + k[1] + '</span></div>'; }).join('') + '</div>' +
      '<div class="bi__cols">' + [['No', '컬럼명', '설명', '타입'], ['1', 'CUST_ID', '고객 식별값', 'VARCHAR'], ['2', 'GRADE_CD', '등급 코드', 'CHAR'], ['3', 'BASE_DT', '기준 일자', 'DATE'], ['4', 'SEG_VAL', '세그먼트 값', 'NUMBER'], ['5', 'UPD_DT', '수정 일시', 'TIMESTAMP']].map(function (r) { return '<div><span>' + r.join('</span><span>') + '</span></div>'; }).join('') + '</div>' +
      '</div></div></div></div>',
    figma: '<div class="fl"><div class="fl__col"><span class="fl__lab">FOUNDATION</span><div class="fl__box fl__found"><b>토큰 · 스타일 라이브러리</b><div class="fl__sw"><i></i><i></i><i></i></div><span class="fl__btn">Publish</span></div></div>' +
      '<div class="fl__col"><span class="fl__lab">COMPONENTS</span><div class="fl__box fl__comp"><b>컴포넌트 라이브러리</b><div class="fl__cmp"><span>Primary Button</span><span>Secondary</span></div></div></div>' +
      '<div class="fl__col"><span class="fl__lab">PRODUCT FILES</span>' +
      ['팀 A — 결제', '팀 B — 마이페이지', '팀 C — 이벤트'].map(function (n, i) { return '<div class="fl__box fl__file"><span class="fl__mini"></span><div>' + n + '<small>' + (i < 2 ? '라이브러리 구독 중' : '로컬 스타일 사용') + '</small></div><span class="fl__badge"></span></div>'; }).join('') +
      '</div><span class="fl__dot"></span></div>',
    goleu: '<div class="gl"><div class="gl__main"><div class="gl__steps"><i></i><i></i><i></i><i></i></div><div class="gl__q"></div><div class="gl__qs"></div><div class="gl__opts"></div><span class="gl__next">다음</span></div>' +
      '<div class="gl__side"><b>지금까지의 선택</b><div class="gl__sum"></div></div>' +
      '<div class="gl__res"><h4>추천 스택이 준비됐어요</h4><p class="s">두 가지 조합을 비교해 보세요</p><div class="gl__cols">' +
      [['생산성 최적화', [['협업', 'Notion · Slack'], ['개발', 'Linear · GitHub'], ['배포', 'Vercel'], ['AI', 'Claude']]], ['비용 효율화', [['협업', 'Notion'], ['개발', 'GitHub'], ['배포', 'Cloudflare'], ['AI', 'Claude (사용량 기반)']]]].map(function (c) { return '<div class="gl__col"><h5>' + c[0] + '<span>추천 이유 보기</span></h5>' + c[1].map(function (r) { return '<div><small>' + r[0] + '</small>' + r[1] + '</div>'; }).join('') + '</div>'; }).join('') +
      '</div></div></div>'
  };

  function Player(el) {
    var self = this, demo = el.dataset.demo;
    el.innerHTML = '<div class="rp__win"><div class="rp__bar"><i></i><i></i><i></i><span class="rp__url">' + (el.dataset.url || '') + '</span></div><div class="rp__vp"><div class="rp__stage">' + MARKUP[demo] + CUR + '</div></div></div>' +
      '<div class="rp__ctrl"><button type="button" data-act="toggle" aria-label="재생/일시정지">' + ICON.pause + ICON.play + '</button><button type="button" data-act="restart" aria-label="처음부터">' + ICON.restart + '</button></div>';
    this.el = el; this.stage = q(el, '.rp__stage'); this.vp = q(el, '.rp__vp'); this.cur = q(el, '.cur');
    this.paused = true; this.run = 0; this.visible = false; this.userPaused = false;
    this.fit = function () { var s = self.vp.clientWidth / 960; self.stage.style.transform = 'scale(' + s + ')'; self.scale = s; };
    this.fit(); window.addEventListener('resize', this.fit); if (window.ResizeObserver) new ResizeObserver(this.fit).observe(this.vp); window.addEventListener('load', this.fit);
    q(el, '[data-act=toggle]').onclick = function () { self.userPaused = !self.paused ? true : false; self.setPaused(!self.paused); };
    q(el, '[data-act=restart]').onclick = function () { self.userPaused = false; self.start(); };
  }
  Player.prototype.setPaused = function (p) { this.paused = p; this.el.classList.toggle('is-paused', p); if (!p && !this.started) this.start(); };
  Player.prototype.wait = function (ms, id) {
    var self = this, t = 0;
    return new Promise(function (res, rej) {
      (function tick() { if (id !== self.run) return rej('stop'); if (!self.paused) t += 40; if (t >= ms) return res(); setTimeout(tick, 40); })();
    });
  };
  Player.prototype.to = function (target, id) {
    var sr = this.stage.getBoundingClientRect(), r = target.getBoundingClientRect(), s = this.scale || 1;
    var x = (r.left - sr.left + r.width / 2) / s, y = (r.top - sr.top + r.height / 2) / s;
    this.cur.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    return this.wait(750, id);
  };
  Player.prototype.click = function (id) { var c = this.cur; c.classList.remove('click'); void c.offsetWidth; c.classList.add('click'); return this.wait(260, id); };
  Player.prototype.type = function (node, text, id, speed) {
    var self = this, i = 0; node.classList.add('caret');
    return (function step() { if (i > text.length) { node.classList.remove('caret'); return Promise.resolve(); } node.textContent = text.slice(0, i++); return self.wait(speed || 55, id).then(step); })();
  };
  Player.prototype.start = function () {
    var self = this, id = ++this.run; this.started = true;
    this.setPaused(false);
    var loop = function () { return DEMOS[self.el.dataset.demo](self, self.stage, id).then(function () { return self.wait(1600, id); }).then(loop); };
    loop().catch(function () {});
  };

  var DEMOS = {
    loma: function (p, s, id) {
      var w = function (ms) { return p.wait(ms, id); }, root = q(s, '.lm'), inp = q(s, '.lm__in b'), ph = q(s, '.lm__in em'), chips = qa(s, '.lm__chips span'), cards = qa(s, '.lm__card'), seg = qa(s, '.lm__seg i'), send = q(s, '.lm__send'), toast = q(s, '.lm__toast');
      root.classList.remove('light'); inp.textContent = ''; ph.style.display = ''; chips.forEach(function (c) { c.classList.remove('on'); }); cards.forEach(function (c) { c.classList.remove('hov'); }); send.classList.remove('on'); toast.classList.remove('show'); seg[0].classList.add('on'); seg[1].classList.remove('on');
      return w(500).then(function () { return p.to(q(s, '.lm__in'), id); }).then(function () { return p.click(id); })
        .then(function () { ph.style.display = 'none'; return p.type(inp, '신제품 출시 캠페인 콘텐츠 기획해줘', id, 60); })
        .then(function () { send.classList.add('on'); return p.to(chips[1], id); }).then(function () { return p.click(id); })
        .then(function () { chips[1].classList.add('on'); return w(350); })
        .then(function () { return p.to(cards[0], id); }).then(function () { cards[0].classList.add('hov'); return w(700); })
        .then(function () { return p.to(send, id); }).then(function () { return p.click(id); })
        .then(function () { toast.classList.add('show'); return w(1700); })
        .then(function () { toast.classList.remove('show'); cards[0].classList.remove('hov'); return p.to(seg[1], id); }).then(function () { return p.click(id); })
        .then(function () { seg[0].classList.remove('on'); seg[1].classList.add('on'); return w(800); })
        .then(function () { seg[1].classList.remove('on'); seg[0].classList.add('on'); return p.to(q(s, '.lm__theme'), id); }).then(function () { return p.click(id); })
        .then(function () { root.classList.add('light'); return w(500); })
        .then(function () { return p.to(cards[2], id); }).then(function () { cards[2].classList.add('hov'); return w(1600); })
        .then(function () { cards[2].classList.remove('hov'); });
    },
    dsai: function (p, s, id) {
      var w = function (ms) { return p.wait(ms, id); }, root = q(s, '.ds'), btn = q(s, '.ds__btn'), prog = q(s, '.ds__prog b'), scan = q(s, '.ds__scan'), score = q(s, '.ds__score'), num = q(s, '.ds__score b'), bars = qa(s, '.ds__bars p b'), iss = qa(s, '.ds__issues div'), tabs = qa(s, '.ds__tabs i'), code = q(s, '.ds__code'), hot = qa(s, '.ds__frame i');
      root.classList.remove('code'); btn.textContent = 'Scan entire file'; prog.style.transition = 'none'; prog.style.width = '0'; void prog.offsetWidth; prog.style.transition = '';
      score.classList.remove('on'); num.textContent = '0'; bars.forEach(function (b) { b.style.width = '0'; }); iss.forEach(function (i) { i.classList.remove('on'); }); hot.forEach(function (h) { h.classList.remove('hot'); }); tabs.forEach(function (t, i) { t.classList.toggle('on', i === 0); }); code.textContent = ''; scan.classList.remove('run');
      return w(500).then(function () { return p.to(btn, id); }).then(function () { return p.click(id); })
        .then(function () { btn.classList.add('press'); btn.textContent = 'Scanning…'; void scan.offsetWidth; scan.classList.add('run'); prog.style.width = '100%'; return w(250); })
        .then(function () { btn.classList.remove('press'); return w(1500); })
        .then(function () { btn.textContent = 'Scan complete'; score.classList.add('on'); var n = 0; return (function up() { if (n >= 78) return Promise.resolve(); n += 3; num.textContent = Math.min(n, 78); return w(30).then(up); })(); })
        .then(function () { bars[0].style.width = '84%'; bars[1].style.width = '62%'; bars[2].style.width = '38%'; return w(700); })
        .then(function () { iss[0].classList.add('on'); hot[7].classList.add('hot'); return w(350); })
        .then(function () { iss[1].classList.add('on'); hot[3].classList.add('hot'); return w(350); })
        .then(function () { iss[2].classList.add('on'); hot[12] && hot[12].classList.add('hot'); return w(1200); })
        .then(function () { return p.to(tabs[3], id); }).then(function () { return p.click(id); })
        .then(function () { tabs.forEach(function (t, i) { t.classList.toggle('on', i === 3); }); root.classList.add('code'); return p.type(code, ':root {\n  --color-primary: #5A3CFA;\n  --color-secondary: #8E7BFF;\n  --radius-md: 8px;\n  --space-4: 16px;\n}', id, 22); })
        .then(function () { return w(2000); });
    },
    bi: function (p, s, id) {
      var w = function (ms) { return p.wait(ms, id); }, root = q(s, '.bi'), qi = q(s, '.bi__q'), go = q(s, '.bi__filter em'), rows = qa(s, '.bi__list .row'), tabs = qa(s, '.bi__tabs span'), name = q(s, '.bi__name'), head = q(s, '.bi__head'), kv = q(s, '.bi__kv');
      root.classList.remove('bi--cols'); qi.textContent = ''; qi.classList.remove('focus'); rows.forEach(function (r) { r.classList.remove('in', 'sel'); }); tabs.forEach(function (t, i) { t.classList.toggle('on', i === 0); }); name.textContent = '테이블을 선택하세요'; kv.classList.add('out');
      return w(500).then(function () { return p.to(qi, id); }).then(function () { return p.click(id); })
        .then(function () { qi.classList.add('focus'); return p.type(qi, '고객', id, 140); })
        .then(function () { return p.to(go, id); }).then(function () { go.classList.add('press'); return p.click(id); })
        .then(function () { go.classList.remove('press'); qi.classList.remove('focus'); var i = 0; return (function next() { if (i >= rows.length) return Promise.resolve(); rows[i++].classList.add('in'); return w(90).then(next); })(); })
        .then(function () { return p.to(rows[0], id); }).then(function () { return p.click(id); })
        .then(function () { rows[0].classList.add('sel'); head.classList.add('out'); return w(200); })
        .then(function () { name.textContent = '테이블명   ' + rows[0].lastChild.textContent; head.classList.remove('out'); kv.classList.remove('out'); return w(1300); })
        .then(function () { return p.to(tabs[1], id); }).then(function () { return p.click(id); })
        .then(function () { tabs.forEach(function (t, i) { t.classList.toggle('on', i === 1); }); root.classList.add('bi--cols'); return w(1500); })
        .then(function () { return p.to(rows[2], id); }).then(function () { return p.click(id); })
        .then(function () { rows[0].classList.remove('sel'); rows[2].classList.add('sel'); name.textContent = '테이블명   ' + rows[2].lastChild.textContent; return p.to(tabs[0], id); })
        .then(function () { return p.click(id); })
        .then(function () { tabs.forEach(function (t, i) { t.classList.toggle('on', i === 0); }); root.classList.remove('bi--cols'); return w(1600); });
    },
    figma: function (p, s, id) {
      var w = function (ms) { return p.wait(ms, id); }, found = q(s, '.fl__found'), comp = q(s, '.fl__comp'), files = qa(s, '.fl__file'), badges = qa(s, '.fl__badge'), btn = q(s, '.fl__btn'), dot = q(s, '.fl__dot'), sw = q(s, '.fl__sw i');
      [found, comp].forEach(function (b) { b.style.removeProperty('--brand'); }); files.forEach(function (f) { f.style.removeProperty('--c'); }); badges.forEach(function (b) { b.className = 'fl__badge'; b.textContent = ''; }); dot.style.opacity = 0;
      var BLUE = '#2f6fe4';
      var fly = function (from, to) {
        var sr = s.getBoundingClientRect(), sc = p.scale || 1, a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
        dot.style.transition = 'none'; dot.style.transform = 'translate(' + ((a.right - sr.left) / sc - 6) + 'px,' + ((a.top + a.height / 2 - sr.top) / sc - 6) + 'px)'; dot.style.opacity = 1; void dot.offsetWidth;
        dot.style.transition = ''; dot.style.transform = 'translate(' + ((b.left - sr.left) / sc - 6) + 'px,' + ((b.top + b.height / 2 - sr.top) / sc - 6) + 'px)';
        return w(850).then(function () { dot.style.opacity = 0; });
      };
      return w(500).then(function () { return p.to(sw, id); }).then(function () { return p.click(id); })
        .then(function () { found.style.setProperty('--brand', BLUE); return w(600); })
        .then(function () { return p.to(btn, id); }).then(function () { btn.classList.add('press'); return p.click(id); })
        .then(function () { btn.classList.remove('press'); return fly(found, comp); })
        .then(function () { comp.style.setProperty('--brand', BLUE); return w(500); })
        .then(function () { return fly(comp, files[1]); })
        .then(function () { badges[0].className = 'fl__badge upd'; badges[0].textContent = 'Update'; badges[1].className = 'fl__badge upd'; badges[1].textContent = 'Update'; badges[2].className = 'fl__badge warn'; badges[2].textContent = 'Local only'; return w(700); })
        .then(function () { return p.to(badges[0], id); }).then(function () { return p.click(id); })
        .then(function () { files[0].style.setProperty('--c', BLUE); badges[0].className = 'fl__badge ok'; badges[0].textContent = 'Updated'; return p.to(badges[1], id); })
        .then(function () { return p.click(id); })
        .then(function () { files[1].style.setProperty('--c', BLUE); badges[1].className = 'fl__badge ok'; badges[1].textContent = 'Updated'; return p.to(badges[2], id); })
        .then(function () { return w(2200); });
    },
    goleu: function (p, s, id) {
      var w = function (ms) { return p.wait(ms, id); }, root = q(s, '.gl'), bars = qa(s, '.gl__steps i'), Q = q(s, '.gl__q'), QS = q(s, '.gl__qs'), opts = q(s, '.gl__opts'), nxt = q(s, '.gl__next'), sum = q(s, '.gl__sum'), cols = qa(s, '.gl__col');
      var STEPS = [
        { q: '팀 구성은 어떻게 되나요?', s: '역할과 인원을 골라주세요', o: [['개발 3명', '엔지니어링'], ['디자인 1명', '디자인'], ['PM 1명', '기획']], pick: [0, 1], sum: ['팀 구성', '개발 3 · 디자인 1'] },
        { q: '지금 쓰는 툴은?', s: '여러 개를 고를 수 있어요', o: [['Slack', '커뮤니케이션'], ['Notion', '문서'], ['Jira', '이슈 관리']], pick: [0, 1], sum: ['사용 중인 툴', 'Slack · Notion'] },
        { q: '클라우드 · 인프라는?', s: '주로 쓰는 환경을 골라주세요', o: [['AWS', '클라우드'], ['GCP', '클라우드'], ['Vercel', '배포']], pick: [2], sum: ['인프라', 'Vercel'] },
        { q: 'AI 서비스 예산은?', s: '월 예산 범위를 골라주세요', o: [['~$100', '실험 단계'], ['$100~500', '팀 사용'], ['$500+', '조직 도입']], pick: [1], sum: ['AI 예산', '$100~500 / 월'] }
      ];
      root.classList.remove('result'); bars.forEach(function (b) { b.classList.remove('on'); }); sum.innerHTML = ''; cols.forEach(function (c) { c.classList.remove('on'); });
      var k = 0;
      var stepFn = function () {
        if (k >= STEPS.length) return Promise.resolve();
        var st = STEPS[k]; Q.textContent = st.q; QS.textContent = st.s; bars[k].classList.add('on');
        opts.innerHTML = st.o.map(function (o) { return '<div class="gl__opt"><i></i>' + o[0] + '<small>' + o[1] + '</small></div>'; }).join('');
        var els = qa(opts, '.gl__opt'), j = 0;
        var pickFn = function () { if (j >= st.pick.length) return Promise.resolve(); var e = els[st.pick[j++]]; return p.to(e, id).then(function () { return p.click(id); }).then(function () { e.classList.add('sel'); return w(150); }).then(pickFn); };
        return w(350).then(pickFn).then(function () { var d = document.createElement('div'); d.innerHTML = '<small>' + st.sum[0] + '</small>' + st.sum[1]; sum.appendChild(d); void d.offsetWidth; d.classList.add('on'); nxt.textContent = k === STEPS.length - 1 ? '추천 받기' : '다음'; return p.to(nxt, id); })
          .then(function () { nxt.classList.add('press'); return p.click(id); }).then(function () { nxt.classList.remove('press'); k++; return stepFn(); });
      };
      return w(400).then(stepFn)
        .then(function () { root.classList.add('result'); return w(400); })
        .then(function () { cols[0].classList.add('on'); return w(300); })
        .then(function () { cols[1].classList.add('on'); return p.to(q(cols[0], 'h5 span'), id); })
        .then(function () { return w(2400); });
    }
  };

  function init() {
    var players = [].slice.call(document.querySelectorAll('.rp[data-demo]')).map(function (el) { return new Player(el); });
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var pl = players.filter(function (x) { return x.el === e.target; })[0]; if (!pl) return;
        if (e.isIntersecting) { if (!pl.userPaused && !reduce) { pl.started ? pl.setPaused(false) : pl.start(); } }
        else if (pl.started) pl.setPaused(true);
      });
    }, { threshold: 0.35 });
    players.forEach(function (pl) { pl.el.classList.add('is-paused'); io.observe(pl.el); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  function initVideos() {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    [].slice.call(document.querySelectorAll('.rp[data-video]')).forEach(function (el) {
      var src = el.dataset.video, poster = el.dataset.poster || '';
      el.innerHTML = '<div class="rp__win"><div class="rp__bar"><i></i><i></i><i></i><span class="rp__url">' + (el.dataset.url || '') + '</span></div><div class="rp__vp"><video class="rp__video" muted loop playsinline preload="metadata" poster="' + poster + '"><source src="' + src + '" type="video/mp4"></video></div></div>' +
        '<div class="rp__ctrl"><button type="button" data-act="toggle" aria-label="재생/일시정지">' + ICON.pause + ICON.play + '</button><button type="button" data-act="restart" aria-label="처음부터">' + ICON.restart + '</button></div>';
      var v = q(el, 'video'), userPaused = false;
      function sync() { el.classList.toggle('is-paused', v.paused); }
      v.addEventListener('play', sync); v.addEventListener('pause', sync); sync();
      q(el, '[data-act=toggle]').onclick = function () { if (v.paused) { userPaused = false; v.play(); } else { userPaused = true; v.pause(); } };
      q(el, '[data-act=restart]').onclick = function () { userPaused = false; v.currentTime = 0; v.play(); };
      new IntersectionObserver(function (es) { es.forEach(function (e) {
        if (e.isIntersecting) { if (!userPaused && !reduce) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } } else v.pause();
      }); }, { threshold: 0.35 }).observe(el);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initVideos); else initVideos();

})();
