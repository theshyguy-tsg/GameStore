/** Ma Sói: sương đêm khép lại quanh vầng trăng, rừng thông dựng lên với những đôi mắt, rồi bốn vết cào xé toạc màn đêm. */
export const open = {
  nameVi: 'Vuốt sói', cover: 1050, hold: 340, reveal: 860,
  box: { lift: 0.05, tilt: 4 },
  glsl: `
/* Một hàng thông: trả về 1 nếu điểm nằm trong bóng cây */
float pines(vec2 p, float cell, float base, float tall, float s) {
  float f = 0.;
  for (float i = -1.; i <= 1.; i += 1.) {
    float id = floor(p.x / cell) + i; float r = rand(vec2(id + 40., s));
    float x = p.x - (id + .5 + (r - .5) * .5) * cell, top = base + tall * (.55 + .75 * rand(vec2(id + 90., s)));
    float d = top - p.y; float bough = d - abs(x) * .85; /* cành rủ xuống hai bên */ float tier = bough / (.021 + .012 * r) + noise(vec2(bough * 40., id)) * .9;
    float w = d * (.17 + .05 * r) + .012 - .026 * smoothstep(0., .9, fract(tier)) * smoothstep(0., .05, d) - .010 * noise(vec2(x * 160. + id, p.y * 130.)) + .012 * (noise(vec2(p.y * 22., id * 3. + sign(x))) - .5); w = max(w, d * .07 + .0015);
    f = max(f, smoothstep(.003, -.003, abs(x) - w) * step(0., d));
  }
  return max(f, smoothstep(base + .02, base, p.y + .03 * noise(vec2(p.x * 9., s))));
}
vec3 night(vec2 p) {
  vec3 c = mix(vec3(.035, .055, .125), vec3(.075, .125, .250), smoothstep(-.5, .45, p.y));
  vec2 m = p - vec2(0., .08); float l = length(m), R = min(.315, HALF * .92); /* màn dọc thì trăng nhỏ lại cho vừa bề ngang */
  /* Trăng: vầng lớn sau hộp game, có vết lõm và quầng */
  c += vec3(.42, .52, .78) * (.42 * exp(-max(l - R, 0.) * 7.) + .18 * exp(-max(l - R, 0.) * 2.2));
  float cr = fbm(m * 7. + 3.); float pit = smoothstep(.40, .62, cr) * .55 + smoothstep(.5, .8, noise(m * 17.)) * .22;
  vec3 moon = mix(vec3(.97, .95, .86), vec3(.60, .64, .74), pit) * (1. - .30 * smoothstep(.12, R, l));
  c = mix(c, moon, smoothstep(R, R - .006, l));
  /* Mây mỏng trôi ngang */
  float cloud = smoothstep(.48, .80, fbm(vec2(p.x * 2.1 + uTime * .22, p.y * 5.5 + 2.))); c = mix(c, vec3(.10, .14, .26) + vec3(.22, .26, .36) * exp(-l * 3.), cloud * .72);
  c = mix(c, vec3(.045, .075, .150), pines(p, .13, -.34, .30, 3.) * .92);
  float mist = fbm(vec2(p.x * 2.6 - uTime * .30, p.y * 4.2)) * smoothstep(.05, -.42, p.y); c = mix(c, vec3(.32, .40, .58), mist * .62);
  float edge = abs(p.x) / HALF; c = mix(c, vec3(.010, .016, .036), pines(p + vec2(0., .06 - .10 * edge * edge), .23, -.47, .44, 8.));
  /* Mắt rình trong rừng, thỉnh thoảng chớp */
  vec2 g = vec2(p.x / .27, 0.); float id = floor(g.x), r = rand(vec2(id + 12., 4.)); vec2 e = vec2((fract(g.x) - .5) * .27, p.y + .36 + .06 * r);
  float blink = smoothstep(.02, .10, abs(fract(uTime * .55 + r) - .5)); vec2 q = vec2((abs(e.x) - .017) / .010, (e.y - (abs(e.x) - .017) * .35) / (.0062 * blink + .0005));
  float eye = exp(-dot(q, q)) * step(.42, r); c += vec3(1., .66, .16) * eye * 1.3 + vec3(.9, .4, .06) * .20 * exp(-dot(q, q) * .07) * step(.42, r);
  return c;
}
vec4 scene(vec2 p) {
  /* Sương cuộn từ ngoài vào */
  float l = length(p / vec2(max(HALF, .5) * 1.0, .62)); vec2 w = p * 2.4 + vec2(uTime * .25, 0.);
  float n = fbm(w + fbm(w * 1.4 + uTime * .3) * 1.5);
  float edge = mix(1.75, -.55, easeIO(uT)); float dark = smoothstep(edge - .05, edge + .42, l + (n - .5) * .95);
  vec3 c = mix(vec3(.20, .27, .42) * (.55 + n), night(p), smoothstep(.55, 1., dark));
  c = mix(c, night(p), smoothstep(.75, 1., uT));
  float a = max(dark, smoothstep(.86, 1., uT));
  if (uR <= 0.) return solid(c, a);
  /* Bốn vết cào chéo, tới lần lượt rồi toác rộng */
  vec2 q = turn(-.42) * p; float open_ = 0., rim = 0., hot = 0.;
  for (float i = 0.; i < 4.; i += 1.) {
    float t = sat(uR * 3.6 - i * .28); float s = (q.y + .06 * sin(i * 2.)) / .78; float reach = 1. - easeOut(t) * 2.; /* mũi vuốt đi từ trên xuống */
    float body = smoothstep(reach - .10, reach + .12, s) * (1. - smoothstep(.72, 1.02, abs(s)));
    float wide = .026 * easeOut(t) + 1.25 * easeIn(sat(uR * 1.35 - .36)); float x = q.x - (i - 1.5) * .185 - .05 * s * s;
    float fray = (noise(vec2(q.y * 34., i * 9.)) - .5) * .028 + (noise(vec2(q.y * 120., i)) - .5) * .010;
    float grow = max(body, smoothstep(.40, .72, uR)); float d = abs(x) - wide * grow + fray * grow;
    open_ = max(open_, smoothstep(.004, -.004, d) * step(.02, grow)); rim = max(rim, exp(-max(d, 0.) * 60.) * grow); hot = max(hot, exp(-abs(d) * 260.) * grow);
  }
  float cool = 1. - smoothstep(.45, .95, uR);
  c *= 1. - .55 * rim; c += vec3(.55, .72, 1.) * rim * .35 * cool + vec3(.95, .98, 1.) * hot * cool;
  return solid(c, (1. - open_) * (1. - smoothstep(.80, 1., uR)));
}` };
