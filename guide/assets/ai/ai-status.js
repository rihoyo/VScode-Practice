/* AI 페이지 · 11장 실시간 서비스 상태
 * 두 회사 상태 페이지의 공개 API(CORS 허용)를 읽어 전체 상태, 도구 관련 구성요소, 최근 장애를 보여 준다.
 * RSS(feed.rss)는 CORS를 허용하지 않아 file://에서 못 읽으므로 같은 내용의 JSON API를 쓴다.
 * 페이지를 열 때와 5분마다(탭이 보일 때만) 다시 읽는다. 저장하지 않는다. */
(() => {
  const box = document.getElementById('stat');
  if (!box) return;
  const SRC = [
    { k: 'cl', name: 'Claude', home: 'https://status.claude.com/', api: 'https://status.claude.com/api/v2/', pick: /claude code|claude\.ai|claude api/i },
    { k: 'cx', name: 'OpenAI', home: 'https://status.openai.com/', api: 'https://status.openai.com/api/v2/', pick: /codex|conversations|responses/i },
  ];
  const EVERY = 5 * 60 * 1000, SHOW = 5;
  const TX = []; // 장애 항목의 원문(제목, 마지막 설명). li의 data-tx가 이 번호를 가리킨다
  const KO = {
    none: ['정상', 'ok'], minor: ['일부 문제', 'warn'], major: ['큰 장애', 'bad'], critical: ['심각한 장애', 'bad'], maintenance: ['점검 중', 'warn'],
    operational: ['정상', 'ok'], degraded_performance: ['느려짐', 'warn'], partial_outage: ['일부 중단', 'bad'], major_outage: ['중단', 'bad'], under_maintenance: ['점검 중', 'warn'],
    investigating: ['조사 중', 'bad'], identified: ['원인 확인', 'warn'], monitoring: ['지켜보는 중', 'warn'], resolved: ['해결됨', 'ok'], postmortem: ['사후 보고', 'ok'],
    scheduled: ['예정', 'warn'], in_progress: ['진행 중', 'warn'], verifying: ['확인 중', 'warn'], completed: ['완료', 'ok'],
  };
  const ko = (s) => KO[s] || [s || '?', 'warn'];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const when = (t) => {
    const d = new Date(t);
    if (isNaN(d)) return '';
    const m = Math.round((Date.now() - d) / 60000);
    const ago = m < 60 ? `${Math.max(m, 0)}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`;
    return `${d.toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${ago}`;
  };
  const get = (u) => fetch(u, { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const cols = document.getElementById('stat-cols'), at = document.getElementById('stat-at'), re = document.getElementById('stat-re');

  function card(s, sum, inc) {
    const [txt, cls] = ko(sum.status && sum.status.indicator);
    const comps = (sum.components || []).filter((c) => !c.group && s.pick.test(c.name));
    const seen = new Set(), uniq = comps.filter((c) => !seen.has(c.name) && seen.add(c.name));
    const list = (inc.incidents || []).slice(0, SHOW);
    return `<div class="stat-col" style="--tc:var(--${s.k})">
<h4><a href="${s.home}" target="_blank" rel="noopener">${s.name} 상태</a><span class="pill ${cls}">${esc(txt)}</span></h4>
<p class="stat-sum">${esc(sum.status && sum.status.description)}</p>
<ul class="stat-comp">${uniq.map((c) => { const [t, k] = ko(c.status); return `<li><span>${esc(c.name)}</span><span class="pill ${k}">${esc(t)}</span></li>`; }).join('') || '<li><span>관련 구성요소를 찾지 못했다</span></li>'}</ul>
<ol class="stat-inc">${list.map((i) => {
      const [t, k] = ko(i.status), up = (i.incident_updates || [])[0];
      const link = i.shortlink || `${s.home}incidents/${encodeURIComponent(i.id)}`;
      const n = TX.push({ t: i.name || '', b: up ? up.body || '' : '' }) - 1;
      return `<li data-tx="${n}" tabindex="0"><div class="si-h"><span class="pill ${k}">${esc(t)}</span><a href="${esc(link)}" target="_blank" rel="noopener">${esc(i.name)}</a></div>
<time>${esc(when(i.updated_at || i.created_at))}</time>${up ? `<p>${esc(up.body).slice(0, 220)}${up.body.length > 220 ? '…' : ''}</p>` : ''}</li>`;
    }).join('') || '<li>최근 장애가 없다</li>'}</ol></div>`;
  }

  async function load() {
    at.textContent = '불러오는 중';
    re.disabled = true;
    hide();
    TX.length = 0;
    const out = await Promise.all(SRC.map((s) => Promise.all([get(s.api + 'summary.json'), get(s.api + 'incidents.json')])
      .then(([sum, inc]) => card(s, sum, inc))
      .catch(() => `<div class="stat-col" style="--tc:var(--${s.k})"><h4><a href="${s.home}" target="_blank" rel="noopener">${s.name} 상태</a><span class="pill warn">불러오지 못함</span></h4><p class="stat-sum">인터넷 연결을 확인하거나 위 링크로 상태 페이지를 직접 연다.</p></div>`)));
    cols.innerHTML = out.join('');
    at.textContent = `마지막 확인 ${new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} · 5분마다 새로 읽는다`;
    re.disabled = false;
  }
  // ── 원문에 마우스를 올리면(키보드는 포커스) 구글 번역으로 한국어를 띄운다 ──
  // 공개 웹 번역 주소(client=gtx)를 쓴다. 공식 유료 API가 아니라 바뀌거나 막힐 수 있다.
  // 올린 항목의 제목과 설명만 보내고, 같은 문장은 다시 요청하지 않는다(CACHE).
  const CACHE = new Map();
  const tr = (q) => {
    if (!q) return Promise.resolve('');
    if (!CACHE.has(q)) {
      const u = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=ko&dt=t&q=' + encodeURIComponent(q);
      CACHE.set(q, fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then((j) => (j[0] || []).map((x) => x[0]).join(''))
        .catch((e) => { CACHE.delete(q); throw e; }));
    }
    return CACHE.get(q);
  };
  const tip = document.createElement('div');
  tip.className = 'tr-tip'; tip.hidden = true; tip.setAttribute('role', 'tooltip');
  document.body.append(tip);
  let cur = null, timer = 0;
  function place(li) {
    const r = li.getBoundingClientRect(), w = Math.min(380, innerWidth - 16);
    tip.style.width = w + 'px';
    tip.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    const h = tip.offsetHeight, below = r.bottom + 6;
    tip.style.top = (below + h < innerHeight - 8 ? below : Math.max(8, r.top - h - 6)) + 'px';
  }
  function show(li) {
    const d = TX[+li.dataset.tx];
    if (!d) return;
    cur = li;
    tip.innerHTML = '<p class="tr-h">구글 번역 · 번역 중</p>';
    tip.hidden = false; place(li);
    Promise.all([tr(d.t), tr(d.b)]).then(([t, b]) => {
      if (cur !== li) return;
      tip.innerHTML = `<p class="tr-h">구글 번역</p><b>${esc(t)}</b>${b ? `<p>${esc(b)}</p>` : ''}`;
      place(li);
    }).catch(() => {
      if (cur !== li) return;
      tip.innerHTML = '<p class="tr-h">구글 번역</p><p>번역을 불러오지 못했다. 인터넷 연결을 확인하거나 잠시 뒤 다시 올린다.</p>';
      place(li);
    });
  }
  function hide() { clearTimeout(timer); cur = null; tip.hidden = true; }
  const itemOf = (e) => e.target.closest && e.target.closest('.stat-inc li[data-tx]');
  cols.addEventListener('mouseover', (e) => {
    const li = itemOf(e);
    if (!li || li === cur) return;
    clearTimeout(timer); timer = setTimeout(() => show(li), 250);
  });
  cols.addEventListener('mouseout', (e) => {
    const li = itemOf(e);
    if (li && !li.contains(e.relatedTarget)) hide();
  });
  cols.addEventListener('focusin', (e) => { const li = itemOf(e); if (li) show(li); });
  cols.addEventListener('focusout', (e) => { if (itemOf(e)) hide(); });
  addEventListener('scroll', () => { if (cur) place(cur); }, { passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });

  // 마지막으로 읽은 시각(stamp)을 기록해, 오래 숨어 있던 탭이 다시 보이면 바로 새로 읽는다
  let stamp = 0;
  const run = () => { stamp = Date.now(); load(); };
  re.addEventListener('click', run);
  setInterval(() => { if (!document.hidden) run(); }, EVERY);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - stamp > EVERY) run(); });
  run();
})();
