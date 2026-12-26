/** Loạn Biển. `open`: sóng lớn cuộn lên nuốt màn hình, nước rút xuống để lộ trang game. `room`: cửa khoang tàu đóng sập, bánh lái xoay chốt, cửa mở vào phòng. */
import { Assets } from '../../assets-registry.js?v=20270131w';

export const open = {
  nameVi: 'Sóng cuộn', cover: 1000, hold: 260, reveal: 1000,
  box: { lift: 0.16, tilt: -9 }, // hộp được sóng nâng lên
  glsl: `
/* Mép sóng: k là độ cao chung, s để mỗi lớp một dáng */
float crest(float x, float k, float s) {
  float roll = .11 * sin(x * 2.4 + s * 2.1 - uTime * 1.9) + .045 * sin(x * 6.3 - uTime * 3.4 + s * 4.);
  return k + roll * (1. - .5 * uT) + (noise(vec2(x * 7. + s * 9., uTime * 1.6)) - .5) * .07;
}
vec4 swell(vec2 p, float h, float s, vec3 lit, vec3 deep) {
  float d = h - p.y;
  if (d < -.16) return vec4(0.);
  /* Tia nước bắn lên khỏi ngọn sóng */
  vec2 g = vec2(p.x * 34. + s * 13., p.y * 34. - uTime * 9.);
  float drop = smoothstep(.34, .0, length(fract(g) - .5 - (vec2(rand(g), rand(g + 7.)) - .5) * .5)) * step(.80 + (-d) * 1.2, rand(g + 3.));
  float torn = d + (noise(vec2(p.x * 24. + s, uTime * 5.)) - .5) * .045 + (noise(vec2(p.x * 70., uTime * 9. + s)) - .5) * .018;
  float body = smoothstep(0., .007, torn);
  /* Nước bị kéo lên theo mặt sóng nên vân chảy dọc */
  vec2 q = vec2(p.x * 3.4 + s * 5. + .25 * sin(d * 5. + s), d * 1.9 + uTime * 1.25);
  float run = fbm(vec2(q.x * 4.2, q.y * 1.5));
  vec3 c = mix(lit, deep, smoothstep(0., .62, d + (run - .5) * .22));
  c += vec3(.16, .42, .36) * exp(-max(d, 0.) * 8.) * (.5 + run);
  c *= .78 + .48 * run;
  float shine = pow(sat(noise(vec2(q.x * 9., q.y * 2.6)) * 1.35 - .32), 5.);
  c += vec3(.55, .78, .80) * shine * .5 * smoothstep(.7, .1, d);
  float lip = smoothstep(.085, 0., torn) * (.62 + .55 * noise(vec2(p.x * 40., d * 60. + uTime * 6.)));
  float web = lace(q * vec2(1.7, 1.25)) * smoothstep(.60, .03, d) * .85;
  c = mix(c, vec3(.90, .97, .98), sat(lip + web));
  return over(solid(c, body), solid(vec3(.86, .95, .97), drop * (1. - body) * .9));
}
/* Dưới mặt nước: vệt nắng chéo, bọt khí nổi, vân sáng lay động */
vec3 under(vec2 p) {
  vec3 c = mix(vec3(.010, .055, .095), vec3(.045, .30, .34), smoothstep(-.6, .62, p.y));
  vec2 q = turn(.34) * p;
  float ray = noise(vec2(q.x * 5. + 3., uTime * .35)) * noise(vec2(q.x * 13., uTime * .5 + 4.));
  c += vec3(.30, .62, .56) * ray * smoothstep(-.35, .6, p.y) * .85;
  c += vec3(.20, .50, .48) * lace(p * 4.5 + vec2(uTime * .25, uTime * .12)) * .20 * smoothstep(-.5, .5, p.y);
  vec2 g = vec2(p.x * 11., p.y * 11. - uTime * 3.2); vec2 o = fract(g) - .5 - (vec2(rand(g), rand(g + 5.)) - .5) * .6; float rr = .05 + .13 * rand(g + 9.); float l = length(o);
  c += vec3(.55, .85, .85) * step(.70, rand(g + 2.)) * (smoothstep(rr, rr - .03, l) * .16 + smoothstep(.035, 0., abs(l - rr)) * .5 + smoothstep(.05, 0., length(o - vec2(-rr, rr) * .4)) * .7);
  c += vec3(.10, .30, .30) * exp(-dot(p - vec2(0., .06), p - vec2(0., .06)) * 9.);
  return c * (1. - .55 * dot(p / vec2(ASPECT, 1.), p / vec2(ASPECT, 1.)) * 1.6);
}
vec4 scene(vec2 p) {
  if (uR <= 0.) {
    float tilt = p.x / ASPECT;
    vec4 c = vec4(0.);
    /* Ba lớp sóng nối nhau, lớp trước cao và sáng hơn */
    float a = mix(-.78, .95, easeIO(sat(uT * 1.25))), b = mix(-.86, .95, easeIO(sat(uT * 1.25 - .10))), d = mix(-.98, 1.05, easeIO(sat(uT * 1.25 - .24)));
    c = over(swell(p, crest(p.x, a - tilt * .30, 1.), 1., vec3(.09, .33, .36), vec3(.015, .09, .14)), c);
    c = over(swell(p, crest(p.x + .3, b + tilt * .22, 2.4), 2.4, vec3(.10, .42, .42), vec3(.015, .11, .16)), c);
    c = over(swell(p, crest(p.x - .2, d - tilt * .16, 4.1), 4.1, vec3(.14, .52, .49), vec3(.012, .10, .15)), c);
    float sink = smoothstep(.55, .86, uT - (p.y + .5) * .12);
    return over(solid(under(p), sink), c);
  }
  /* Nước rút: mặt nước hạ xuống, để lại vệt chảy trên màn hình */
  float k = easeIn(uR) * .45 + easeIO(uR) * .55;
  float h = mix(.70, -.86, k) + .035 * sin(p.x * 4. + uTime * 4.) + (noise(vec2(p.x * 9., uTime * 2.2)) - .5) * .08;
  float d = h - p.y;
  float body = smoothstep(0., .006, d);
  float lip = smoothstep(.055, 0., d) * (.55 + .7 * noise(vec2(p.x * 38., d * 70. - uTime * 7.)));
  vec3 c = mix(under(p), vec3(.12, .47, .46), smoothstep(.22, 0., d) * .7);
  c = mix(c, vec3(.92, .98, .99), sat(lip + lace(vec2(p.x * 5., d * 4. - uTime)) * smoothstep(.34, 0., d) * .8));
  float col = p.x * 26.; float seed = rand(vec2(col, 3.)); float len = (.10 + .55 * seed) * (1. - uR * .4);
  float run = smoothstep(.5, .12, abs(fract(col) - .5 + .12 * sin(p.y * 22. + seed * 20.))) * smoothstep(len, 0., -d) * step(.30, seed) * (1. - body) * (1. - smoothstep(.65, 1., uR));
  vec4 film = solid(mix(vec3(.42, .72, .74), vec3(.95), smoothstep(.2, .5, run) * .5), run * .42);
  return over(solid(c, body), film);
}` };

export const room = {
  nameVi: 'Cửa khoang tàu', cover: 760, hold: 620, reveal: 900,
  textures: { uA: Assets.url('platform/hub/materials/surface_ship_teak.webp'), uB: Assets.url('games/loan-bien/table/inlaid_mascot_emblem.webp'), uC: Assets.lb.fx('fx_helm.webp') },
  glsl: `
/* Một cánh cửa. u: khoảng cách tính từ mép giữa, y: dọc cửa */
vec3 door(float u, float y, float side) {
  vec3 c = texture2D(uA, vec2(y * .68 + .5 + side * .14, fract(u / 1.3 + .02 + side * .23))).rgb; /* ván sàn tàu, xoay cho thớ chạy dọc cửa */
  c = pow(c, vec3(.92)) * vec3(1.28, 1.02, .78);
  c *= .84 + .30 * fbm(vec2(u * 5. + side * 3., y * 1.4)); /* chỗ sậm chỗ nhạt cho khỏi đều */
  /* Đai đồng ngang, đinh tán */
  float by = abs(abs(y) - .315);
  float band = smoothstep(.036, .033, by);
  vec3 brass = mix(vec3(.30, .20, .08), vec3(.86, .64, .30), sat(.55 + (.033 - by) * 9. * sign(.315 - abs(y)) * -1. + .5 * noise(vec2(u * 30., y * 90.)) - .2));
  float rv = length(vec2((fract(u * 6.) - .5) / 6., by)); brass = mix(brass, vec3(.98, .84, .52) * (.55 + .6 * smoothstep(.014, 0., length(vec2((fract(u * 6.) - .5) / 6. + .004, by - .004)))), smoothstep(.015, .012, rv));
  c *= 1. - .5 * smoothstep(.058, .036, by) * (1. - band);
  c = mix(c, brass, band);
  /* Nẹp gỗ và viền đồng ở mép giữa */
  float st = smoothstep(.052, .049, u); c = mix(c, c * vec3(.62, .52, .46) + .02, st * (1. - band));
  c = mix(c, vec3(.80, .59, .27) * (.6 + .6 * noise(vec2(y * 60., 1.))), smoothstep(.009, .006, u));
  return c;
}
vec4 scene(vec2 p) {
  float shut = uT < .78 ? easeIn(uT / .78) : 1. - .035 * sin((uT - .78) / .22 * 3.1416) * (1. - uT);
  float gap = uR > 0. ? HALF * 1.12 * easeIO(sat(uR * 1.05)) : HALF * 1.08 * (1. - shut);
  /* Cửa sập làm rung cả khung */
  float hit = smoothstep(.76, .80, uT) * (1. - smoothstep(.80, 1., uT)) * (1. - step(.0001, uR));
  p += vec2(sin(uTime * 90.), cos(uTime * 77.)) * .007 * hit;
  float side = sign(p.x), u = abs(p.x) - gap;
  /* Đèn ấm trong phòng hắt ra qua khe cửa */
  float warm = uR > 0. ? (1. - smoothstep(.25, 1., uR)) : 0.;
  vec4 light = solid(vec3(1., .74, .38), warm * .55 * smoothstep(gap + .02, 0., abs(p.x)) * (.7 + .3 * noise(vec2(p.y * 5., uTime))));
  if (u < 0.) { float sh = smoothstep(-.09, 0., u) * .5 * (1. - smoothstep(.7, 1., uR)); return over(solid(vec3(0.), sh), light); }
  float swing = uR > 0. ? easeIO(uR) : 0.;
  vec3 c = door(u * (1. + swing * .55), p.y, side); /* cửa mở vào trong nên bề ngang co lại */
  /* La bàn đồng khảm giữa hai cánh, tách đôi theo cửa */
  vec4 em = stamp(uB, vec2(side * u, p.y), min(.80, ASPECT * 1.3)); c = mix(c * (1. - em.a * .35), em.rgb / max(em.a, .01) * vec3(1.25, 1.05, .8), em.a * .92);
  float l = length(p * vec2(.8, 1.)); c *= .42 + .95 * exp(-l * l * 3.2) + .25 * warm;
  c *= 1. - .55 * swing;
  c += vec3(1., .62, .25) * warm * .5 * exp(-u * 14.);
  /* Bụi bung ra khi cửa đóng */
  float dust = smoothstep(.76, .86, uT) * (1. - smoothstep(0., .3, uR)) * exp(-abs(p.x) * 5.5) * fbm(vec2(p.x * 7., p.y * 5. - uTime * .7)); c += vec3(.55, .44, .31) * dust * .42 * (1. - smoothstep(.0, 1.2, uTime - .6));
  /* Bánh lái: rơi vào giữa, xoay một vòng để mở chốt, rồi phóng về phía người chơi */
  float in_ = back(sat((uT - .52) / .48)); float spin = easeIO(sat((uTime - .80) / .62)); float size = min(.50, ASPECT * .82) * in_ * (1. + uR * uR * 2.6);
  vec2 h = turn(-spin * 4.712 - uR * 1.2) * p; float alpha = (1. - smoothstep(.10, .55, uR)) * step(.01, in_);
  vec4 sh = stamp(uC, turn(-spin * 4.712) * (p + vec2(-.012, .022)), size * 1.02); c *= 1. - .55 * sh.a * alpha;
  vec4 wheel = stamp(uC, h, size) * alpha;
  float click = smoothstep(.0, .1, uTime - 1.36) * (1. - smoothstep(.1, .5, uTime - 1.36)); c += vec3(1., .72, .34) * click * .8 * exp(-l * l * 16.);
  return over(wheel, over(solid(c, 1.), light));
}` };
