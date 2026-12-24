/** Đảo Chính: rèm nhung tím viền vàng khép lại như màn kịch trong cung điện, rồi được vén sang hai bên. */
export const open = {
  nameVi: 'Rèm hoàng cung', cover: 950, hold: 260, reveal: 950,
  box: { lift: 0.04, tilt: 0 },
  glsl: `
vec4 scene(vec2 p) {
  float shut = uR > 0. ? 1. - easeIO(uR) : easeIO(uT);
  float y = p.y + .5; float side = sign(p.x);
  /* Mép rèm võng theo dây buộc khi đang vén */
  float tie = (1. - shut) * .26 * sin(sat(1. - abs(y - .34) / .9) * 3.1416) * -1.; float sway = .012 * sin(uTime * 5. + y * 7.) * (1. - abs(shut * 2. - 1.));
  float gap = (HALF + .06) * (1. - shut) * 1.04 + tie * HALF + sway - .012; float u = abs(p.x) - gap;
  vec4 back_ = vec4(0.);
  if (u >= 0.) {
    float full = max(HALF + .08 - gap, .06); float v = u / full; /* vén vào thì nếp dồn lại */
    float f = v * 9. + .5 * sin(v * 5. + side) + (noise(vec2(v * 6., y * 1.6)) - .5) * .8 + .22 * sin(y * 5. + v * 8. + uTime * 2.) * (1. - shut);
    float wave = cos(f * 6.2832), light = .5 + .5 * sin(f * 6.2832 + .8);
    vec3 c = mix(vec3(.085, .015, .115), vec3(.46, .10, .47), pow(light, 1.6)); c += vec3(.62, .30, .66) * pow(light, 9.) * .55; c *= .72 + .28 * wave;
    c *= .90 + .16 * noise(vec2(p.x * 160., p.y * 70.)); /* lông nhung */
    vec2 g = vec2(f, y * 7. + floor(f) * .5); vec2 o = fract(g) - .5; float lily = smoothstep(.17, .13, abs(o.x) * 1.4 + abs(o.y)) - smoothstep(.09, .05, abs(o.x) * 1.4 + abs(o.y)); c = mix(c, vec3(.88, .64, .26) * (.45 + .75 * light), lily * .62);
    /* Viền vàng và tua ở mép */
    float trim = smoothstep(.042, .039, u); float cord = .5 + .5 * sin((y * 90. + u * 160.)); c = mix(c, mix(vec3(.42, .24, .06), vec3(1., .82, .42), cord * smoothstep(0., .02, u) * smoothstep(.042, .022, u) + .15), trim);
    c *= .55 + .55 * smoothstep(0., .5, y) + .15; back_ = solid(c, 1.);
  } else back_ = solid(vec3(.05, .0, .07), smoothstep(-.10, 0., u) * .5 * (1. - smoothstep(.6, 1., uR)));
  /* Diềm trên cùng: các múi võng và tua vàng */
  float drop = uR > 0. ? 1. - easeIn(uR) : easeOut(uT); float x = (p.x + 10.) / .30; float scal = .5 - (.115 + .050 * sin(fract(x) * 3.1416)) * drop; float d = p.y - scal;
  if (d > -.035 * drop && drop > .01) {
    float fold = .5 + .5 * sin(fract(x) * 3.1416 * 5. + (.5 - p.y) * 30.); vec3 c = mix(vec3(.10, .015, .13), vec3(.50, .12, .50), fold * fold);
    float fringe = step(d, .0); c = mix(c, mix(vec3(.50, .30, .08), vec3(1., .84, .46), .5 + .5 * sin(p.x * 420.)), max(fringe, smoothstep(.016, .012, abs(d - .008)))); back_ = over(solid(c, fringe > .5 ? step(noise(vec2(p.x * 300., 1.)) * .035 * drop, -d + .008 + .02) : 1.), back_);
  }
  return back_;
}` };
