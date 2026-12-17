/* Halay Studio - ikon kutuphanesi (emoji yok, hepsi vektor). 24x24 cizgi ikonlari. */
(() => {
const IC = {
star:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
heart:'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
flame:'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z',
crown:'M3 8l4 4 5-7 5 7 4-4-2 11H5z',
trophy:'M8 4h8v6a4 4 0 0 1-8 0z M8 6H4v2a3 3 0 0 0 4 3 M16 6h4v2a3 3 0 0 1-4 3 M12 14v4 M8 20h8',
gift:'M4 10h16v10H4z M3 7h18v3H3z M12 7v13 M12 7c-3 0-4-4-1-4s2 4 1 4 M12 7c3 0 4-4 1-4s-2 4-1 4',
gem:'M6 3h12l4 6-10 12L2 9z M2 9h20 M9 3l-2 6 5 12 M15 3l2 6-5 12',
bolt:'M13 2L5 14h6l-1 8 8-12h-6z',
rocket:'M12 3c4 2 6 6 5 11l-3 3h-4l-3-3C6 9 8 5 12 3z M10 17l-2 4 4-2 M14 17l2 4-4-2 M12 9v.01',
drum:'M4 9c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 9v7c0 1.7 3.6 3 8 3s8-1.3 8-3V9 M8 12L5 5 M16 12l3-7',
music:'M9 18V5l11-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
horn:'M3 10v4h4l8 4V6L7 10z M18 9c1.5 1 1.5 5 0 6',
donut:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
ball:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18',
fist:'M7 11V7a2 2 0 0 1 4 0V6a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v6c0 4-3 7-7 7h-1c-3 0-5-2-5-5z',
rope:'M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1 M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1',
users:'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M3 20c0-3.5 2.5-6 6-6s6 2.5 6 6 M17 11a2.5 2.5 0 1 0 0-5 M17 14c2.5 0 4.5 2 4.5 5',
user:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4 3.5-7 8-7s8 3 8 7',
swords:'M5 19L19 5 M14 5h5v5 M19 19L5 5 M10 5H5v5',
tank:'M3 15h18v4H3z M6 15v-3h10v3 M12 12V9h7',
castle:'M4 21V8h3v3h3V8h4v3h3V8h3v13z M10 21v-5h4v5',
snow:'M12 3v18 M4.2 7.5l15.6 9 M19.8 7.5l-15.6 9 M9 4l3 2 3-2 M9 20l3-2 3 2',
drop:'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
cake:'M4 20h16v-6H4z M6 14v-3h12v3 M12 11V7 M12 4v1',
target:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
flag:'M5 21V4 M5 4h12l-2 4 2 4H5',
paw:'M12 14c3 0 5 2 5 4 0 1.5-1.5 2-3 2h-4c-1.5 0-3-.5-3-2 0-2 2-4 5-4z M6 9v.01 M10 6v.01 M14 6v.01 M18 9v.01',
car:'M3 15v-3l2-5h14l2 5v3z M3 15v3h3v-3 M18 15v3h3v-3 M6 12h12',
plane:'M2 13l20-8-8 16-2-7z',
boat:'M3 15h18l-3 5H6z M12 3v12 M12 4l6 9h-6',
bike:'M6 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M18 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M6 16l4-8h5l3 8 M10 8L9 6H7',
balloon:'M12 3a6 6 0 0 1 6 6c0 4-3 7-6 9-3-2-6-5-6-9a6 6 0 0 1 6-6z M12 18v3',
shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
menu:'M4 6h16 M4 12h16 M4 18h16',
loop:'M4 12a8 8 0 0 1 14-5.3L20 9 M20 4v5h-5 M20 12a8 8 0 0 1-14 5.3L4 15 M4 20v-5h5',
vol:'M4 9v6h4l5 4V5L8 9z M16 9c1.5 1.5 1.5 4.5 0 6',
mute:'M4 9v6h4l5 4V5L8 9z M17 9l4 6 M21 9l-4 6',
pause:'M8 5v14 M16 5v14',
play:'M7 4l13 8-13 8z',
copy:'M9 9h11v11H9z M5 15H4V4h11v1',
plug:'M9 3v5 M15 3v5 M6 8h12v4a6 6 0 0 1-12 0z M12 18v3',
check:'M4 12l5 5L20 6',
x:'M5 5l14 14 M19 5L5 19',
plus:'M12 5v14 M5 12h14',
chart:'M4 20V10 M10 20V4 M16 20v-8 M22 20H2',
send:'M3 11l18-8-8 18-2-8z',
settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9l2.1 2.1 M17 17l2.1 2.1 M4.9 19.1L7 17 M17 7l2.1-2.1',
link:'M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1 M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1'
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const S = window.Studio = window.Studio || {};
S.IC = IC; S.esc = esc;
S.ico = (n, sz = 18, col) => '<svg class="ico" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="' + (col || 'currentColor') +
  '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (IC[n] || IC.star) + '"/></svg>';
/* canvas'a ikon ciz (3D etiketler icin) */
S.drawIco = (g, n, x, y, sz, col, lw = 2) => {
  g.save(); g.translate(x, y); g.scale(sz / 24, sz / 24); g.strokeStyle = col; g.lineWidth = lw;
  g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(IC[n] || IC.star)); g.restore();
};
/* 3D sahne icin parlayan ikon sprite'i (THREE global) */
S.sprite = (n, sz, col = '#ffffff') => {
  const T = window.THREE, c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.shadowColor = col; g.shadowBlur = 14; S.drawIco(g, n, 14, 14, 100, col, 2.2);
  const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, fog: false }));
  sp.scale.set(sz, sz, 1); return sp;
};
const fill = () => document.querySelectorAll('[data-ico]:not([data-done])').forEach(e => {
  e.dataset.done = 1; e.insertAdjacentHTML('afterbegin', S.ico(e.dataset.ico, +e.dataset.sz || 18) + ' ');
});
S.fillIcons = fill;
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', fill); else fill();
})();
