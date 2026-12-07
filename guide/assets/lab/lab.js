/* 테스트 랩: 코드 테스트 카드의 미리보기 칸에 계산 줄을 한 줄씩 흘려 보낸다(의미 없는 연출).
 * 모션 줄이기 설정이면 몇 줄만 찍고 멈춘다. */
(() => {
  const pre = document.querySelector('.pv-code pre');
  if (!pre) return;
  const R = Math.random, ri = (a, b) => Math.floor(R() * (b - a + 1)) + a;
  let ep = 0, loss = 2.4;
  const LINES = [
    () => { ep += 1; loss *= 0.97 + R() * 0.02; return `<b>epoch ${String(ep).padStart(4)}/1500</b>  loss=${loss.toFixed(4)}  lr=3e-4`; },
    () => `primes(<em>${ri(1, 9)}e5</em>) = ${ri(9000, 78000)}`,
    () => `newton: x=${(1 + R()).toFixed(9)}  err=${(R() / 1e6).toExponential(2)}`,
    () => `monte carlo pi ≈ ${(3.13 + R() * 0.02).toFixed(5)}`,
    () => `<em>PASSED</em> tests/test_${['io', 'math', 'net', 'agent'][ri(0, 3)]}.py::case_${ri(1, 40)}`,
    () => `[${'#'.repeat(ri(4, 20)).padEnd(20, '.')}] ${ri(10, 99)}%`,
  ];
  const MAX = 18;
  const push = () => {
    const d = document.createElement('div');
    d.innerHTML = LINES[ri(0, LINES.length - 1)]();
    pre.append(d);
    while (pre.children.length > MAX) pre.firstChild.remove();
  };
  for (let i = 0; i < 8; i++) push();
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const tick = () => { if (!document.hidden) push(); setTimeout(tick, ri(90, 420)); };
  tick();
})();
