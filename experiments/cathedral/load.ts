// Reads what tools/cathedral/build.py wrote: quantized geometry, baked light and scanned surfaces.
import * as THREE from 'three';

export interface Look { src: string | null; size?: number; rough?: number; metal?: number; mean?: [number, number, number] | null; tint: [number, number, number] }
interface Group { mat: string; start: number; count: number; uv: number }
interface Part { key: 'lm' | 'vc'; lo: number[]; hi: number[]; n: number; pos: number; nor: number; uv: number; ext: number; idx: number; ni: number; groups: Group[] }
export interface Head { sun: [number, number, number]; sunE: [number, number, number]; emax: number; parts: Part[]; looks: Record<string, Look> }
export interface Piece { kind: 'lm' | 'vc'; mat: string; geometry: THREE.BufferGeometry }

type Ints = Uint8Array | Uint16Array | Uint32Array;

// Undo the packing: byte planes back into numbers, then running sums per component.
function unpack<T extends Ints>(raw: Uint8Array, at: number, n: number, w: number, Type: { new (n: number): T; BYTES_PER_ELEMENT: number }): T {
  const N = n * w, b = Type.BYTES_PER_ELEMENT, out = new Type(N);
  for (let c = 0; c < w; c++) {
    let sum = 0;
    for (let v = 0; v < n; v++) {
      const i = at + c * n + v;
      let d = raw[i];
      for (let k = 1; k < b; k++) d += raw[i + k * N] * 2 ** (8 * k);
      out[v * w + c] = sum = (sum + d) % 2 ** (8 * b);
    }
  }
  return out;
}

export async function loadSquare(url: string): Promise<{ head: Head; pieces: Piece[]; bytes: number }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  let buf = await res.arrayBuffer();
  const bytes = buf.byteLength;
  // Some servers unzip .gz on the way; only unzip what is still packed.
  if (new Uint8Array(buf, 0, 1)[0] === 31) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const size = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size))) as Head;
  const raw = new Uint8Array(buf, 4 + size), pieces: Piece[] = [];
  for (const p of head.parts) {
    const q = unpack(raw, p.pos, p.n, 3, Uint16Array), pos = new Float32Array(p.n * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = p.lo[i % 3] + (q[i] / 65535) * (p.hi[i % 3] - p.lo[i % 3]);
    const nor = new Int8Array(unpack(raw, p.nor, p.n, 3, Uint8Array).buffer), quv = new Int16Array(unpack(raw, p.uv, p.n, 2, Uint16Array).buffer);
    const idx = unpack(raw, p.idx, p.ni / 3, 3, Uint32Array), uv = new Float32Array(p.n * 2);
    for (const g of p.groups) for (let i = g.start; i < g.start + g.count; i++) { const v = idx[i] * 2; uv[v] = quv[v] * g.uv; uv[v + 1] = quv[v + 1] * g.uv; }
    const shared = {
      position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 3, true), uv: new THREE.BufferAttribute(uv, 2),
      ...(p.key === 'lm' ? { lmuv: new THREE.BufferAttribute(unpack(raw, p.ext, p.n, 2, Uint16Array), 2, true) } : { baked: new THREE.BufferAttribute(unpack(raw, p.ext, p.n, 4, Uint8Array), 4, true) }),
    };
    const index = new THREE.BufferAttribute(idx, 1);
    for (const g of p.groups) {
      const geometry = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(shared)) geometry.setAttribute(k, a);
      geometry.setIndex(index); geometry.setDrawRange(g.start, g.count);
      const box = new THREE.Box3(), v = new THREE.Vector3();
      for (let i = g.start; i < g.start + g.count; i++) box.expandByPoint(v.fromArray(pos, idx[i] * 3));
      geometry.boundingBox = box; geometry.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      pieces.push({ kind: p.key, mat: g.mat, geometry });
    }
  }
  return { head, pieces, bytes };
}

export class Textures {
  private cache = new Map<string, Promise<THREE.Texture>>();
  constructor(private base: string, private small: boolean, private aniso: number) {}
  get(name: string, o: { srgb?: boolean; repeat?: boolean; grey?: boolean; whole?: boolean; mips?: boolean } = {}) {
    const file = `${this.base}/${name}${this.small && !o.whole ? '-s' : ''}.webp`;
    let t = this.cache.get(file);
    if (!t) {
      t = new THREE.TextureLoader().loadAsync(file).then(x => {
        x.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        if (o.repeat) x.wrapS = x.wrapT = THREE.RepeatWrapping;
        if (o.grey) x.format = THREE.RedFormat;
        if (o.mips === false) { x.generateMipmaps = false; x.minFilter = THREE.LinearFilter; }
        x.anisotropy = this.aniso; x.needsUpdate = true;
        return x;
      });
      this.cache.set(file, t);
    }
    return t;
  }
}

// Four soft, seamless noises in one picture, for stains and patches.
export function noiseTexture(size = 256) {
  const data = new Uint8Array(size * size * 4);
  let seed = 687;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let c = 0; c < 4; c++) {
    const sum = new Float32Array(size * size);
    for (let o = 0; o < 5; o++) {
      const n = 4 << o, g = Float32Array.from({ length: n * n }, rnd), amp = 0.55 ** o;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const u = (x / size) * n, v = (y / size) * n, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), at = (p: number, q: number) => g[(q % n) * n + (p % n)];
        sum[y * size + x] += amp * ((at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t);
      }
    }
    let lo = 1e9, hi = -1e9;
    for (const v of sum) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < sum.length; i++) data[i * 4 + c] = ((sum[i] - lo) / (hi - lo)) * 255;
  }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'], DAYS = ['DOM', 'LUN', 'MAR', 'MER', 'GIO', 'VEN', 'SAB'];
/** The three white dials: hours, day of the month, day of the week. */
export function dialTexture() {
  const S = 512, c = document.createElement('canvas'); c.width = S * 3; c.height = S;
  const g = c.getContext('2d')!; g.fillStyle = '#efece2'; g.fillRect(0, 0, c.width, S); g.fillStyle = g.strokeStyle = '#1d1a18'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const ring = (k: number, words: string[], font: string, r: number) => words.forEach((w, i) => { const a = (i / words.length) * Math.PI * 2; g.save(); g.translate(S * (k + 0.5) + Math.sin(a) * r, S / 2 - Math.cos(a) * r); g.rotate(a); g.font = font; g.fillText(w, 0, 0); g.restore(); });
  const circle = (k: number, r: number, w: number) => { g.lineWidth = w; g.beginPath(); g.arc(S * (k + 0.5), S / 2, r, 0, 7); g.stroke(); };
  ring(0, ROMAN, '700 62px Georgia, serif', 184); circle(0, 236, 3); circle(0, 222, 2); circle(0, 146, 2);
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; g.lineWidth = i % 5 ? 2 : 7; g.beginPath(); g.moveTo(S / 2 + Math.sin(a) * 222, S / 2 - Math.cos(a) * 222); g.lineTo(S / 2 + Math.sin(a) * 236, S / 2 - Math.cos(a) * 236); g.stroke(); }
  ring(1, Array.from({ length: 31 }, (_, i) => (i % 2 ? '·' : String(i + 1))), '700 44px Georgia, serif', 206);
  ring(2, DAYS, '700 58px Georgia, serif', 198);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
