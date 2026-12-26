/** Bài Thú: vảy rồng ngọc viền vàng mọc lên thành từng lớp chéo qua màn hình, rồi rụng đi theo cùng một chiều. */
export const open = {
  nameVi: 'Vảy rồng', cover: 950, hold: 240, reveal: 900,
  box: { lift: 0.07, tilt: -6 },
  glsl: `
vec4 scene(vec2 p) {
  float s = .175; vec2 q = p / s; vec4 c = vec4(0.); float reach = ASPECT + 1.6;
  float under_ = smoothstep(.0, .12, sat(uT * 1.9 - .55 - (p.x + HALF - p.y * .6 + .5) / reach * .9)) * (1. - smoothstep(0., .10, uR * 1.9 - (p.x + HALF - p.y * .6 + .5) / reach * .95 - .02));
  c = solid(vec3(.015, .10, .075), under_);
  /* Xếp từ hàng dưới lên để vảy trên đè vảy dưới như thật */
  for (float j = 2.; j >= -2.; j -= 1.) {
    float row = floor(q.y / .55) + j; float odd = mod(row, 2.);
    for (float i = -1.; i <= 1.; i += 1.) {
      float col = floor(q.x + .5 * odd) + i; vec2 at = vec2(col + .5 - .5 * odd, row * .55 + .55);
      vec2 w = at * s; float k = (w.x + HALF - w.y * .6 + .5) / reach + (rand(vec2(col + 60., row + 60.)) - .5) * .08;
      float up = back(sat((uT * 1.75 - k * .95) * 3.6)), off = sat((uR * 1.8 - k * .95) * 3.2); float size = up * (1. - easeIn(off));
      if (size < .02) continue;
      vec2 o = q - at; o.y += off * off * .9; o = turn(off * 1.2 * (rand(vec2(col + 9., row + 30.)) - .5)) * o / size;
      float r = length(o * vec2(1., .92) + vec2(0., .10)); float tip = max(r - .60, abs(o.x) * .9 + (-o.y) * .55 - .66); if (tip > 0.) continue;
      float lit = sat(.55 + o.y * .8 - o.x * .35); float vein = fbm(o * 3.4 + at * 3.); float rib = smoothstep(.05, 0., abs(o.x)) * .35;
      vec3 jade = mix(vec3(.02, .17, .125), vec3(.13, .53, .36), lit * .75 + vein * .35 - .12); jade += vec3(.55, .95, .72) * pow(sat(1. - length(o - vec2(-.16, .18)) * 2.6), 2.5) * .55; jade += rib * vec3(.20, .45, .30);
      float gold = smoothstep(-.085, -.055, tip); vec3 rim = mix(vec3(.38, .23, .06), vec3(1., .83, .44), sat(lit * 1.1 + .25 * sin(tip * 300.)));
      vec3 k3 = mix(jade, rim, gold); k3 *= .55 + .55 * smoothstep(0., -.03, tip); float flash = exp(-pow((uTime * 1.5 - k * 2.1 - .35) * 4., 2.)); k3 += vec3(.7, 1., .75) * flash * .16;
      c = over(solid(k3, smoothstep(0., -.02, tip)), c);
    }
  }
  return c;
}` };
