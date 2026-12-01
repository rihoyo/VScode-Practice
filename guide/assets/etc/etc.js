/* 기타 가이드: 영상 자리를 플레이어로 바꾼다.
 * 웹 주소(http, https)로 열면 유튜브 플레이어를 넣고,
 * PC에서 파일로 열면 유튜브가 재생을 막을 수 있어 썸네일 링크를 그대로 둔다. */
(() => {
  if (!/^https?:$/.test(location.protocol)) return;
  document.querySelectorAll('.yt[data-yt]').forEach((box) => {
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(box.dataset.yt);
    f.title = box.dataset.title || 'YouTube 영상';
    f.loading = 'lazy';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.allow = 'encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    box.replaceChildren(f);
  });
})();
