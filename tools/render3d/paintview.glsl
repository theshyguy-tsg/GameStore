// Cảnh rộng sơn tay cho băng rôn. Cảnh khai báo: solid(h, p), cam, sky(d), lamp(i, c), NL, KEYD, KEYC, AMB, RIM, FOGC, FOGK. Có biển thì #define HASSEA và khai báo seaH(xz), SEA0, SEA1, SEA2.
H map(vec3 p) { H h = H(99., 0., p); solid(h, p);
#ifdef HASSEA
  U(h, (p.y - seaH(p.xz)) * .55, SEA, p);
#endif
  return h; }
bool trace(vec3 o, vec3 d, float a, float b, int n, out float t, out H h) { t = a; for (int i = 0; i < n; i++) { h = map(o + d * t); if (h.d < .0012 * max(t, 1.)) return true; t += h.d * .82; if (t > b) break; } return false; }
bool shiny(float m) { return m == RGOLD || m == GOLD || m == BRASS || m == COPPER || m == SILVER || m == STEEL || m == PLAT; }
const vec3 INKC = vec3(.075, .045, .040);
void main() {
  rs = uvec4(gl_FragCoord.xy, uint(SEED), 77u); for (int i = 0; i < 3; i++) rnd();
  vec2 u = ((gl_FragCoord.xy + vec2(rnd(), rnd()) - .5) * 2. - R) / R.y; vec3 o, d; cam(u, o, d); float t; H h; bool hit = trace(o, d, .5, 60., 190, t, h);
  vec3 c = sky(d), glow = vec3(0); float D = hit ? t : 60.;
  for (int i = 0; i < NL; i++) { vec3 lc, lp = lamp(i, lc); float s = clamp(dot(lp - o, d), 0., D), r = length(o + d * s - lp); glow += lc * (.020 / (r * r + .05) + .045 * exp(-r * 1.6)); }
  if (hit) {
    vec3 p = o + d * t, n = nor(p), e = -d; if (dot(n, d) > 0.) n = -n; vec3 c0, c1, c2, c3; tones(h.m, c0, c1, c2, c3); float bk = (fbm(vec3(rot(24.) * u * vec2(7., 34.), 1.)) - .47) * (h.m == SAND || h.m == ROCK || h.m == ENAMEL || h.m == WOOD || h.m == LEAF ? .4 : 1.), bl = fbm(vec3(u * 6., 4.)) - .47, tt; H s;
    float line = 0., w = 2.6 / R.y; for (int i = 0; i < 4; i++) { float a = float(i) * PI / 2. + .6; vec3 o2, d2; cam(u + w * vec2(cos(a), sin(a)), o2, d2); float t2; H k; bool hh = trace(o2, d2, .5, 60., 150, t2, k); if (!hh) line = max(line, .85); else { float gap = t2 - t; if (gap > .05 * t * .5 + .06) line = max(line, .8); if (k.m != h.m && abs(gap) > .004 * t) line = max(line, .62); if (dot(nor(o2 + d2 * t2), n) < .1 && h.m != SEA) line = max(line, .4); } }
    if (h.m == LAMP) c = mix(vec3(1., .78, .40), vec3(1., .95, .76), smoothstep(.3, .9, dot(n, e))), line *= .5;
    else if (h.m == FIRE) c = mix(vec3(.95, .36, .10), vec3(1., .88, .46), smoothstep(.25, .9, dot(n, e))), line = 0.;
#ifdef HASSEA
    else if (h.m == SEA) { H k = H(9., 0., p); solid(k, p); vec3 r = reflect(d, n); float v = .5 + 2.1 * (p.y - seaH(p.xz + vec2(.25, .5))) + .25 * bk + .7 * (n.y - .8);
      c = mix(SEA0, SEA1, smoothstep(.38, .48, v)); c = mix(c, SEA2, smoothstep(.74, .84, v) * .8); vec3 sk = sky(normalize(vec3(r.x, abs(r.y) + .02, r.z))); c = mix(c, sk, .30 * pow(1. - max(dot(n, e), 0.), 3.) + .06);
      c = mix(c, KEYC * vec3(.98, .95, .88), smoothstep(.955, .985, dot(r, KEYD) + .02 * bk) * .8); for (int i = 0; i < NL; i++) { vec3 lc, lp = lamp(i, lc) - p; float L = length(lp); c += lc * (.55 * smoothstep(.90, .985, dot(r, lp / L)) + .10) / (1. + L * L * .12); }
      float f = fbm(vec3(p.x * 1.5, p.z * 4.2, 2.)); float foam = smoothstep(.022, .010, abs(f - .53)) * smoothstep(.56, .80, v) * .75; foam = max(foam, smoothstep(.20, .10, k.d + .16 * (noise(vec3(p.xz * 9., 1.)) - .4))); c = mix(c, mix(SEA2, vec3(.90, .94, .90), .72) * mix(AMB, vec3(1), .5), foam); line = 0.; }
#endif
    else {
      if (h.m == DIAM || h.m == SAPH) { float f = fract(sin(dot(floor(n * 7. + .5), vec3(12.9, 78.2, 37.7))) * 43758.5); c1 = mix(c1, c3, step(.62, f)); c2 = mix(c1, c3, f); }
      if (h.m == WOOD || h.m == OAK) { float g = fbm(h.q * vec3(3., 34., 34.)); bl += .9 * (g - .47); }
      float ao = occ(p, n), ed = curve(p, n), nl = max(dot(n, KEYD), 0.), sh = nl > 0. && trace(p + n * .02, KEYD, .03, 14., 70, tt, s) ? 0. : 1., v = .16 + .58 * nl * sh + .10 * n.y + .14 * (ao - .5) + .17 * bk + .19 * bl;
      c = mix(c0, c1, smoothstep(.08, .18, v)); c = mix(c, c2, smoothstep(.33, .42, v)); c = mix(c, c3, smoothstep(.60, .70, v) * .75); if (shiny(h.m)) { vec3 r = reflect(d, n); c = mix(c, c3, smoothstep(.55, .62, dot(r, KEYD) + .3 * bk) * .8); c = mix(c, c0, smoothstep(-.2, -.6, r.y) * .5); }
      c = mix(c, c3, smoothstep(.45, .95, ed + .3 * bk) * .6); c = mix(c, c0, smoothstep(.5, .1, ao) * .65); c *= mix(AMB, KEYC, smoothstep(.05, .40, nl * sh));
      for (int i = 0; i < NL; i++) { vec3 lc, lp = lamp(i, lc) - p; float L = length(lp); lp /= L; float a = max(dot(n, lp), 0.) * .85 + .15; if (L > .45 && trace(p + n * .02, lp, .04, L - .35, 46, tt, s)) a *= .12; a /= 1. + L * L * .16; a = mix(a, floor(a * 5. + .5 + bk) / 5., .55); c += mix(c2, c3, .5) * lc * a * .95; }
      c += RIMC * smoothstep(.62, .80, 1. - max(dot(n, e), 0.) + .2 * bk) * smoothstep(-.2, .4, n.y) * .7; }
    c = mix(c, INKC, line * exp(-t * .03)); c = mix(c, FOGC, 1. - exp(-max(t - FOGA, 0.) * FOGK)); }
  c += glow; vec2 q = gl_FragCoord.xy / R; c *= 1. - .30 * pow(length((q - .5) * vec2(1.05, 1.15)), 2.2) * 1.6; c += (fbm(vec3(rot(24.) * u * vec2(9., 44.), 7.)) - .47) * .05; c = (c - .5) * 1.06 + .5;
  O = vec4(clamp(c, 0., 1.), 1.);
}
