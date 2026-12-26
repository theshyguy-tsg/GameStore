/** Nối Từ: các quân chữ ngà lát kín màn hình như xếp chữ, thỉnh thoảng một quân lật sang chữ khác, rồi rơi xuống từng cột. */
const LETTERS = 'AĂÂBCDĐEÊGHIKLMNOÔƠPQRSTUƯVXYẤỆ';
/** Bảng 8 x 4 chữ, vẽ một lần bằng phông của game. */
function sheet() {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 });
  const g = c.getContext('2d');
  g.font = `700 84px ${getComputedStyle(document.documentElement).getPropertyValue('--font-heading') || 'Georgia, serif'}`;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
  for (let i = 0; i < 32; i += 1) g.fillText(LETTERS[i % LETTERS.length], (i % 8) * 128 + 64, Math.floor(i / 8) * 128 + 98);
  return c;
}
export const open = {
  nameVi: 'Quân chữ', cover: 950, hold: 300, reveal: 900,
  box: { lift: 0.06, tilt: -4 },
  textures: { uA: sheet },
  glsl: `
float glyph(vec2 u, float n) { n = floor(mod(n, 32.)); vec2 at = vec2(mod(n, 8.), 3. - floor(n / 8.)); return texture2D(uA, (at + clamp(u, .02, .98)) / vec2(8., 4.)).a; }
vec4 scene(vec2 p) {
  float s = .150; vec2 q = p / s; float col = floor(q.x), rc = rand(vec2(col + 50., 3.)); float drop = easeIn(sat(uR * 1.55 - rc * .36 - .02)) * 12.; q.y += drop; vec2 id = vec2(col, floor(q.y)), o = fract(q) - .5; float r = rand(id + 100.); if (uR > 0. && id.y * s > .52) return vec4(0.);
  float k = length(id * s * vec2(.7, 1.)) / (HALF * .7 + .5); float up = sat((uT * 1.75 - k * .55 - r * .32) * 3.6); if (up <= 0.) return vec4(0.);
  float size = back(up); vec2 g = turn((1. - up) * (r - .5) * 1.6 + (r - .5) * .035) * o / size; float e = .49 - max(abs(g.x), abs(g.y)); float corner = length(max(abs(g) - .40, 0.)) - .085;
  vec4 gap = solid(vec3(.20, .105, .045) * (.7 + .5 * noise(vec2(p.x * 9., p.y * 90.))), sat((uT - .72) * 5.) * step(p.y, .53 - drop * s + .02)); if (corner > 0.) return gap;
  float flip = fract(uTime * .42 + r * 3.); float turnOn = step(.72, rand(id + 9.)) * smoothstep(0., .16, flip) * (1. - smoothstep(.16, .32, flip)); float w = 1. - .96 * turnOn; vec2 t = vec2(g.x / 1., g.y / w); if (abs(t.y) > .49) return over(solid(vec3(.42, .30, .16), 1.), gap);
  vec3 c = mix(vec3(.80, .68, .47), vec3(.985, .945, .83), sat(.62 + g.y * .55 - g.x * .25 + (fbm(g * 4. + id) - .5) * .35)); c *= .97 + .05 * noise(vec2(g.x * 6. + id.x, g.y * 60.));
  float bev = smoothstep(-.055, 0., corner); c = mix(c, g.y > -g.x ? vec3(1., .985, .93) : vec3(.56, .42, .24), bev * .62); float n = floor(rand(id + 33.) * 31.9) + (flip > .16 ? 5. : 0.);
  float ink = glyph(t * 1.04 + .5, n), lite = glyph(t * 1.04 + .5 + vec2(-.012, .012), n); c = mix(c, vec3(1., .98, .9), lite * .5); c = mix(c, vec3(.25, .13, .05), ink * .93);
  c *= (.80 + .20 * w) * (.90 + .14 * r) * (1. - .22 * dot(p, p)); return over(solid(c, smoothstep(0., -.006, corner)), gap);
}` };
