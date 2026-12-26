/** Chụp một trang HTML bằng Edge không giao diện, nền trong suốt. */
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
export const DEFS = '<svg width="0" height="0" style="position:absolute"><filter id="neon" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></svg>';
export function shot(dir, name, w, h, html, scale = 1) {
  const p = path.join(dir, `${name}.html`); fs.writeFileSync(p, `<!doctype html><meta charset="utf-8"><style>*{margin:0}html,body{background:transparent;width:${w}px;height:${h}px;overflow:hidden}svg{display:block}.at{position:absolute;overflow:hidden}</style>${DEFS}${html}`);
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', `--force-device-scale-factor=${scale}`, `--user-data-dir=${path.join(dir, `edge_${name}`)}`, `--window-size=${w},${h}`, `--screenshot=${path.join(dir, `${name}.png`)}`, `file:///${p.replaceAll('\\', '/')}`], { stdio: 'ignore', timeout: 50_000 });
}
