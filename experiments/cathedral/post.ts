// The lens: ambient occlusion, sun shafts, glow, exposure, film colour and sharpness.
import * as THREE from 'three';
import { shared } from './surfaces';

const VERT = 'varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const target = (o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });

export class Lens {
  scene: THREE.WebGLRenderTarget; private air = target(); private soft = target(); private mips: THREE.WebGLRenderTarget[] = []; private ups: THREE.WebGLRenderTarget[] = []; private eye = [target(), target()];
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private u: Record<string, THREE.IUniform>;
  look = { get: () => this.u };
  private pass: Record<string, THREE.ShaderMaterial> = {}; private fresh = true;
  on = { ao: true, shafts: true, glow: true, film: true };
  constructor(private gl: THREE.WebGLRenderer, private cam: THREE.PerspectiveCamera, private phone: boolean) {
    this.scene = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: phone ? 2 : 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
    this.u = {
      tIn: { value: null }, tDepth: { value: this.scene.depthTexture }, tAir: { value: null }, tGlow: { value: null }, tEye: { value: null }, tOld: { value: null }, px: { value: new THREE.Vector2() }, full: { value: new THREE.Vector2() }, dir: { value: new THREE.Vector2() },
      P: { value: cam.projectionMatrix }, iP: { value: cam.projectionMatrixInverse }, V2W: { value: cam.matrixWorld }, near: { value: cam.near }, far: { value: cam.far }, tick: { value: 0 }, first: { value: 1 }, doAO: { value: 1 }, doShafts: { value: 1 }, doGlow: { value: 1 }, doFilm: { value: 1 }, rate: { value: 0.03 }, bias: { value: 1 }, grade: { value: new THREE.Vector4(2.8, 2.4, 1, 0.2) }, tone: { value: new THREE.Vector3(0.3, 1.02, 1.32) }, white: { value: new THREE.Vector3(1.01, 1, 1.09) }, ...shared,
    };
    const lib = `varying vec2 at; uniform sampler2D tIn, tDepth, tAir, tGlow, tEye, tOld, uSunMap; uniform vec2 px, full, dir; uniform mat4 P, iP, V2W, uSunVP; uniform float near, far, tick, first, doAO, doShafts, doGlow, doFilm, rate, bias; uniform vec3 uSunDir, uSunE, tone, white; uniform vec4 grade;
      vec3 view(vec2 q) { vec4 p = iP * vec4(vec3(q, texture2D(tDepth, q).r) * 2. - 1., 1.); return p.xyz / p.w; }
      float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }\n`;
    const make = (name: string, body: string) => { this.pass[name] = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: lib + body, depthTest: false, depthWrite: false, toneMapped: false }); };
    // Ground-truth style ambient occlusion: how open the horizon is along a few slices. The baked light has the big shapes, this adds the small ones.
    make('air', `
      void main() {
        vec3 p = view(at); float ao = 1., beam = 0.;
        if (-p.z < 90.) {
          vec3 a = view(at + vec2(px.x, 0.)) - p, b = p - view(at - vec2(px.x, 0.)), c = view(at + vec2(0., px.y)) - p, d = p - view(at - vec2(0., px.y));
          vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d)), v = normalize(-p);
          float turn = grain(gl_FragCoord.xy), jump = fract(turn * 7.13), reach = .55, sum = 0., R = min(.12, reach * P[1][1] * .5 / -p.z);
          for (int s = 0; s < 2; s++) {
            float ang = (float(s) + turn) * 1.5708; vec2 w = vec2(cos(ang), sin(ang)); vec3 dir3 = vec3(w, 0.), o = dir3 - dot(dir3, v) * v, ax = normalize(cross(dir3, v)), pn = n - ax * dot(n, ax);
            float len = length(pn), g = sign(dot(o, pn)) * acos(clamp(dot(pn, v) / max(len, 1e-4), -1., 1.)); vec2 h = vec2(-1.);
            for (int k = 0; k < 2; k++) for (int i = 0; i < 5; i++) {
              float t = pow((float(i) + jump + .1) / 5., 1.6) * R; vec2 q = at + (k == 0 ? -1. : 1.) * w * t * vec2(px.x / px.y, 1.); vec3 e = view(q) - p; float l = length(e), hc = dot(e, v) / l;
              hc = mix(-1., hc, clamp(1.6 - l / reach, 0., 1.)); if (k == 0) h.x = max(h.x, hc); else h.y = max(h.y, hc);
            }
            float h0 = g + max(-acos(h.x) - g, -1.5708), h1 = g + min(acos(h.y) - g, 1.5708);
            sum += len * .25 * ((-cos(2. * h0 - g) + cos(g) + 2. * h0 * sin(g)) + (-cos(2. * h1 - g) + cos(g) + 2. * h1 * sin(g)));
          }
          ao = clamp(sum * .5, 0., 1.);
        }
        ${phone ? '' : `if (doShafts > 0.) { // march towards the scene and count the lit air
          vec3 w = (V2W * vec4(p, 1.)).xyz, e = V2W[3].xyz, d = w - e; float L = min(length(d), 55.); d = normalize(d); float j = grain(gl_FragCoord.xy + 31.);
          for (int i = 0; i < 14; i++) { vec4 q = uSunVP * vec4(e + d * L * (float(i) + j) / 14., 1.); vec3 s = q.xyz * .5 + .5; beam += step(s.z, texture2D(uSunMap, s.xy).r + step(1., max(abs(q.x), abs(q.y)))); }
          float c = dot(d, uSunDir); beam *= L / 14. * (.55 + 1.9 * pow(max(c, 0.), 6.));
        }`}
        gl_FragColor = vec4(ao, beam * .00016, clamp(-p.z / 100., 0., 1.), 1.);
      }`);
    make('blur', `void main() { vec4 c = texture2D(tIn, at); vec3 s = vec3(c.rg, 1.); for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec4 q = texture2D(tIn, at + dir * float(i)); float w = exp(-float(i * i) * .12) * max(0., 1. - abs(q.b - c.b) / (.004 + c.b * .05)); s += vec3(q.rg, 1.) * w; } gl_FragColor = vec4(s.xy / s.z, c.b, 1.); }`);
    make('down', `
      vec3 t(vec2 o) { return min(texture2D(tIn, at + o * px).rgb, vec3(24.)); }
      void main() { vec3 c = t(vec2(0.)) * .125 + (t(vec2(-2., 2.)) + t(vec2(2., 2.)) + t(vec2(-2.)) + t(vec2(2., -2.))) * .03125 + (t(vec2(0., 2.)) + t(vec2(-2., 0.)) + t(vec2(2., 0.)) + t(vec2(0., -2.))) * .0625 + (t(vec2(-1., 1.)) + t(vec2(1.)) + t(vec2(-1.)) + t(vec2(1., -1.))) * .125; gl_FragColor = vec4(c, 1.); }`);
    make('up', `
      vec3 t(vec2 o) { return texture2D(tGlow, at + o * px).rgb; }
      void main() { vec3 c = t(vec2(0.)) * 4. + (t(vec2(0., 1.)) + t(vec2(-1., 0.)) + t(vec2(1., 0.)) + t(vec2(0., -1.))) * 2. + t(vec2(-1., 1.)) + t(vec2(1.)) + t(vec2(-1.)) + t(vec2(1., -1.)); gl_FragColor = vec4(mix(texture2D(tIn, at).rgb, c / 16., .62), 1.); }`);
    make('eye', `void main() { float s = 0.; for (int i = 0; i < 25; i++) { vec2 q = vec2(float(i % 5), float(i / 5)) / 5. + .1; s += log(max(1e-3, dot(texture2D(tIn, q).rgb, vec3(.2126, .7152, .0722)))) * (1.3 - length(q - .5)) ; } float l = exp(s / 25. / .93), o = texture2D(tOld, vec2(.5)).r; gl_FragColor = vec4(first > .5 ? l : mix(o, l, rate)); }`);
    make('film', `
      // AgX (Troy Sobotka), fitted by Benjamin Wrensch: bright colours roll off to white the way film does.
      vec3 agx(vec3 v) {
        v = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104) * v;
        v = clamp((log2(max(v, 1e-6)) + 12.47393) / 16.5, 0., 1.); vec3 a = v * v, b = a * a; v = 15.5 * b * a - 40.14 * b * v + 31.96 * b - 6.868 * a * v + .4298 * a + .1191 * v - .00232;
        float l = dot(v, vec3(.2126, .7152, .0722)); v = pow(max(v * vec3(1.03, 1.015, .99), 0.), vec3(grade.y)); l = pow(max(l, 0.), grade.y); v = l + (v - l) * grade.z;
        v = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116) * v; return pow(max(v, 0.), vec3(2.2));
      }
      vec3 enc(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
      float expo;
      vec3 shot(vec2 q) {
        vec3 c = min(texture2D(tIn, q).rgb, vec3(60.)); vec3 a = texture2D(tAir, q).rgb; vec3 p = view(q); float far_ = -p.z;
        float day = dot(c, vec3(.3333)); c *= mix(1., mix(a.r, 1., clamp(day * .22, 0., .7)), doAO * step(far_, 95.));
        if (far_ < 400.) { // clear Mediterranean air: a trace of blue with distance, warm towards the sun
          vec3 d = normalize((V2W * vec4(p, 0.)).xyz); float s = pow(max(0., dot(d, uSunDir)), 5.); c = mix(c, vec3(.52, .72, 1.) * 1.05 + uSunE * .22 * s, 1. - exp(-far_ * .00095)); c += uSunE * a.g * doShafts * grade.w; }
        else c *= mix(vec3(1.), tone, clamp((c.b - c.r) / max(c.b, .01) * 1.6, 0., 1.) * doFilm);   // a polarising filter: deep blue sky, white clouds
        return c;
      }
      void main() {
        vec2 m = at - .5; expo = clamp(.47 / texture2D(tEye, vec2(.5)).r, .5, 1.7) * bias * grade.x; vec3 c = shot(at);
        if (doFilm > 0.) { // lens: a hair of colour fringing at the rim, then sharpening
          float r2 = dot(m, m); vec2 f = m * r2 * .0022; c.r = shot(at + f).r; c.b = shot(at - f).b;
          vec3 n = texture2D(tIn, at + vec2(0., full.y)).rgb, s = texture2D(tIn, at - vec2(0., full.y)).rgb, e = texture2D(tIn, at + vec2(full.x, 0.)).rgb, w = texture2D(tIn, at - vec2(full.x, 0.)).rgb, x = texture2D(tIn, at).rgb;
          vec3 lo = min(min(n, s), min(min(e, w), x)), hi = max(max(n, s), max(max(e, w), x)); vec3 k = sqrt(clamp(min(lo, 4. - min(hi, 4.)) / max(hi, 1e-3), 0., 1.)) * -.13; vec3 y = (x + (n + s + e + w) * k) / (1. + 4. * k); c *= clamp((y + .01) / (x + .01), .6, 1.6);
        }
        vec3 glow = texture2D(tGlow, at).rgb; c = mix(c, glow, .045 * doGlow); c *= expo * white; c *= mix(1., 1. - .55 * dot(m, m), doFilm);
        c = doFilm > 0. ? agx(c) : min(c, 1.); c = enc(clamp(c, 0., 1.));
        if (doFilm > 0.) { float l = dot(c, vec3(.3, .6, .1)); c += (1. - l) * (1. - l) * vec3(-.004, .001, .012) + l * l * vec3(.012, .004, -.012); c += (grain(gl_FragCoord.xy + mod(tick, 61.) * 5.588) - .5) * .016 * (1.2 - l); }
        gl_FragColor = vec4(c, 1.);
      }`);
  }
  resize(w: number, h: number) {
    this.scene.setSize(w, h); const k = this.phone ? 3 : 2; for (const t of [this.air, this.soft]) t.setSize(Math.ceil(w / k), Math.ceil(h / k));
    for (const t of [...this.mips, ...this.ups]) t.dispose(); this.mips = []; this.ups = [];
    for (let i = 1, a = w >> 1, b = h >> 1; i <= 6 && Math.min(a, b) > 4; i++, a >>= 1, b >>= 1) { const m = target(), u = target(); m.setSize(a, b); u.setSize(a, b); this.mips.push(m); this.ups.push(u); }
    this.u.full.value.set(1 / w, 1 / h);
  }
  private run(name: string, to: THREE.WebGLRenderTarget | null, src?: THREE.Texture | null) {
    if (src) { this.u.tIn.value = src; const i = src.image as { width: number; height: number }; this.u.px.value.set(1 / i.width, 1 / i.height); }
    this.quad.material = this.pass[name]; this.gl.setRenderTarget(to); this.gl.render(this.quad, this.flat);
  }
  cut() { this.fresh = true; }
  render(world: THREE.Scene, dt: number) {
    const { gl, u } = this; gl.setRenderTarget(this.scene); gl.render(world, this.cam);
    u.doAO.value = +this.on.ao; u.doShafts.value = +(this.on.shafts && !this.phone); u.doGlow.value = +this.on.glow; u.doFilm.value = +this.on.film; u.tick.value++; u.rate.value = 1 - Math.exp(-dt * 1.6); u.first.value = +this.fresh;
    u.px.value.set(1 / this.air.width, 1 / this.air.height); this.run('air', this.air);
    u.dir.value.set(1 / this.air.width, 0); this.run('blur', this.soft, this.air.texture); u.dir.value.set(0, 1 / this.air.height); this.run('blur', this.air, this.soft.texture);
    let src = this.scene.texture; for (const m of this.mips) { this.run('down', m, src); src = m.texture; }
    let glow = src; for (let i = this.mips.length - 2; i >= 0; i--) { u.tGlow.value = glow; this.run('up', this.ups[i], this.mips[i].texture); glow = this.ups[i].texture; }
    u.tOld.value = this.eye[0].texture; this.run('eye', this.eye[1], this.mips[Math.min(3, this.mips.length - 1)].texture); this.eye.reverse(); this.fresh = false;
    u.tGlow.value = glow; u.tEye.value = this.eye[0].texture; u.tAir.value = this.air.texture; this.run('film', null, this.scene.texture);
  }
}
