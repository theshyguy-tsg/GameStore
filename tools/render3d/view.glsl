// Máy quay cho cảnh rộng. Cảnh khai báo: scene, sky, cam, lamp, NL, MIST.
H map(vec3 p) { H h = H(99., 0., p); scene(h, p); return h; }
bool trace(vec3 o, vec3 d, float a, float b, int n, out float t, out H h) { t = a; for (int i = 0; i < n; i++) { h = map(o + d * t); if (h.d < .0012 * max(t, 1.)) return true; t += h.d * .82; if (t > b) break; } return false; }
void main() {
  rs = uvec4(gl_FragCoord.xy, uint(SEED), 77u); for (int i = 0; i < 3; i++) rnd();
  vec2 u = ((gl_FragCoord.xy + vec2(rnd(), rnd()) - .5) * 2. - R) / R.y;
  vec3 o, d, T = vec3(1), C = vec3(0); cam(u, o, d); float t; H h;
  for (int b = 0; b < 3; b++) {
    bool hit = trace(o, d, b == 0 ? .5 : .03, b == 0 ? 60. : 22., b == 0 ? 190 : 80, t, h); float D = hit ? t : 60.;
    // quầng sáng của đèn trong hơi ẩm
    for (int i = 0; i < NL; i++) { vec3 lc, lp = lamp(i, lc); float s = clamp(dot(lp - o, d), 0., D), r = length(o + d * s - lp); C += T * lc * MIST * .010 / (r * r + .02) * exp(-r * .9); }
    if (!hit) { C += T * min(sky(d), vec3(b == 0 ? 50. : 4.)); break; }
    vec3 p = o + d * t, g = nor(p), n, a, em; if (dot(g, d) > 0.) g = -g; float me, ro; float fog = exp(-D * MIST * .045); C += T * sky(normalize(vec3(d.x, .06, d.z))) * (1. - fog); T *= fog;
    n = b == 0 ? bump(h.m, h.q, p, g, h.m == SEA ? 1. : .8) : g; if (dot(n, d) > -.02) n = normalize(n - d * (dot(n, d) + .03));
    float cav = b == 0 ? 1. - occ(p, g) : .2, ed = b == 0 && h.m != SEA ? curve(p, g) : 0.; mats(h.m, h.q, g, clamp(cav, 0., 1.), ed, a, me, ro, em); C += T * em * (b == 0 ? 1. : .6);
    p += g * .006; float nv = max(-dot(n, d), 0.), F = .04 + .96 * pow(1. - nv, 5.) * (1. - ro * .85); vec3 r = reflect(d, n);
    vec3 l; float nl, t2; H h2; vec3 dif = T * a * (1. - me);
    { int i = int(rnd() * float(NL)); vec3 lc, lp = lamp(i, lc) + ball() * .12; l = lp - p; float L = length(l); l /= L; nl = dot(n, l);
      if (nl > 0. && dot(g, l) > 0. && !trace(p, l, .03, L - .25, 60, t2, h2)) { float w = float(NL) / (L * L + .15); C += dif * lc * w * nl; vec3 hv = normalize(l - d); C += T * lc * w * mix(vec3(.05), a, me) * pow(max(dot(n, hv), 0.), mix(300., 9., sqrt(ro))) * mix(9., .7, sqrt(ro)) * nl; } }
    { l = normalize(MOON + ball() * .06); nl = dot(n, l); if (nl > 0. && dot(g, l) > 0. && !trace(p, l, .03, 14., 60, t2, h2)) C += dif * MOONC * nl; }
    if (rnd() < me) { d = normalize(r + ball() * ro * ro * rnd() * 1.3); T *= a; } else if (rnd() < F) d = normalize(r + ball() * ro * ro * rnd() * 1.3); else { T *= a; d = normalize(n + ball() * .999); }
    if (dot(d, g) <= 0.) d = normalize(d - g * (dot(d, g) - .02)); o = p;
  }
  O = vec4(min(C, vec3(12.)), 1.);
}
