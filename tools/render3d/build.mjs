/**
 * Dựng ảnh 3D bằng card đồ hoạ trong Edge ẩn, không cần cài thêm gì: node tools/render3d/build.mjs icons [tên...]
 *   icons   -> web-preview/assets/games/loan-bien/status/*.webp (256 px, nền trong)
 *   marks   -> web-preview/assets/games/loan-bien/log/*.webp (128 px, nền trong: nhật ký trận và nút trong bảng kéo)
 *   fx      -> web-preview/assets/games/loan-bien/fx/fx_*.webp (móc câu, lồng giam, Kraken, xúc tu)
 *   items   -> thư mục OUT (512 px, nền trong): nguyên liệu cho tools/fx/card_art.py
 *   ui      -> thư mục OUT (256 px, nền trong): nguyên liệu cho tools/fx/icons.py
 *   seat    -> web-preview/assets/games/loan-bien/seat/*.webp (khung Đô Đốc, song sắt, ủng)
 *   ranks   -> web-preview/assets/games/loan-bien/ranks/*.webp (sáu huy hiệu bậc, ba khung top)
 *   choice  -> web-preview/assets/platform/hub/choices/*.webp (tranh nhỏ trong hộp hỏi)
 *   mascot  -> thư mục OUT (512 px, nền trong): từng khung của bạch tuộc, ghép bằng tools/fx/mascot.py
 *   captains -> thư mục OUT (1024 px, nền trong): thuyền trưởng kiểu quân cờ gỗ, SIZE= để đổi cỡ
 *   banners -> web-preview/assets/platform/hub/banners/*.webp
 * Ánh sáng nảy tối đa bốn lần, mỗi điểm ảnh lấy SPP mẫu (mặc định 96 và 64) rồi cộng dồn, nên ảnh hết hạt khi tăng SPP.
 * Đặt OUT=<thư mục> để xem thử mà không đè ảnh thật.
 */
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ASSETS = path.join(HERE, '../../web-preview/assets');
const [what = 'icons', ...only] = process.argv.slice(2);
const read = (f) => fs.readFileSync(path.join(HERE, f), 'utf8');
const polys = [...Array(12)].map((_, i) => i + 3).map((n) => `float poly${n}(vec2 p, ${[...Array(n)].map((_, i) => `vec2 v${i}`).join(', ')}) { vec2 v[${n}] = vec2[${n}](${[...Array(n)].map((_, i) => `v${i}`).join(', ')}); float d = dot(p - v[0], p - v[0]), s = 1.; for (int i = 0, j = ${n - 1}; i < ${n}; j = i, i++) { vec2 e = v[j] - v[i], w = p - v[i], b = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.); d = min(d, dot(b, b)); bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x); if (all(c) || all(not(c))) s = -s; } return s * sqrt(d); }`).join('\n');
const lib = read('lib.glsl').replace('//POLY', polys) + read('mats.glsl');
let jobs;
if (what === 'icons') {
  const { ICONS, PLATE } = await import('./icons.mjs');
  jobs = Object.entries(ICONS).map(([name, [kind, code]]) => ({ name, kind, w: 384, h: 384, outW: 256, outH: 256, q: 0.9, spp: +(process.env.SPP || 96), expo: 1.22, src: `${lib}\n${PLATE}\nvoid scene(inout H h, vec3 p) { ${code} }\n${read('shade.glsl')}` }));
} else if (what === 'marks') {
  const { MARKS, HELP } = await import('./marks.mjs');
  jobs = Object.entries(MARKS).map(([name, code]) => ({ name, kind: 4, w: 384, h: 384, outW: 128, outH: 128, q: 0.9, spp: +(process.env.SPP || 96), expo: 1.3, src: `${lib}\n${HELP}\nvoid scene(inout H h, vec3 p) { ${code} }\n${read('shade.glsl')}` }));
} else if (what === 'ui') {
  const { UI } = await import('./ui.mjs'); const { PLATE } = await import('./icons.mjs'); const { HELP } = await import('./marks.mjs');
  jobs = Object.entries(UI).map(([name, [kind, code]]) => ({ name, kind, w: 512, h: 512, outW: 256, outH: 256, q: 0.97, spp: +(process.env.SPP || 96), expo: 1.3, src: `${lib}\n${kind === 4 ? HELP : PLATE}\nvoid scene(inout H h, vec3 p) { ${code} }\n${read('shade.glsl')}` }));
} else if (what === 'items') {
  // Món đồ của từng lá, bỏ nền huy hiệu: nguyên liệu cho tranh lá (tools/fx/card_art.py khắc lại rồi đặt lên giấy cũ)
  const { ICONS } = await import('./icons.mjs'); const { HELP } = await import('./marks.mjs');
  jobs = Object.entries(ICONS).map(([name, [, code]]) => ({ name, kind: 4, w: 768, h: 768, outW: 512, outH: 512, q: 0.95, spp: +(process.env.SPP || 64), expo: 1.4, src: `${lib}\n${HELP}\nvoid scene(inout H h, vec3 p) { ${code} }\n${read('shade.glsl')}` }));
} else if (what === 'seat') {
  const { SEAT, HELP } = await import('./seat.mjs');
  jobs = Object.entries(SEAT).map(([name, f]) => ({ name, kind: 4, w: f.w * 2, h: f.h * 2, outW: f.w, outH: f.h, q: 0.95, spp: +(process.env.SPP || 96), expo: 1.35, src: `${lib}\n${HELP}\nvoid scene(inout H h, vec3 p) { ${f.code} }\n${read('shade.glsl')}` }));
} else if (what === 'ranks') {
  const { RANKS, HELP } = await import('./ranks.mjs');
  jobs = Object.entries(RANKS).map(([name, f]) => ({ name, kind: 4, flat: 1, w: f.w * 2, h: f.h * 2, outW: f.w, outH: f.h, q: 0.95, spp: +(process.env.SPP || 16), expo: 1.35, src: `${lib}\n${HELP}\nvoid scene(inout H h, vec3 p) { ${f.code} }\n${read('tones.glsl')}\n${read('paint.glsl')}` }));
} else if (what === 'choice') {
  const { CHOICE } = await import('./choice.mjs'); const { HELP } = await import('./ranks.mjs');
  jobs = Object.entries(CHOICE).map(([name, f]) => ({ name, kind: 4, flat: 1, w: f.w * 2, h: f.h * 2, outW: f.w, outH: f.h, q: 0.95, spp: +(process.env.SPP || 16), expo: 1.35, src: `${lib}\n${HELP}\nvoid scene(inout H h, vec3 p) { ${f.code} }\n${read('tones.glsl')}\n${read('paint.glsl')}` }));
} else if (what === 'mascot') {
  const { MASCOT, HELP2 } = await import('./mascot.mjs'); const { HELP } = await import('./ranks.mjs'); const size = +(process.env.SIZE || 512);
  jobs = Object.entries(MASCOT).map(([name, code]) => ({ name, kind: 4, flat: 1, w: size, h: size, outW: size, outH: size, q: 0.96, spp: +(process.env.SPP || 16), src: `${lib}\n${HELP}\n${HELP2}\nvoid scene(inout H h, vec3 p) { ${code} }\n${read('tones.glsl')}\n${read('paint.glsl')}` }));
} else if (what === 'tacke') {
  const { TACKE, HELP4 } = await import('./tacke.mjs'); const { HELP } = await import('./ranks.mjs'); const size = +(process.env.SIZE || 512);
  jobs = Object.entries(TACKE).map(([name, code]) => ({ name, kind: 4, flat: 1, w: size, h: size, outW: size, outH: size, q: 0.97, spp: +(process.env.SPP || 16), src: `${lib}\n${HELP}\n${HELP4}\nvoid scene(inout H h, vec3 p) { ${code} }\n${read('tones.glsl')}\n${read('paint.glsl')}` }));
} else if (what === 'bantau') {
  const { BANTAU, HELP5 } = await import('./bantau.mjs'); const Z = +(process.env.CELL || 320); // điểm ảnh cho một ô, thu còn một nửa
  const flat = read('shade.glsl').replace('vec3 o = vec3(0, 0, 8), d = normalize(vec3(u, 0) - o)', 'vec3 o = vec3(u, 8.), d = normalize(vec3(0., .0002, -1.))'); // nhìn thẳng từ trên, không phối cảnh
  jobs = Object.entries(BANTAU).map(([name, [cols, rows, code]]) => ({ name, kind: 4, w: cols * Z, h: rows * Z, outW: cols * Z / 2, outH: rows * Z / 2, q: 0.97, spp: +(process.env.SPP || 96), expo: 1.35, src: `${lib}\n${HELP5}\nvoid scene(inout H h, vec3 p) { ${code} }\n${flat}` }));
} else if (what === 'captains') {
  const { CAPTAINS } = await import('./captains.mjs'); const size = +(process.env.SIZE || 1024);
  jobs = Object.entries(CAPTAINS).map(([name, code]) => ({ name, kind: 4, w: size, h: size, outW: size, outH: size, q: 0.95, spp: +(process.env.SPP || 96), expo: 1.35, src: `${lib}\n${code}\n${read('shade.glsl')}` }));
} else if (what === 'fx') {
  const { FX, HELP } = await import('./fx.mjs');
  jobs = Object.entries(FX).map(([name, f]) => ({ name: `fx_${name}`, kind: 4, w: f.w * 2, h: f.h * 2, outW: f.w * +(process.env.BIG || 1), outH: f.h * +(process.env.BIG || 1), q: 0.96, spp: +(process.env.SPP || 96), expo: 1.35, src: `${lib}\n${HELP}\nvoid scene(inout H h, vec3 p) { ${f.code} }\n${read('shade.glsl')}` }));
} else {
  const { BANNERS } = await import('./banners.mjs'); const { HELP } = await import('./ranks.mjs');
  // Mỗi cảnh hai ảnh: rộng cho máy tính, _m cho điện thoại
  jobs = Object.entries(BANNERS).flatMap(([name, b]) => [[name, b.wide, 1600, 600], [`${name}_m`, b.tall, 1080, 720]].map(([n, cam, w, h]) => ({ name: n, kind: 0, flat: 1, w, h, outW: w, outH: h, q: 0.88, spp: +(process.env.SPP || 14), src: `${lib}\n${HELP}\n${read('tones.glsl')}\n${cam}\n${b.code}\n${read('paintview.glsl')}` })));
}
for (const j of jobs) j.src = j.src.replace('//KIND', String(j.kind));
if (only.length) jobs = jobs.filter((j) => only.includes(j.name));
if (['items', 'ui', 'captains', 'mascot', 'tacke', 'bantau'].includes(what) && !process.env.OUT) throw new Error(`${what} cần OUT=<thư mục tạm>`);
const out = process.env.OUT || path.join(ASSETS, { icons: 'games/loan-bien/status', marks: 'games/loan-bien/log', fx: 'games/loan-bien/fx', seat: 'games/loan-bien/seat', ranks: 'games/loan-bien/ranks', choice: 'platform/hub/choices' }[what] || 'platform/hub/banners'); fs.mkdirSync(out, { recursive: true });
const page = `<script>(async()=>{const say=(p,b)=>fetch(p,{method:'POST',body:b});
const VS='#version 300 es\\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
const PAINT='#version 300 es\\nprecision highp float;uniform sampler2D T;uniform vec2 R;uniform int K;out vec4 O;void main(){ivec2 p=ivec2(gl_FragCoord.xy),M=ivec2(R)-1;float best=1e9;vec3 c=vec3(0);for(int s=0;s<4;s++){vec3 m=vec3(0),v=vec3(0);ivec2 g=ivec2(s%2*2-1,s/2*2-1);for(int i=0;i<=K;i++)for(int j=0;j<=K;j++){vec3 t=texelFetch(T,clamp(p+g*ivec2(i,j),ivec2(0),M),0).rgb;m+=t;v+=t*t;}float n=float((K+1)*(K+1));m/=n;v=abs(v/n-m*m);float e=v.r+v.g+v.b;if(e<best){best=e;c=m;}}O=vec4(mix(texelFetch(T,p,0).rgb,c,.8),1);}';
const DEV='#version 300 es\\nprecision highp float;uniform sampler2D T;uniform float E,N;out vec4 O;void main(){vec4 t=texelFetch(T,ivec2(gl_FragCoord.xy),0);float a=t.a/N;vec3 c=t.a>0.?t.rgb/t.a*E*N:vec3(0);if(E<0.)c=t.a>0.?t.rgb/t.a:vec3(0);else{c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));}O=vec4(c,a);}';
const jobs=await(await fetch('/jobs'+location.search)).json();const c=document.createElement('canvas');c.width=jobs[0].w;c.height=jobs[0].h;const g=c.getContext('webgl2',{premultipliedAlpha:false,preserveDrawingBuffer:true});for(const j of jobs){const bin=[];
const prog=(fs)=>{const P=g.createProgram();bin.push(()=>g.deleteProgram(P));for(const[t,s]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,fs]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h));g.attachShader(P,h)}g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))throw Error('link '+g.getProgramInfoLog(P));g.useProgram(P);g.uniform2f(g.getUniformLocation(P,'R'),j.w,j.h);return P};
const t0=performance.now();try{if(!g.getExtension('EXT_color_buffer_float')||!g.getExtension('EXT_float_blend'))throw Error('card đồ hoạ thiếu bộ đệm số thực');
const P=prog(j.src),tex=(f)=>{const T=g.createTexture();bin.push(()=>g.deleteTexture(T));g.bindTexture(g.TEXTURE_2D,T);g.texStorage2D(g.TEXTURE_2D,1,f,j.w,j.h);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);return T},buf=(T)=>{const F=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,F);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,T,0);return F};
const tc=performance.now()-t0;const T=tex(g.RGBA32F),F=buf(T);g.viewport(0,0,j.w,j.h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.useProgram(P);const seed=g.getUniformLocation(P,'SEED');
g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.enable(g.SCISSOR_TEST);const N=256;for(let k=0;k<j.spp;k++){g.uniform1f(seed,k+1);for(let y=0;y<j.h;y+=N)for(let x=0;x<j.w;x+=N){g.scissor(x,y,N,N);g.drawArrays(g.TRIANGLES,0,3)}if(k%4==3)g.readPixels(0,0,1,1,g.RGBA,g.FLOAT,new Float32Array(4))}
g.disable(g.SCISSOR_TEST);g.disable(g.BLEND);g.bindTexture(g.TEXTURE_2D,T);const T2=j.paint?tex(g.RGBA8):null;if(j.paint){buf(T2)}else g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,T);
const D=prog(DEV);g.uniform1f(g.getUniformLocation(D,'E'),j.flat?-1:j.expo/j.spp);g.uniform1f(g.getUniformLocation(D,'N'),j.spp);g.drawArrays(g.TRIANGLES,0,3);
if(j.paint){g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,T2);const Q=prog(PAINT);g.uniform1i(g.getUniformLocation(Q,'K'),j.paint);g.drawArrays(g.TRIANGLES,0,3)}
let s=c;const half=(a,w,h)=>{const o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(a,0,0,w,h);return o};while(s.width/2>=j.outW)s=half(s,s.width/2,s.height/2);if(s.width!==j.outW)s=half(s,j.outW,j.outH);
const b=await new Promise(r=>s.toBlob(r,'image/webp',j.q));await say('/save?n='+j.name+'&t='+Math.round(tc)+'+'+Math.round(performance.now()-t0-tc),b)}catch(e){await say('/err?n='+j.name,String(e).slice(0,900))}bin.forEach(f=>f())}
await say('/done'+location.search,'')})()</script>`;
// Card đồ hoạ hay mất ngữ cảnh sau một hình dài, nên mỗi hình chạy trong một Edge ẩn riêng, bốn cái cùng lúc.
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(fs.existsSync);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'r3d-')), live = new Map(); let bad = 0;
const stop = () => { for (const { edge } of live.values()) edge.kill(); };
for (const e of ['SIGTERM', 'SIGINT']) process.on(e, () => { stop(); process.exit(1); });
const server = http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x'), parts = []; for await (const d of q) parts.push(d); const body = Buffer.concat(parts), n = u.searchParams.get('n');
  if (u.pathname === '/jobs') return s.end(JSON.stringify([jobs[+u.searchParams.get('i')]]));
  if (u.pathname === '/save') { fs.writeFileSync(path.join(out, `${n}.webp`), body); console.log(n, `${Math.round(body.length / 102.4) / 10} KB`, `${u.searchParams.get('t').replace(' ', ' ms biên dịch + ')} ms`); return s.end(); }
  if (u.pathname === '/err') { bad++; console.log('LỖI', n, String(body)); return s.end(); }
  if (u.pathname === '/done') { s.end(); live.get(+u.searchParams.get('i'))?.done(); return; }
  s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(page);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const one = (i) => new Promise((done) => {
  const dir = path.join(tmp, String(i));
  const edge = spawn(exe, ['--headless=new', `--use-angle=${process.env.ANGLE || 'vulkan'}`, '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--no-first-run', `--user-data-dir=${dir}`, `http://127.0.0.1:${server.address().port}/?i=${i}`], { stdio: 'ignore' });
  const late = setTimeout(() => { bad++; console.log('LỖI', jobs[i].name, 'quá 4 phút'); live.get(i)?.done(); }, 240000);
  live.set(i, { edge, done: () => { clearTimeout(late); live.delete(i); edge.kill(); done(); } });
});
let next = 0; await Promise.all(Array.from({ length: +(process.env.JOBS || 4) }, async () => { while (next < jobs.length) await one(next++); }));
server.close(); server.closeAllConnections(); await new Promise((r) => setTimeout(r, 800));
try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); } catch { /* Edge còn giữ file, thư mục tạm tự dọn sau */ }
process.exit(bad ? 1 : 0);
