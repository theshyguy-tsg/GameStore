/**
 * Xuất PNG bằng cách chụp chính lá đang xem (SVG foreignObject), không vẽ lại bằng canvas,
 * nên ảnh xuất ra giống hệt lá trong game.
 */
import { BASE } from './core.js';
const WIDTH = 540;
const HEIGHT = 720;
const SCALE = 2;
const FONT_FAMILIES = ['Playfair Display', 'Philosopher', 'Be Vietnam Pro'];
const FONT_SUBSETS = ['vietnamese', 'latin'];

const cache = new Map();
function toDataUrl(url) {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then((r) => {
      if (!r.ok) throw new Error(`Không tải được ${url}`);
      return r.blob();
    }).then((blob) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    })));
  }
  return cache.get(url);
}

async function fontCss(doc) {
  const link = [...doc.querySelectorAll('link')].find((l) => l.href.includes('fonts.googleapis.com/css2'));
  const css = await fetch(link.href).then((r) => r.text());
  const faces = [...css.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face \{[^}]+\})/g)]
    .filter(([, subset, face]) => FONT_SUBSETS.includes(subset) && FONT_FAMILIES.some((f) => face.includes(`'${f}'`)))
    .map(([, , face]) => face);
  return (await Promise.all(faces.map(async (face) => {
    const url = face.match(/url\(([^)]+)\)/)[1];
    return face.replace(url, await toDataUrl(url));
  }))).join('\n');
}

export async function cardToPng(stageWindow, tokensCss) {
  const doc = stageWindow.document;
  const source = doc.querySelector('.sizes .lbk');
  const card = source.cloneNode(true);

  const originals = source.querySelectorAll('img');
  await Promise.all([...card.querySelectorAll('img')].map(async (img, i) => {
    img.src = await toDataUrl(originals[i].src);
    img.removeAttribute('onerror');
  }));
  card.querySelectorAll('.is-picked').forEach((el) => el.classList.remove('is-picked'));
  const frame = stageWindow.getComputedStyle(source.querySelector('.lbk-face')).backgroundImage.match(/url\("(.+?)"\)/);
  if (frame) card.style.setProperty('--frame', `url("${await toDataUrl(frame[1])}")`);

  const cardCss = await fetch(`${BASE}/game/themes/games/loan-bien/card.css`).then((r) => r.text());
  const style = `${await fontCss(doc)}\n${tokensCss}\n${cardCss}`.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const xhtml = new XMLSerializer().serializeToString(card);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * SCALE}" height="${HEIGHT * SCALE}" viewBox="0 0 ${WIDTH} ${HEIGHT}">`
    + `<foreignObject width="${WIDTH}" height="${HEIGHT}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${WIDTH}px"><style>${style}</style>${xhtml}</div></foreignObject></svg>`;

  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * SCALE;
  canvas.height = HEIGHT * SCALE;
  canvas.getContext('2d').drawImage(img, 0, 0);
  return new Promise((resolve) => { canvas.toBlob(resolve, 'image/png'); });
}
