/* Pattern: bg-ink-water / bg-ink-develop / bg-foam-wipe (see PATTERNS.md). Self-contained, no deps.
   Ink in water, plain WebGL. A float texture holds ink density. Every step carries it along a slow
   curl-noise current, adds what the cursor stirs in and what drops land, and lets it fade.
   A display pass paints it as ink in milk (light) or champagne glitter in night water (dark).
   With a target photo the ink slowly floods an uneven pool and develops the photo like a print. */

export type InkOpts = {
  target?: HTMLImageElement | null;
  pull?: number;
  flow?: number;
  auto?: boolean;
  stir?: number;
  decay?: number;
  radius?: number;
  push?: number;
  sim?: number;
  /** Foam mode: the field starts full and creeps back (refill speed, ~0.004); the target photo shows where it is wiped away. */
  foam?: number;
  /** Let touch drags stir too (foam wiping on phones). Vertical drags still scroll. */
  touch?: boolean;
  /** Foam colour, CSS hex. */
  foamColor?: string;
};
export type Ink = {
  dropAt: (x: number, y: number, amt: number) => void;
  /** Drag a virtual finger along points (0..1 of the host), e.g. an intro swipe that clears foam. */
  wipe: (pts: [number, number][], ms?: number) => void;
  destroy: () => void;
};
type Env = { motion: () => boolean; dark: () => boolean; onMotion: (fn: (on: boolean) => void) => void; onTheme: (fn: () => void) => void };

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const NOISE = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 x){
  vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float field(vec2 p, float t){ return noise(p * 1.7 + vec2(0.0, t * 0.06)) + 0.5 * noise(p * 3.4 - vec2(t * 0.05, 0.0)); }
vec2 curl(vec2 p, float t){
  float e = 0.02;
  float a = field(p + vec2(0.0, e), t), b = field(p - vec2(0.0, e), t);
  float c = field(p + vec2(e, 0.0), t), d = field(p - vec2(e, 0.0), t);
  return vec2(a - b, -(c - d)) / (2.0 * e);
}`;

const VS = `attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

const STEP = `precision highp float;
uniform sampler2D uPrev, uTarget;
uniform vec2 uRes, uMouseVel;
uniform float uTime, uAspect, uDecay, uPull, uFlow, uFill;
uniform vec4 uMouse;
uniform vec4 uDrops[4];
uniform vec4 uDropVel[4];
${NOISE}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vec2(uv.x * uAspect, uv.y);
  vec2 vel = (curl(p * 1.6, uTime) * 0.0017 + curl(p * 4.2 + 7.0, uTime) * 0.0005) * uFlow;
  float add = 0.0;
  vec2 d = (uv - uMouse.xy) * vec2(uAspect, 1.0);
  float f = exp(-dot(d, d) / (uMouse.w * uMouse.w));
  vel += uMouseVel * f;
  add += uMouse.z * f;
  for (int i = 0; i < 4; i++) {
    vec4 dr = uDrops[i];
    if (dr.z <= 0.0) continue;
    vec2 dd = (uv - dr.xy) * vec2(uAspect, 1.0);
    float ff = exp(-dot(dd, dd) / (dr.w * dr.w));
    vel += uDropVel[i].xy * ff;
    add += dr.z * ff;
  }
  vec2 src = uv - vel;
  vec2 px = 1.0 / uRes;
  float c0 = texture2D(uPrev, src).r;
  float blur = (texture2D(uPrev, src + vec2(px.x, 0.0)).r + texture2D(uPrev, src - vec2(px.x, 0.0)).r
              + texture2D(uPrev, src + vec2(0.0, px.y)).r + texture2D(uPrev, src - vec2(0.0, px.y)).r) * 0.25;
  float ink = mix(c0, blur, 0.012 * uFlow) * uDecay + add;
  if (uFill > 0.0) {
    // foam creeps back from its edges, a little everywhere
    float n = noise(uv * 3.0 + uTime * 0.05);
    ink = mix(ink, 0.95 + 0.25 * n, uFill * (0.2 + 1.5 * blur));
  }
  if (uPull > 0.0) {
    // portrait: a soft uneven pool floods in, fastest next to ink that is already there
    float pool = smoothstep(0.52, 0.16, length((uv - vec2(0.5, 0.53)) * vec2(1.0, 1.12)) + (noise(uv * 2.4 + uTime * 0.04) - 0.5) * 0.3);
    ink = mix(ink, pool * 1.2, uPull * (0.08 + 4.0 * blur));
  }
  gl_FragColor = vec4(clamp(ink, 0.0, 2.0), 0.0, 0.0, 1.0);
}`;

const SHOW = `precision highp float;
uniform sampler2D uInk, uPhoto;
uniform vec2 uRes;
uniform float uVig, uPortrait, uAsp, uPAsp, uDark, uTime, uPx, uFlow, uFoam;
uniform vec3 uFoamCol;
${NOISE}
float den(vec2 t){ return texture2D(uInk, t).r; }
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
const vec3 LH = vec3(-0.247, 0.329, 0.911);
// one layer of glitter: a grid of ~2px cells, each may hold a flake if the glitter here is dense enough
float glit(vec2 q, float seed, float dens, vec3 n){
  vec2 gp = q * uRes / max(uPx * 1.7, 2.2);
  vec2 c = floor(gp) + seed, f = fract(gp) - 0.5;
  float r1 = h1(c), r2 = h1(c + 17.31), r3 = h1(c + 43.7);
  if (r1 > dens) return 0.0;
  vec2 o = (vec2(r2, r3) - 0.5) * 0.4;
  float dm = 1.0 - smoothstep(0.1, 0.42, length(f - o));
  float tw = pow(0.5 + 0.5 * sin(uTime * (1.1 + r3 * 4.0) + r1 * 90.0), 12.0);
  vec3 fN = normalize(n + vec3((r2 - 0.5) * 2.2, (r3 - 0.5) * 2.2, 0.0));
  float hit = pow(max(dot(fN, LH), 0.0), 140.0);
  return dm * (0.3 + 0.55 * r2 + tw * 1.5 + hit * 2.6);
}
vec2 photoUv(vec2 uv){
  float s = uAsp / uPAsp; vec2 t = uv;
  if (s < 1.0) t.x = 0.5 + (t.x - 0.5) * s; else t.y = 0.5 + (t.y - 0.5) / s;
  return t;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float d = den(uv);
  vec2 e = 1.5 / uRes;
  float gx = den(uv + vec2(e.x, 0.0)) - den(uv - vec2(e.x, 0.0));
  float gy = den(uv + vec2(0.0, e.y)) - den(uv - vec2(0.0, e.y));
  float edge = clamp(length(vec2(gx, gy)) * 6.0, 0.0, 1.0);
  float asp = uRes.x / uRes.y;
  if (uFoam > 0.5) {
    // suds over glossy paint: wiped areas show the photo and catch sparkles of light
    vec3 paint = texture2D(uPhoto, photoUv(uv)).rgb;
    float cover = smoothstep(0.08, 0.7, d);
    vec2 fp = uv * uRes / uPx;
    float bub = noise(fp / 22.0 + uTime * 0.03) * 0.55 + noise(fp / 9.0 - uTime * 0.02) * 0.3 + noise(fp / 4.0) * 0.15;
    vec3 foam = uFoamCol * (0.9 + 0.12 * bub) - vec3(0.05) * smoothstep(0.75, 1.5, d);
    vec3 col = mix(paint, foam, cover);
    col += edge * 0.18 * (1.0 - cover) - edge * 0.08 * cover;
    vec3 n = normalize(vec3(-gx * 3.0, -gy * 3.0, 0.4));
    float wet = smoothstep(0.02, 0.3, d) * (1.0 - cover);
    float g = glit(uv, floor(uTime * 1.4) * 3.1, (1.0 - cover) * 0.015 + wet * 0.18, n);
    col += vec3(1.0, 0.98, 0.95) * g * 0.5;
    gl_FragColor = vec4(col, 1.0);
    return;
  }
  if (uDark > 0.5) {
    vec3 night = vec3(0.059, 0.059, 0.067);
    night += 0.016 * (1.0 - smoothstep(0.1, 0.85, length(uv - 0.5) * 1.3)) * uVig;
    night += (noise(uv * vec2(asp, 1.0) * 300.0) - 0.5) * 0.01 * uVig;
    vec2 p = vec2(uv.x * asp, uv.y);
    vec2 vel = (curl(p * 1.6, uTime) * 0.0017 + curl(p * 4.2 + 7.0, uTime) * 0.0005) * uFlow * 36.0;
    vec3 n = normalize(vec3(-gx * 3.0, -gy * 3.0, 0.4));
    // two flake layers take turns drifting with the current, so flakes travel without smearing
    float T = 0.7, ph = uTime / T, pa = fract(ph), pb = fract(ph + 0.5);
    float wa = 1.0 - abs(2.0 * pa - 1.0), wb = 1.0 - wa;
    float sa = mod(floor(ph), 61.0) * 7.13, sb = mod(floor(ph + 0.5), 61.0) * 7.13 + 311.7;
    vec2 qa = uv - vel * pa * T, qb = uv - vel * pb * T;
    float cover = 1.0 - exp(-d * 2.0);
    vec3 tint = vec3(0.96, 0.85, 0.64);
    float g = glit(qa, sa, cover * 0.78, n) * wa + glit(qb, sb, cover * 0.78, n) * wb;
    vec3 col = night + tint * cover * 0.075 + tint * g;
    if (uPortrait > 0.5) {
      float l = smoothstep(0.06, 0.92, dot(texture2D(uPhoto, photoUv(uv)).rgb, vec3(0.299, 0.587, 0.114)));
      float dev = smoothstep(0.08, 0.85, d);
      float pd = dev * (0.06 + 0.86 * l);
      float g2 = glit(qa, sa, pd, n) * wa + glit(qb, sb, pd, n) * wb;
      col = night + tint * l * dev * 0.34 + tint * g2 * 0.85;
    }
    gl_FragColor = vec4(col, 1.0);
    return;
  }
  vec3 milk = vec3(0.914, 0.914, 0.902);
  milk -= 0.025 * smoothstep(0.35, 1.0, length(uv - 0.5) * 1.3) * uVig;
  milk += (noise(uv * vec2(asp, 1.0) * 300.0) - 0.5) * 0.012 * uVig;
  vec3 thin = vec3(0.36, 0.40, 0.50), thick = vec3(0.05, 0.05, 0.07);
  float cover = 1.0 - exp(-d * 2.3);
  vec3 ink = mix(thin, thick, smoothstep(0.15, 0.9, d));
  vec3 col = mix(milk, ink, cover);
  col -= edge * 0.08 * (1.0 - cover * 0.6);
  if (uPortrait > 0.5) {
    // darkroom print: where the ink has reached, the photo shows as a two-tone ink print
    float l = smoothstep(0.06, 0.92, dot(texture2D(uPhoto, photoUv(uv)).rgb, vec3(0.299, 0.587, 0.114)));
    vec3 print = mix(vec3(0.07, 0.075, 0.1), milk, l);
    float dev = smoothstep(0.08, 0.85, d);
    col = mix(milk, print, dev);
    col -= vec3(0.16, 0.15, 0.12) * edge * (1.0 - dev * 0.7);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export function makeInk(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  seeds: number[][],
  hint: HTMLElement | null,
  env: Env,
  o: InkOpts = {},
): Ink | null {
  const attrs: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false };
  const gl2 = canvas.getContext("webgl2", attrs) as WebGL2RenderingContext | null;
  const gl = (gl2 || canvas.getContext("webgl", attrs)) as WebGLRenderingContext | null;
  if (!gl) return null;

  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };
  const prog = (fs: string) => {
    const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    const p = gl.createProgram()!;
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.bindAttribLocation(p, 0, "aPos");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const u: Record<string, WebGLUniformLocation | null> = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i)!;
      u[info.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, info.name);
    }
    return { p, u };
  };
  const stepP = prog(STEP), showP = prog(SHOW);
  if (!stepP || !showP) return null;

  // the photo a portrait develops into
  let photo: WebGLTexture | null = null, pAsp = 1;
  const white = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, white);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  const setPhoto = (img: HTMLImageElement) => {
    photo = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, photo);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    } catch {
      photo = null;
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    pAsp = img.naturalWidth / img.naturalHeight;
  };
  if (o.target) {
    if (o.target.complete && o.target.naturalWidth) setPhoto(o.target);
    else o.target.addEventListener("load", () => setPhoto(o.target!), { once: true });
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  type Fmt = { internal: number; format: number; type: number; decay: number };
  type RT = { tex: WebGLTexture; fb: WebGLFramebuffer; ok: boolean };
  const makeRT = (w: number, h: number, f: Fmt): RT => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, f.internal, w, h, 0, f.format, f.type, null);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.clearColor(o.foam ? 1 : 0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex, fb, ok };
  };
  // best render-target format this device supports
  const fmts: Fmt[] = [];
  if (gl2) {
    if (gl2.getExtension("EXT_color_buffer_float") || gl2.getExtension("EXT_color_buffer_half_float"))
      fmts.push({ internal: gl2.RGBA16F, format: gl2.RGBA, type: gl2.HALF_FLOAT, decay: 0.9978 });
    fmts.push({ internal: gl2.RGBA8, format: gl2.RGBA, type: gl2.UNSIGNED_BYTE, decay: 0.975 });
  } else {
    const hf = gl.getExtension("OES_texture_half_float");
    gl.getExtension("OES_texture_half_float_linear");
    if (hf) fmts.push({ internal: gl.RGBA, format: gl.RGBA, type: hf.HALF_FLOAT_OES, decay: 0.9978 });
    fmts.push({ internal: gl.RGBA, format: gl.RGBA, type: gl.UNSIGNED_BYTE, decay: 0.975 });
  }
  let fmt: Fmt | null = null;
  for (const f of fmts) {
    const t = makeRT(4, 4, f);
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fb);
    if (t.ok) {
      fmt = f;
      break;
    }
  }
  if (!fmt) return null;
  const F = fmt;

  const SIM = o.sim || 0.55;
  const fc = (o.foamColor || "#eef0f3").replace("#", "");
  const foamRGB: [number, number, number] = [0, 2, 4].map((i) => Math.pow(parseInt(fc.slice(i, i + 2), 16) / 255, 1)) as [number, number, number];
  let A: RT | null = null, B: RT | null = null, W = 0, H = 0, sw = 0, shh = 0, dpr = 1;
  const build = () => {
    const r = host.getBoundingClientRect();
    W = Math.max(2, Math.round(r.width));
    H = Math.max(2, Math.round(r.height));
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    sw = Math.max(2, Math.floor(W * SIM));
    shh = Math.max(2, Math.floor(H * SIM));
    for (const t of [A, B]) if (t) {
      gl.deleteTexture(t.tex);
      gl.deleteFramebuffer(t.fb);
    }
    A = makeRT(sw, shh, F);
    B = makeRT(sw, shh, F);
  };
  build();

  type Drop = { x: number; y: number; amt: number; vx: number; vy: number; life: number };
  let drops: Drop[] = [];
  const mouse = { x: -1, y: -1, px: -1, py: -1, inside: false, down: false };
  let lastTouch = -10, nextDrop = 0, simTime = 0;
  const drop = (x: number, y: number, amt: number, vx?: number, vy?: number) => {
    drops.push({ x, y, amt, vx: vx ?? rand(-0.004, 0.004), vy: vy ?? rand(-0.006, -0.002), life: 1 });
    if (drops.length > 4) drops.shift();
  };
  const DV = new Float32Array(16), DVEL = new Float32Array(16);

  const step = (auto: boolean) => {
    simTime += 1 / 60;
    const t = simTime;
    if (auto && o.auto !== false && t > nextDrop) {
      nextDrop = t + rand(2.2, 3.6);
      if (t - lastTouch > 2.5) drop(rand(0.15, 0.85), rand(0.2, 0.8), rand(0.5, 0.9));
    }
    let mvx = 0, mvy = 0, amount = 0;
    const radius = (mouse.down ? 0.035 : 0.016) * (o.radius || 1);
    if (mouse.inside && mouse.px >= 0) {
      mvx = (mouse.x - mouse.px) / W;
      mvy = -(mouse.y - mouse.py) / H;
      amount = (mouse.down ? 0.09 : 0.035 * Math.min(1, Math.hypot(mvx, mvy) * 40)) * (o.stir ?? 1);
    }
    mouse.px = mouse.x;
    mouse.py = mouse.y;
    for (let i = 0; i < 4; i++) {
      const d = drops[i];
      if (d) {
        d.life -= 0.02;
        d.x += d.vx * 0.4;
        d.y += d.vy * 0.4;
        DV.set([d.x, d.y, Math.max(0, d.life) * d.amt * 0.16, 0.018 + (1 - d.life) * 0.022], i * 4);
        DVEL.set([d.vx, d.vy, 0, 0], i * 4);
      } else {
        DV.set([0, 0, 0, 0.01], i * 4);
        DVEL.set([0, 0, 0, 0], i * 4);
      }
    }
    drops = drops.filter((d) => d.life > 0);

    gl.bindFramebuffer(gl.FRAMEBUFFER, B!.fb);
    gl.viewport(0, 0, sw, shh);
    gl.useProgram(stepP.p);
    const u = stepP.u;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, A!.tex);
    gl.uniform1i(u.uPrev, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, photo || white);
    gl.uniform1i(u.uTarget, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(u.uRes, sw, shh);
    gl.uniform1f(u.uTime, t);
    gl.uniform1f(u.uAspect, W / H);
    gl.uniform1f(u.uDecay, o.decay || F.decay);
    gl.uniform1f(u.uFlow, o.flow ?? 1);
    gl.uniform1f(u.uPull, photo && !o.foam ? o.pull || 0.03 : 0);
    gl.uniform1f(u.uFill, o.foam || 0);
    gl.uniform4f(u.uMouse, mouse.x / W, 1 - mouse.y / H, amount, radius);
    gl.uniform2f(u.uMouseVel, clamp(mvx, -0.03, 0.03) * (o.push || 0.8), clamp(mvy, -0.03, 0.03) * (o.push || 0.8));
    gl.uniform4fv(u.uDrops, DV);
    gl.uniform4fv(u.uDropVel, DVEL);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const s = A;
    A = B;
    B = s;
  };
  const draw = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(showP.p);
    const u = showP.u;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, A!.tex);
    gl.uniform1i(u.uInk, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, photo || white);
    gl.uniform1i(u.uPhoto, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uVig, o.target ? 0 : 1);
    gl.uniform1f(u.uFoam, o.foam ? 1 : 0);
    gl.uniform3f(u.uFoamCol, ...foamRGB);
    gl.uniform1f(u.uPortrait, photo && !o.foam ? 1 : 0);
    gl.uniform1f(u.uAsp, W / H);
    gl.uniform1f(u.uPAsp, pAsp);
    gl.uniform1f(u.uDark, env.dark() ? 1 : 0);
    gl.uniform1f(u.uTime, simTime);
    gl.uniform1f(u.uPx, dpr);
    gl.uniform1f(u.uFlow, o.flow ?? 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const settle = (n: number) => {
    for (let i = 0; i < n; i++) step(false);
    draw();
  };

  let raf = 0, last = 0, acc = 0, visible = false, dead = false;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    let n = 0;
    while (acc >= 1 / 60 && n < 3) {
      step(true);
      acc -= 1 / 60;
      n++;
    }
    if (n) draw();
  };
  const start = () => {
    if (raf || dead || !env.motion() || !visible || document.hidden) return;
    last = performance.now();
    acc = 0;
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  seeds.forEach((s) => drop(s[0], s[1], s[2], s[3], s[4]));
  settle(env.motion() ? 20 : 160);
  env.onMotion((on) => {
    if (on) start();
    else {
      stop();
      draw();
    }
  });
  env.onTheme(draw);
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onVis);
  const io = new IntersectionObserver((e) => {
    visible = e[0].isIntersecting;
    if (visible) start();
    else stop();
  });
  io.observe(host);

  let lastW = W, lastH = H, rt = 0;
  const onResize = () => {
    clearTimeout(rt);
    rt = window.setTimeout(() => {
      const r = host.getBoundingClientRect();
      if (Math.round(r.width) === lastW && Math.abs(r.height - lastH) < 140) return; // phone address bar
      build();
      lastW = W;
      lastH = H;
      drop(0.5, 0.5, 0.9, 0, 0);
      settle(env.motion() ? 10 : 120);
    }, 150);
  };
  addEventListener("resize", onResize);

  const pos = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, r };
  };
  let hintGone = false;
  const hideHint = () => {
    if (hintGone || !hint) return;
    hintGone = true;
    setTimeout(() => hint.classList.add("gone"), 2500);
  };
  const onMove = (e: PointerEvent) => {
    if ((e.pointerType === "touch" && !(o.touch && mouse.down)) || !visible) return;
    const p = pos(e);
    mouse.inside = p.x > 0 && p.y > 0 && p.x < p.r.width && p.y < p.r.height;
    if (mouse.px < 0 || !mouse.inside) {
      mouse.px = p.x;
      mouse.py = p.y;
    }
    mouse.x = p.x;
    mouse.y = p.y;
    if (mouse.inside) {
      lastTouch = simTime;
      hideHint();
    }
  };
  const onDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("a,button")) return;
    const p = pos(e);
    lastTouch = simTime;
    hideHint();
    if (e.pointerType !== "touch" || o.touch) mouse.down = true;
    if (o.touch && e.pointerType === "touch") {
      mouse.px = mouse.x = p.x;
      mouse.py = mouse.y = p.y;
      mouse.inside = true;
    }
    if (!o.foam) drop(p.x / W, 1 - p.y / H, 1.2, 0, 0);
    if (!env.motion()) settle(50);
  };
  const onUp = () => (mouse.down = false);
  addEventListener("pointermove", onMove, { passive: true });
  host.addEventListener("pointerdown", onDown);
  addEventListener("pointerup", onUp);
  addEventListener("pointercancel", onUp);

  const along = (pts: [number, number][], k: number): [number, number] => {
    if (pts.length < 2) return pts[0];
    const f = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), t = f - i;
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
  };
  let wipeT = 0;
  const wipe = (pts: [number, number][], ms = 1400) => {
    const set = (k: number) => {
      const p = along(pts, k);
      mouse.x = p[0] * W;
      mouse.y = p[1] * H;
    };
    set(0);
    mouse.px = mouse.x;
    mouse.py = mouse.y;
    mouse.inside = true;
    mouse.down = true;
    const end = () => {
      mouse.down = false;
      mouse.inside = false;
    };
    if (!env.motion()) {
      for (let i = 1; i <= 90; i++) {
        set(i / 90);
        step(false);
      }
      end();
      draw();
      return;
    }
    const t0 = performance.now();
    const go = () => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      set(k * k * (3 - 2 * k));
      if (k < 1) wipeT = window.setTimeout(go, 16);
      else end();
    };
    go();
  };

  return {
    wipe,
    dropAt: (x, y, amt) => {
      drop(x / W, 1 - y / H, amt, rand(-0.002, 0.002), rand(-0.002, 0.002));
      if (!env.motion()) settle(40);
    },
    destroy: () => {
      dead = true;
      clearTimeout(wipeT);
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      removeEventListener("resize", onResize);
      removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onDown);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
