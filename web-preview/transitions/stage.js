/**
 * Sân khấu chuyển cảnh: một canvas phủ màn hình, vẽ bằng card đồ họa. Chỉ lo máy móc, không biết gì về từng cảnh.
 *   ready(scene)  biên dịch và tải ảnh trước, để lúc bấm là chạy ngay
 *   draw(scene, { t, r, time, tint })  vẽ một khung hình
 * Máy không có WebGL 2 thì `ready` trả về false, index.js tự chuyển sang mờ dần đơn giản.
 */
import { LIB, TAIL, VERT } from './glsl.js?v=20270131w';
import { isEco } from '../motion/level.js?v=20270131w';

const programs = new Map(); // cảnh -> Promise<{ prog, at, textures } | null>
let gl = null;
let canvas = null;
let noise = null;

function open() {
  if (gl || canvas === false) return gl;
  canvas = Object.assign(document.createElement('canvas'), { className: 'tr-canvas' });
  gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) { canvas = false; return null; }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; canvas = null; programs.clear(); }); // máy thu hồi bộ nhớ: lần sau dựng lại
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const px = new Uint8Array(256 * 256 * 4);
  let s = 1720; // cùng một hạt giống nên lần nào cũng ra cùng một cảnh
  for (let i = 0; i < px.length; i += 1) { s = (s * 1664525 + 1013904223) >>> 0; px[i] = s >>> 24; }
  noise = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, noise);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
  filter(gl.REPEAT);
  return gl;
}
function filter(wrap) {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
}
async function texture(source) {
  let img = typeof source === 'function' ? source() : source;
  if (typeof img === 'string') { const el = new Image(); el.src = img; await el.decode(); img = el; }
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  filter(gl.CLAMP_TO_EDGE);
  return tex;
}
const nextFrame = () => new Promise((r) => setTimeout(r, 16));

async function build(scene) {
  if (!open()) return null;
  const shader = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  const parts = [shader(gl.VERTEX_SHADER, VERT), shader(gl.FRAGMENT_SHADER, LIB + scene.glsl + TAIL)];
  parts.forEach((s) => gl.attachShader(prog, s));
  gl.bindAttribLocation(prog, 0, 'a');
  gl.linkProgram(prog);
  // Biên dịch ở luồng khác nếu máy hỗ trợ, để trang không khựng
  const side = gl.getExtension('KHR_parallel_shader_compile');
  for (let i = 0; side && i < 180 && !gl.getProgramParameter(prog, side.COMPLETION_STATUS_KHR); i += 1) await nextFrame();
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('Cảnh chuyển không dựng được:', parts.map((s) => gl.getShaderInfoLog(s)).join(' ')); return null; }
  const textures = [];
  for (const [name, source] of Object.entries(scene.textures || {})) textures.push([name, await texture(source)]);
  return { prog, textures, at: (n) => gl.getUniformLocation(prog, n) };
}
export function ready(scene) {
  if (!programs.has(scene)) programs.set(scene, build(scene).catch((err) => { console.warn('Cảnh chuyển lỗi:', err.message); programs.delete(scene); return null; }));
  return programs.get(scene);
}

/** Cỡ khung vẽ: đủ nét cho màn hình thường, nhỏ hơn trên máy yếu. Cảnh toàn mảng lớn nên phóng lên vẫn mịn. */
function fit() {
  const cap = isEco() ? 620 : 1440;
  const k = Math.min(1, cap / Math.max(innerWidth, innerHeight)) * (isEco() ? 1 : Math.min(1.25, devicePixelRatio || 1));
  const w = Math.round(innerWidth * k); const h = Math.round(innerHeight * k);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}
export function mount(host) { fit(); host.prepend(canvas); }

export function draw(built, { t, r, time, tint }) {
  if (!gl) return;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(built.prog);
  gl.uniform2f(built.at('uRes'), canvas.width, canvas.height);
  gl.uniform1f(built.at('uTime'), time);
  gl.uniform1f(built.at('uT'), t);
  gl.uniform1f(built.at('uR'), r);
  gl.uniform3fv(built.at('uTint'), tint);
  [['uNoise', noise], ...built.textures].forEach(([name, tex], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(built.at(name), i); });
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
