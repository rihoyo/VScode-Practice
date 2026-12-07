/* Windows 공부 · 1-3 용량 계산기
 * 방식별 추가 용량(PLANS의 extra)과 막아 주는 사고(ROWS × PLANS의 cell)를 그린다. 저장하지 않는다.
 * 칸 값: 'y' 막는다, 'm' 조건부(두 번째 값이 조건 설명), 'n' 못 막는다. */
(() => {
  const box = document.getElementById('calc');
  if (!box) return;
  const $ = (id) => document.getElementById(id);
  let p = 1;
  const ROWS = [
    ['d1', '디스크 1개 고장'],
    ['d2', '디스크 2개 동시 고장'],
    ['del', '실수로 삭제'],
    ['rot', '파일 일부 손상'],
    ['ran', '랜섬웨어'],
    ['fire', '화재·도난'],
  ];
  const PLANS = [
    { k: 'copy', name: '전체 사본 1벌', sub: '같은 장소의 다른 디스크',
      extra: (v) => v.total,
      cell: () => ({ d1: 'y', d2: ['m', '원본과 사본 디스크가 함께 고장 나면 잃는다'], del: ['m', '다음 복사 전이면 사본에 남아 있다'], rot: ['m', '사본으로 바꿀 수 있지만 어느 쪽이 깨졌는지 따로 확인해야 한다'], ran: ['m', '사본 디스크를 분리해 두었을 때만 남는다'], fire: 'n' }) },
    { k: '321', name: '3-2-1 전체', sub: '사본 2벌, 1벌은 다른 장소',
      extra: (v) => v.total * 2,
      cell: () => ({ d1: 'y', d2: 'y', del: ['m', '덮어쓰기 전의 사본이 남아 있을 때'], rot: ['m', '사본으로 바꿀 수 있지만 어느 쪽이 깨졌는지 따로 확인해야 한다'], ran: 'y', fire: 'y' }) },
    { k: 'snap', name: 'SnapRAID 패리티', best: true, sub: (v) => `데이터 디스크 ${v.n}개 + 패리티 ${p}개`,
      extra: (v) => p * v.disk,
      cell: () => ({ d1: 'y', d2: p >= 2 ? 'y' : 'n', del: ['m', '마지막 sync 전에 있던 파일만 되살린다'], rot: ['m', '마지막 sync 상태를 기준으로 고친다'], ran: 'n', fire: 'n' }) },
    { k: 'par2', name: 'PAR2 복구 파일', sub: (v) => `복구 비율 ${v.par}%`,
      extra: (v) => v.total * v.par / 100,
      cell: () => ({ d1: 'n', d2: 'n', del: ['m', '지운 양이 복구 데이터 범위 안일 때만'], rot: 'y', ran: 'n', fire: 'n' }) },
    { k: 'mix', name: '패리티 + 일부 외부 사본', sub: (v) => `다른 장소 사본 ${fmt(v.irr)}TB`,
      extra: (v) => p * v.disk + v.irr,
      cell: () => ({ d1: 'y', d2: p >= 2 ? 'y' : ['m', '다른 장소에 둔 자료만 남는다'], del: ['m', '다른 장소에 둔 자료는 사본에서, 나머지는 마지막 sync 전 파일만'], rot: ['m', '패리티로 마지막 sync 상태까지 고친다'], ran: ['m', '다른 장소에 둔 자료만 남는다'], fire: ['m', '다른 장소에 둔 자료만 남는다'] }) },
  ];
  const num = (id, d) => { const x = parseFloat($(id).value); return Number.isFinite(x) && x >= 0 ? x : d; };
  const fmt = (x) => (Math.round(x * 10) / 10).toString();
  const SYM = { y: '●', m: '◐', n: '✕' };
  function draw() {
    const v = { total: num('c-total', 15) || 15, disk: num('c-disk', 8) || 8, irr: num('c-irr', 0), par: num('c-par', 10) };
    v.irr = Math.min(v.irr, v.total);
    v.n = Math.ceil(v.total / (v.disk * 0.9)); // 디스크마다 10% 여유
    const ex = PLANS.map((pl) => pl.extra(v));
    const max = Math.max(...ex);
    $('c-out').innerHTML = PLANS.map((pl, i) => {
      const sub = typeof pl.sub === 'function' ? pl.sub(v) : pl.sub;
      return `<div class="row${pl.best ? ' best' : ''}"><div><b>${pl.name}</b><small>${sub}</small></div>`
        + `<div class="trk"><i style="width:${(ex[i] / max * 100).toFixed(1)}%"></i></div>`
        + `<div class="v">+${fmt(ex[i])}TB<small> · ${Math.round(ex[i] / v.total * 100)}%</small></div></div>`;
    }).join('');
    const cells = PLANS.map((pl) => pl.cell());
    $('c-mx').innerHTML = `<thead><tr><th>사고</th>${PLANS.map((pl) => `<th>${pl.name}</th>`).join('')}</tr></thead><tbody>`
      + ROWS.map(([k, label]) => `<tr><td>${label}</td>${cells.map((c) => {
        const x = c[k], t = Array.isArray(x) ? x[0] : x, why = Array.isArray(x) ? x[1] : '';
        return `<td class="${t}"${why ? ` title="${why}"` : ''}>${SYM[t]}</td>`;
      }).join('')}</tr>`).join('') + '</tbody>';
  }
  box.addEventListener('input', draw);
  box.querySelectorAll('button[data-p]').forEach((b) => b.addEventListener('click', () => {
    p = +b.dataset.p;
    box.querySelectorAll('button[data-p]').forEach((x) => x.classList.toggle('on', x === b));
    draw();
  }));
  draw();
})();
