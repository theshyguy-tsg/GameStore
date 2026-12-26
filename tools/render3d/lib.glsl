#version 300 es
precision highp float;
precision highp int;
uniform vec2 R; out vec4 O;
#define KIND //KIND
#define PI 3.14159265
// Chất liệu
#define BRASS 1.
#define STEEL 2.
#define IRON 3.
#define WOOD 4.
#define OAK 5.
#define RED 6.
#define CLOTH 7.
#define ROPE 8.
#define GLASS 9.
#define ENAMEL 10.
#define FIRE 11.
#define PEARL 12.
#define NAVY 13.
#define BRONZE 14.
#define BONE 15.
#define RIM 16.
#define SILVER 17.
#define LEATHER 18.
#define DARK 19.
#define GHOST 20.
#define PAPER 21.
#define BLACK 22.
#define SHELL 23.
#define FELT 24.
#define SEA 25.
#define SKIN 26.
#define ROCK 27.
#define SAND 28.
#define LAMP 29.
#define WALL 30.
#define INK 31.
#define FOG 32.
#define GOLD 33.
#define KRAK 34.
#define SUCK 35.
#define EYE 36.
#define SAPH 37.
#define LEAF 38.
#define EGG 39.
#define PETAL 40.
#define YOLK 41.
#define WHITE 42.
#define TOMA 43.
#define BOMB 44.
// Kim loại và men của bộ hạng (ranks.mjs)
#define COPPER 45.
#define PLAT 46.
#define DIAM 47.
#define TEAL 48.
#define RGOLD 49.
#define GLINT 60.
// Gỗ sơn tay của quân cờ thuyền trưởng (captains.mjs)
#define P_SKIN 50.
#define P_NAVY 51.
#define P_BLACK 52.
#define P_CREAM 53.
#define P_RED 54.
#define P_LEATHER 55.
#define P_OAK 56.
// Chất liệu làng chài (bantau.mjs): buồm nhuộm củ nâu, tre, sành, đá ong
#define BUOM 69.
#define TRE 70.
#define SANH 71.
#define DAO 72.
struct H { float d; float m; vec3 q; };
void U(inout H h, float d, float m, vec3 q) { if (d < h.d) h = H(d, m, q); }
mat2 rot(float a) { a = radians(a); float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
// Toạ độ riêng của vật đã xoay: rz ngược chiều kim đồng hồ, ry đưa đầu +x lại gần người xem, rx ngả đỉnh về phía người xem
vec3 rz(vec3 p, float a) { p.xy = rot(a) * p.xy; return p; }
vec3 ry(vec3 p, float a) { p.xz = rot(a) * p.xz; return p; }
vec3 rx(vec3 p, float a) { p.yz = rot(a) * p.yz; return p; }
float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float sph(vec3 p, float r) { return length(p) - r; }
float ell(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cylx(vec3 p, float h, float r, float e) { vec2 d = vec2(length(p.yz) - r, abs(p.x) - h) + e; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - e; }
float cyly(vec3 p, float h, float r, float e) { return cylx(p.yxz, h, r, e); }
float cylz(vec3 p, float h, float r, float e) { return cylx(p.zyx, h, r, e); }
float conx(vec3 p, float h, float a, float b, float e) { float t = clamp(p.x / h * .5 + .5, 0., 1.); vec2 d = vec2((length(p.yz) - mix(a, b, t)) * .92, abs(p.x) - h) + e; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - e; }
float cap(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, c = b - a; return length(q - c * clamp(dot(q, c) / dot(c, c), 0., 1.)) - r; }
float torx(vec3 p, float a, float r) { return length(vec2(length(p.yz) - a, p.x)) - r; }
float tory(vec3 p, float a, float r) { return torx(p.yxz, a, r); }
float torz(vec3 p, float a, float r) { return torx(p.zyx, a, r); }
float ext(float d, float z, float h, float r) { vec2 w = vec2(d, abs(z) - h) + r; return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, c = b - a; return length(q - c * clamp(dot(q, c) / dot(c, c), 0., 1.)); }
float bx2(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
//POLY
// Nòng pháo nằm theo trục x, miệng ở +x
void barrel(inout H h, vec3 q, float L, float r, float m) {
  float d = conx(q, L, r, r * .7, .02);
  d = min(d, sph(q + vec3(L + r * .55, 0, 0), r * .34)); d = min(d, ell(q + vec3(L, 0, 0), vec3(r * .55, r * .98, r * .98)));
  d = min(d, torx(q - vec3(L - .02, 0, 0), r * .72, r * .2)); d = min(d, torx(q + vec3(L * .86, 0, 0), r * .96, r * .13));
  d = min(d, torx(q + vec3(L * .2, 0, 0), r * .86, r * .12)); d = min(d, torx(q - vec3(L * .45, 0, 0), r * .76, r * .1));
  d = max(d, -cylx(q - vec3(L, 0, 0), .16, r * .5, 0.)); U(h, d, m, q);
  U(h, cylx(q - vec3(L - .14, 0, 0), .02, r * .52, 0.), DARK, q);
}
void wheel(inout H h, vec3 q, float r) {
  U(h, cylz(q, .06, r, .025), WOOD, q); U(h, torz(q - vec3(0, 0, .02), r, .03), IRON, q); U(h, ell(q - vec3(0, 0, .06), vec3(r * .34, r * .34, .06)), BRASS, q);
}
// Thùng gỗ đứng
void cask(inout H h, vec3 q, float H0, float r, float wood, float hoop) {
  float R0 = r - .42 * r * (q.y * q.y) / (H0 * H0) * .55, a = atan(q.x, q.z), l = length(q.xz);
  float g = smoothstep(.05, .0, abs(fract(a / PI * 8.) - .5)) * .012;
  U(h, max((l - R0 + g) * .85, abs(q.y) - H0), wood, vec3(q.y, l, a * 2.));
  float b = min(min(abs(q.y - H0 * .84), abs(q.y + H0 * .84)), min(abs(q.y - H0 * .36), abs(q.y + H0 * .36)));
  U(h, max(abs(l - R0) - .022, b - .045) * .85, hoop, q);
}
// Súng ngắn: nòng chỉ sang -x, báng ở góc phải dưới. kind 0 một nòng, 1 hai nòng chồng, 2 chùm nòng, 3 nòng loe
void pistol(inout H h, vec3 q, float len, float kind) {
  float s = poly7(q.xy, vec2(-.3, .1), vec2(.2, .16), vec2(.42, .06), vec2(.7, -.44), vec2(.46, -.56), vec2(.2, -.12), vec2(-.3, -.05));
  U(h, ext(s, q.z, .1, .07), WOOD, vec3(q.y * .6 + q.x, q.y, q.z));
  U(h, ell(rz(q - vec3(.58, -.51, 0), 25.), vec3(.17, .09, .13)), BRASS, q);
  vec3 b = q - vec3(-len * .5 + .12, .16, 0);
  if (kind < .5) { U(h, max(cylx(b, len * .5 + .1, .082, .015), -cylx(b + vec3(len * .5 + .1, 0, 0), .1, .045, 0.)), STEEL, b); U(h, torx(b + vec3(len * .5 + .06, 0, 0), .08, .03), BRASS, b); U(h, torx(b + vec3(.02, 0, 0), .085, .025), BRASS, b); }
  else if (kind < 1.5) { vec3 c = b; c.y = abs(c.y - .02) - .085; U(h, max(cylx(c, len * .5 + .1, .08, .015), -cylx(c + vec3(len * .5 + .1, 0, 0), .1, .045, 0.)), STEEL, b); U(h, box(b + vec3(len * .5 + .02, -.02, 0), vec3(.045, .19, .105), .02), BRASS, b); U(h, box(b - vec3(.02, .02, 0), vec3(.05, .19, .11), .02), BRASS, b); }
  else if (kind < 2.5) { vec3 c = b - vec3(0, .03, 0); float a = floor(atan(c.y, c.z) / (PI / 3.) + .5) * PI / 3.; vec2 o = vec2(sin(a), cos(a)) * .125; U(h, max(cylx(vec3(c.x, c.y - o.x, c.z - o.y), len * .5 + .08, .066, .012), -cylx(vec3(c.x + len * .5 + .08, c.y - o.x, c.z - o.y), .1, .036, 0.)), STEEL, c); U(h, cylx(c - vec3(len * .5 + .02, 0, 0), .06, .21, .02), BRASS, c); U(h, cylx(c + vec3(len * .3, 0, 0), .035, .2, .015), BRASS, c); }
  else { float t = clamp((-b.x / (len * .5 + .1)) * .5 + .5, 0., 1.), r = .085 + .2 * t * t * t; float d = max((length(b.yz) - r) * .8, abs(b.x) - len * .5 - .1); d = max(d, -(length(b.yz) - r + .035) * .8 * step(.0, 1.) - step(b.x, -len * .5 + .25) * 0. - (b.x > -len * .5 + .12 ? 9. : 0.)); U(h, d, BRASS, b); U(h, cylx(b + vec3(len * .5 - .12, 0, 0), .02, .12, 0.), DARK, b); U(h, torx(b + vec3(len * .5 + .08, 0, 0), .275, .03), BRASS, b); }
  U(h, box(q - vec3(.2, .05, .1), vec3(.14, .055, .025), .02), SILVER, q);
  U(h, ext(poly4(q.xy, vec2(.2, .1), vec2(.32, .1), vec2(.4, .34), vec2(.28, .3)), q.z - .06, .04, .02), SILVER, q);
  U(h, cap(q, vec3(.1, .16, .1), vec3(.14, .3, .1), .03), SILVER, q);
  U(h, max(torz(q - vec3(.06, -.13, 0), .11, .024), q.y + .05), BRASS, q);
}
