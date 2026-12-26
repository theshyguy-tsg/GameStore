H map(vec3 p) { H h = H(9., 0., p); if (p.z < 1.15) scene(h, p); else h.d = min(h.d, p.z - 1.05); return h; }
// Sơn tay kiểu tranh trong game: mỗi chất liệu chỉ có bốn màu (khe, bóng, thân, sáng), mảng sáng tối chia bậc rõ, nét mực giữa các lớp và quanh hình. Không phản chiếu như ảnh chụp.
bool trace(vec3 o, vec3 d, float a, float b, out float t, out H h) { t = a; for (int i = 0; i < 110; i++) { h = map(o + d * t); if (h.d < .0012) return true; t += h.d * .85; if (d.z > .1 && o.z + d.z * t > 1.15) break; if (t > b) break; } return false; }
bool shiny(float m) { return m == RGOLD || m == GOLD || m == BRASS || m == COPPER || m == SILVER || m == STEEL || m == PLAT; }
const vec3 INKC = vec3(.092, .050, .030);
void main() {
  rs = uvec4(gl_FragCoord.xy, uint(SEED), 77u); for (int i = 0; i < 3; i++) rnd();
  vec2 j = vec2(rnd(), rnd()) - .5, u = ((gl_FragCoord.xy + j) * 2. - R) / R.y; vec3 o = vec3(0, 0, 8), d = normalize(vec3(u, 0) - o); float t; H h; bool hit = trace(o, d, 6.4, 9.9, t, h);
  vec3 g = hit ? nor(o + d * t) : vec3(0, 0, 1);
  // nét mực: so với bốn tia bên cạnh
  float line = 0., wide = 2.3 * R.y / 512.; int out_ = 0;
  for (int i = 0; i < 6; i++) { float a = float(i) * PI / 3. + .4; vec2 s = u + wide * 2. / R.y * vec2(cos(a), sin(a)); vec3 e = normalize(vec3(s, 0) - o); float t2; H k; bool hh = trace(o, e, 6.4, 9.9, t2, k);
    if (hh != hit) { line = 1.; out_++; } else if (hit) { float gap = t2 - t; if (gap < -.035) line = max(line, .95); else if (k.m != h.m && abs(gap) > .008) line = max(line, .62); else if (dot(nor(o + e * t2), g) < .25) line = max(line, .45); } }
  if (!hit) { O = out_ > 0 ? vec4(INKC, 1.) : vec4(0); return; }
  vec3 p = o + d * t, n = g, l = normalize(vec3(-.50, .74, .62)), c0, c1, c2, c3; tones(h.m, c0, c1, c2, c3);
  float t3; H s; float lit = trace(p + g * .01, l, .012, 1.4, t3, s) ? 0. : 1.; float ao = occ(p, g), ed = curve(p, g);
  float brush = fbm(vec3(rot(28.) * u * vec2(5., 26.), 1.)) - .47, blot = fbm(vec3(u * 5., 4.)) - .47;
  float v = .20 + .44 * max(dot(n, l), 0.) * mix(.35, 1., lit) + .13 * n.y + .13 * (ao - .5) + .16 * brush + .20 * blot - .05 * u.y * -1.;
  if (h.m == OAK) v += .22 * (fbm(vec3(u * vec2(3., 42.), 2.)) - .5);
  vec3 c = mix(c0, c1, smoothstep(.10, .20, v)); c = mix(c, c2, smoothstep(.36, .45, v)); c = mix(c, mix(c2, c3, .55), smoothstep(.60, .68, v));
  if (shiny(h.m)) { vec3 r = reflect(d, n); float b = smoothstep(.06, .10, r.y - .42 + .3 * brush) * smoothstep(.10, .05, r.y - .68 + .3 * brush) * smoothstep(-.75, .1, -r.x); c = mix(c, c3, .62 * b * lit); c = mix(c, c0, .42 * smoothstep(-.30, -.62, r.y + .2 * brush)); }
  if (h.m == DIAM || h.m == SAPH && KIND == 4) { float f = fract(sin(dot(floor(n * 7. + .5), vec3(12.9, 78.2, 37.7))) * 43758.5); if (h.m == DIAM) c = f < .28 ? c1 : f < .62 ? c2 : mix(c2, c3, f); }
  c = mix(c, c3, smoothstep(.45, .95, ed + .25 * brush) * .75); c = mix(c, c0, smoothstep(.52, .12, ao) * .65);
  O = vec4(mix(c, INKC, line), 1.);
}
