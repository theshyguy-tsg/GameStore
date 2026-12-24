H map(vec3 p) { H h = H(9., 0., p); plate(h, p); if (p.z < 1.15) scene(h, p); else h.d = min(h.d, p.z - 1.05); return h; }
// Phòng chụp: hộp đèn lớn trên trái (chiếu thẳng), dải đèn ấm bên phải, tường tối, sàn hắt nâu
const vec3 KEY = vec3(-.52, .70, .62);
vec3 studio(vec3 d, bool key) {
  vec3 c = mix(vec3(.05, .05, .06), vec3(.42, .47, .55), smoothstep(-.4, 1., d.y)) * .9;
  if (key) { vec3 k = normalize(KEY), x = normalize(cross(k, vec3(0, 1, 0))), y = cross(x, k); float z = dot(d, k); vec2 u = vec2(dot(d, x), dot(d, y)) / max(z, .01); float b = bx2(u, vec2(.52, .36), .05); if (z > 0.) { float g = .75 + .25 * smoothstep(.5, 0., length(u)); g *= 1. - .85 * smoothstep(.022, .010, min(abs(u.x), abs(u.y))); c += vec3(1., .95, .87) * 8.5 * g * smoothstep(.02, -.02, b); } }
  c += vec3(1., .58, .27) * 3.4 * smoothstep(.10, .04, abs(d.x - .84)) * smoothstep(-.75, -.2, d.y) * step(-.2, d.z);
  c += vec3(.62, .76, 1.) * 1.1 * smoothstep(.12, .05, abs(d.x + .93)) * step(-.3, d.z);
  c += vec3(.34, .18, .075) * smoothstep(.0, -1., d.y); return c;
}
bool trace(vec3 o, vec3 d, float a, float b, out float t, out H h) { t = a; for (int i = 0; i < 72; i++) { h = map(o + d * t); if (h.d < .0014) return true; t += h.d * .88; if (d.z > .1 && o.z + d.z * t > 1.15) break; if (t > b) break; } return false; }
void main() {
  rs = uvec4(gl_FragCoord.xy, uint(SEED), 77u); for (int i = 0; i < 3; i++) rnd();
  vec2 u = ((gl_FragCoord.xy + vec2(rnd(), rnd()) - .5) * 2. - R) / R.y;
  vec3 o = vec3(0, 0, 8), d = normalize(vec3(u, 0) - o), T = vec3(1), C = vec3(0); float t; H h; bool key = true; float A = 0.;
  for (int b = 0; b < 3; b++) {
    bool hit = b == 0 ? trace(o, d, 6.4, 9.9, t, h) : trace(o, d, .012, 2.6, t, h);
    if (!hit) { if (b > 0) C += T * studio(d, key); break; }
    A = 1.; vec3 p = o + d * t, g = nor(p), n, a, em; float me, ro; if (dot(g, d) > 0.) g = -g;
    n = b < 2 ? bump(h.m, h.q, p, g, b == 0 ? .85 : .4) : g; if (dot(n, d) > -.02) n = normalize(n - d * (dot(n, d) + .03));
    float cav = b == 0 ? 1. - occ(p, g) : .2, ed = b == 0 ? curve(p, g) : 0.; mats(h.m, h.q, g, clamp(cav, 0., 1.), ed, a, me, ro, em); C += T * em * (b == 0 ? 1. : .5);
    p += g * .004; float nv = max(-dot(n, d), 0.), F = .04 + .96 * pow(1. - nv, 5.) * (1. - ro * .85); vec3 r = reflect(d, n);
    if (rnd() < me) { d = normalize(r + ball() * ro * ro * rnd() * 1.3); T *= mix(a, vec3(1), pow(1. - nv, 5.) * .6); key = true; }
    else if (rnd() < F) { d = normalize(r + ball() * ro * ro * rnd() * 1.3); key = true; }
    else { T *= a; vec3 k = normalize(KEY), x = normalize(cross(k, vec3(0, 1, 0))), y = cross(x, k), l = normalize(k + x * (rnd() - .5) * 1.04 + y * (rnd() - .5) * .72); float nl = dot(n, l), t2; H h2;
      if (nl > 0. && dot(g, l) > 0. && !trace(p, l, .01, 2.2, t2, h2)) C += T * vec3(1., .95, .87) * 8.5 * .62 / PI * nl * .85; d = normalize(n + ball() * .999); key = false; }
    if (dot(d, g) <= 0.) d = normalize(d - g * (dot(d, g) - .02)); o = p;
    if (b > 1) { float q = clamp(max(T.x, max(T.y, T.z)), .05, 1.); if (rnd() > q) break; T /= q; }
  }
  O = A > 0. ? vec4(min(C, vec3(14.)), 1.) : vec4(0);
}
