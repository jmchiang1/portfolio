// The footer keyboard (site.js loads this module when the footer comes near).
// A 75% keyboard across the bottom of the page, cut off
// by the page's bottom edge partway down the number row. The function row is
// where the links live: Esc, LinkedIn, GitHub, Instagram and TikTok as F1 to
// F4, email and resume as wide F5 and F6, and a knob in the top-right corner
// that turns and clicks but does nothing else. Each group of keys sits in its
// own cutout in the case, like a real board. It slides up as the page reaches
// the bottom.
import * as THREE from './assets/vendor/three/three.module.js';
import { RoomEnvironment } from './assets/vendor/three/RoomEnvironment.js';
import { ICONS } from './footer-keyboard-icons.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const LED = '#1180f9';
const scrollDriven = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));

// Where each link key goes, for the hover tooltip
const INFO = {
    linkedin: { f: 'F1', name: 'LinkedIn', handle: '/in/jmchiang5' },
    github: { f: 'F2', name: 'GitHub', handle: '@jmchiang1' },
    instagram: { f: 'F3', name: 'Instagram', handle: '@designwithjonamon' },
    tiktok: { f: 'F4', name: 'TikTok', handle: '@designwithjon' },
    email: { f: 'F5', name: 'Copy email address', handle: '' },
    resume: { f: 'F6', name: 'Resume', handle: 'PDF' },
};
// Keycap colours: [cap, legend]
const CAPS = {
    linkedin: [LED, '#ffffff'], github: ['#16161d', '#f3f3f3'], instagram: ['gradient', '#ffffff'],
    tiktok: ['#f4f4f6', '#1d1a14'], email: ['#e7dcc2', '#1d1a14'], resume: ['#f4e21f', '#1a1a10'],
};
const ALPHA = ['#222327', '#c4c4ca'];

const GAP = 0.05, TRAVEL = 0.16;
const TOP = 0.06, FLOOR = -0.3;   // case wall top and plate height

// ---- Layouts -------------------------------------------------------------------------------
// Rows in units (one key = 1). A row holds groups of keys, gaps and the knob. Each
// group sits in its own cutout in the case; the last row's cutout runs off the page.
const K = (id, w, o) => ({ id, w, ...o });
const NUM = [['~', '`'], ['!', '1'], ['@', '2'], ['#', '3'], ['$', '4'], ['%', '5'], ['^', '6'], ['&', '7'], ['*', '8'], ['(', '9'], [')', '0'], ['_', '-'], ['+', '=']];
const numKey = (l, i, w = 1) => K('n' + i, w, { lines: l, col: ALPHA });
const social = (id, w = 1) => K(id, w, { col: CAPS[id] });
const esc = () => K('esc', 1, { lines: ['esc'], col: ALPHA });
const FOUR = () => [social('linkedin'), social('github'), social('instagram'), social('tiktok')];
const ROWS_WIDE = [
    {
        z: 0, items: [
            { group: [esc()] }, { gap: 1 },
            { group: FOUR() }, { gap: 0.5 },
            { group: [social('email', 2), social('resume', 2)] }, { gap: 3.1 },
            { knob: true, w: 1.4 },
        ],
    },
    { z: 1.5, open: true, items: [{ group: [...NUM.map((l, i) => numKey(l, i)), K('bksp', 2, { lines: ['backspace'], col: ALPHA })] }] },
];
const ROWS_COMPACT = [   // phones: Esc, F1 to F4 and the knob; email and resume under them, as wide as Esc to F4
    { z: 0, items: [{ group: [esc()] }, { gap: 0.25 }, { group: FOUR() }, { gap: 0.25 }, { knob: true, w: 1.4 }] },
    { z: 1.3, items: [{ group: [social('email', 2.625), social('resume', 2.625)] }] },
];
const SHOW = 0.85;   // how much of an open last row (the number row) shows above the page edge
const CASE = 0.35;   // or, when the last row has its own cutout, how much case shows below it

function layout(rows) {
    const pad = 0.12, m = 0.4, top = 0.6;
    const width = it => it.gap || it.w || it.group.reduce((a, k) => a + k.w, 0);
    const bw = Math.max(...rows.map(r => r.items.reduce((s, it) => s + width(it), 0)));
    const W = bw + (pad + m) * 2, x0 = -bw / 2, z0 = top + pad;
    const last = rows[rows.length - 1], open = !!last.open;
    const cut = z0 + last.z + (open ? SHOW : 1 + pad + CASE), D = cut + 2;
    const keys = [], wells = [];
    let knob = null;
    rows.forEach(r => {
        let x = x0;
        const zt = z0 + r.z;
        r.items.forEach(it => {
            if (it.gap) { x += it.gap; return; }
            if (it.knob) { knob = { x: x + it.w / 2, z: zt + 0.5, r: 0.62 }; x += it.w; return; }
            const gx = x;
            it.group.forEach(k => { keys.push({ ...k, w: k.w - GAP, x: x + k.w / 2, z: zt + 0.5 }); x += k.w; });
            const zb = r.open ? D - m : zt + 1 + pad;
            wells.push({ x: (gx + x) / 2, z: (zt - pad + zb) / 2, w: x - gx + pad * 2, d: zb - zt + pad });
        });
    });
    return { W, D, cut, open, keys, knob, wells, bw: bw + pad * 2 };
}

// ---- Sound -------------------------------------------------------------------------------------
// A soft, muffled click when hovering presses a key (and a fainter one as it
// comes back up), and the knob ticks as it turns through its detents. Browsers
// only allow sound after a click or key press on the page, so the first hovers
// are silent.
let ac = null;
function unlock() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; }
}
addEventListener('pointerdown', unlock, { capture: true });
addEventListener('keydown', unlock, { capture: true });
let noise = null;
const lastClick = { up: 0, down: 0 };
function click(up) {
    if (!ac || ac.state !== 'running') return;
    const t = ac.currentTime, k = up ? 'up' : 'down';
    if (t - lastClick[k] < 0.04) return;   // sweeping across the row doesn't rattle
    lastClick[k] = t;
    const len = 0.035;
    if (!noise) {
        noise = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    }
    const src = ac.createBufferSource(); src.buffer = noise;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = up ? 2300 : 1600; bp.Q.value = 0.9;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2800;
    const g = ac.createGain(); g.gain.setValueAtTime(up ? 0.05 : 0.1, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    src.connect(bp).connect(lp).connect(g).connect(ac.destination); src.start(t);
    if (up) return;
    const o = ac.createOscillator(), og = ac.createGain();   // the soft thock under it
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(80, t + 0.05);
    og.gain.setValueAtTime(0.07, t); og.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
    o.connect(og).connect(ac.destination); o.start(t); o.stop(t + 0.07);
}
function tick() {
    if (!ac || ac.state !== 'running') return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.value = 2200;
    g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.02);
}

// ---- Shapes --------------------------------------------------------------------------------------
function rr(w, d, r, cx = 0, cz = 0, Path = THREE.Shape) {
    const s = new Path(), x = cx - w / 2, z = cz - d / 2;
    s.moveTo(x + r, z); s.lineTo(x + w - r, z); s.quadraticCurveTo(x + w, z, x + w, z + r);
    s.lineTo(x + w, z + d - r); s.quadraticCurveTo(x + w, z + d, x + w - r, z + d);
    s.lineTo(x + r, z + d); s.quadraticCurveTo(x, z + d, x, z + d - r);
    s.lineTo(x, z + r); s.quadraticCurveTo(x, z, x + r, z);
    return s;
}
function circle(r, cx, cz) { const p = new THREE.Path(); p.absarc(cx, cz, r, 0, Math.PI * 2, false); return p; }
// Extruded from y0 up to y1; a shape drawn in x/z comes out in x/z
function slab(shape, y0, y1, bevel) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0 - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24 });
    g.rotateX(Math.PI / 2); g.translate(0, y1 - bevel, 0);
    return g;
}

// Keycaps: a Cherry/OEM-style profile with slightly convex walls on a rounded-square base;
// the front face slopes more than the back, so the top sits toward the back; the
// top is a cylindrical dish across the key (front and back edges dip in the middle,
// the side edges stay straight) with a slight tilt toward the viewer and a small
// rounded edge. Built as stacked rings of rounded-rect cross-sections, closed by
// more rings shrinking into the dish. +z is the front, toward the camera.
const CAP = { H: 0.76, side: 0.1, back: 0.07, front: 0.13, fillet: 0.045, dish: 0.04, tilt: 0.02, r0: 0.09, r1: 0.12 };
const capCache = new Map();
function ringPoints(hx, hz, r, cz, C = 6, E = 8) {
    r = Math.max(0.0005, Math.min(r, hx - 0.0005, hz - 0.0005));
    const pts = [], sx = [1, -1, -1, 1], sz = [1, 1, -1, -1];
    for (let k = 0; k < 4; k++) {
        const cx = sx[k] * (hx - r), cc = cz + sz[k] * (hz - r);
        for (let j = 0; j <= C; j++) { const a = (k + j / C) * Math.PI / 2; pts.push([cx + r * Math.cos(a), cc + r * Math.sin(a)]); }
        const [ex, ez] = pts[pts.length - 1], n = (k + 1) % 4, a1 = n * Math.PI / 2;
        const nx = sx[n] * (hx - r) + r * Math.cos(a1), nz = cz + sz[n] * (hz - r) + r * Math.sin(a1);
        for (let e = 1; e <= E; e++) { const t = e / (E + 1); pts.push([ex + (nx - ex) * t, ez + (nz - ez) * t]); }
    }
    return pts;
}
function capGeometry(w) {
    if (capCache.has(w)) return capCache.get(w);
    const d = 1 - GAP, P = CAP, sideH = P.H - P.fillet;
    // the top's footprint before the rounded edge, and after it
    const ring = (t, f) => {
        const hx = w / 2 - P.side * t - f, zb = -d / 2 + P.back * t + f, zf = d / 2 - P.front * t - f;
        return { hx, hz: (zf - zb) / 2, cz: (zf + zb) / 2 };
    };
    const T = ring(1, P.fillet);
    const dishAt = (x, z) => P.dish * (1 - Math.min(1, (x / T.hx) ** 2)) + P.tilt * ((z - T.cz) / T.hz);   // how far below the top's high edge
    const rings = [];   // [hx, hz, r, cz, y, isTop]
    // the walls bulge outward: steepest at the foot, rounding over toward the top
    const flare = t => 0.42 * t + 0.58 * t * t;
    for (let i = 0; i <= 10; i++) { const t = i / 10, R = ring(flare(t), 0); rings.push([R.hx, R.hz, P.r0 + (P.r1 - P.r0) * t, R.cz, sideH * t, false]); }
    for (let i = 1; i <= 3; i++) {   // the small rounded top edge
        const a = i / 3 * Math.PI / 2, R = ring(1, P.fillet * (1 - Math.cos(a)));
        rings.push([R.hx, R.hz, P.r1, R.cz, sideH + P.fillet * Math.sin(a), false]);
    }
    const sideRings = rings.length;
    for (const k of [0.86, 0.7, 0.54, 0.38, 0.22, 0.08, 0]) rings.push([T.hx * k, T.hz * k, P.r1 * k, T.cz, P.H, true]);
    const pos = [], uv = [], idx = [];
    let N = 0;
    rings.forEach(([hx, hz, r, cz, y, top]) => {
        const pts = ringPoints(Math.max(hx, 1e-4), Math.max(hz, 1e-4), r, cz);
        N = pts.length;
        const wgt = Math.min(1, y / P.H) ** 4;
        pts.forEach(([x, z]) => {
            // side rings borrow the dish from the matching point on the top's edge
            const nx = top ? x : x * T.hx / hx, nz = top ? z : T.cz + (z - cz) * T.hz / hz;
            pos.push(x, y - dishAt(nx, nz) * wgt, z);
            uv.push(x / w + 0.5, 0.5 - z / d);
        });
    });
    const g = new THREE.BufferGeometry();
    for (let ri = 0; ri < rings.length - 1; ri++) {
        if (ri === sideRings - 1) g.addGroup(0, idx.length, 1);
        const lo = ri * N, hi = (ri + 1) * N;
        for (let j = 0; j < N; j++) {
            const a = lo + j, b = lo + (j + 1) % N, c = hi + j, e = hi + (j + 1) % N;
            idx.push(a, c, b, b, c, e);
        }
    }
    const sideCount = g.groups[0].count;
    g.addGroup(sideCount, idx.length - sideCount, 0);
    g.setIndex(idx);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const cap = { geo: g, dishAt, topW: T.hx * 2, topD: T.hz * 2, topZ: T.cz, H: P.H };
    capCache.set(w, cap);
    return cap;
}
// Legends, white on black as an alpha map: a logo with a faint F-number on the link
// keys, small top-left text on the rest, the way real keycaps are printed
function legendTexture(o, w, d) {
    const S = 192, c = document.createElement('canvas');
    c.width = Math.round(S * w / d); c.height = S;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    x.textBaseline = 'alphabetic';
    if (ICONS[o.id]) {
        const [vw, vh, path] = ICONS[o.id], size = S * 0.42, k = size / Math.max(vw, vh);
        x.fillStyle = '#6a6a6a'; x.font = `400 ${S * 0.15}px "Geist Pixel", monospace`;
        x.fillText(INFO[o.id].f, S * 0.1, S * 0.22);
        x.save(); x.fillStyle = '#fff';
        x.translate(c.width / 2 - vw * k / 2, S * 0.56 - vh * k / 2); x.scale(k, k);
        x.fill(new Path2D(path)); x.restore();
    } else if (o.lines) {
        x.fillStyle = '#fff';
        x.font = `400 ${S * (o.lines.length > 1 ? 0.2 : 0.17)}px "Geist Pixel", monospace`;
        o.lines.forEach((l, i) => x.fillText(l, S * 0.12, S * (0.3 + i * 0.26)));
    }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
    return t;
}

// The Instagram gradient, yellow at the front-left corner to purple at the back-right.
// Keycap UVs are the cap's own x/z in units, centred on 0, so the texture is scaled to fit.
function gradientTexture(w, d) {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(S * 0.1, S * 1.05, 0, S * 0.1, S * 1.05, S * 1.4);
    [['#feda75', 0], ['#fa7e1e', 0.24], ['#d62976', 0.5], ['#962fbf', 0.74], ['#4f5bd5', 1]].forEach(([col, t]) => g.addColorStop(t, col));
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

// The knob's metal: fine vertical knurling for the sides (a bump map), and the
// concentric rings of a spun-aluminium top
function knurlTexture() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 4;
    const x = c.getContext('2d');
    for (let i = 0; i < c.width; i++) { const v = Math.round((Math.sin(i / c.width * Math.PI * 2 * 110) * 0.5 + 0.5) * 255); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, 0, 1, 4); }
    return new THREE.CanvasTexture(c);
}
function spunTexture() {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d');
    x.fillStyle = '#c9cace'; x.fillRect(0, 0, S, S);
    for (let r = 1; r < S / 2; r += 1.25) {
        const v = 170 + Math.floor(Math.random() * 80);
        x.strokeStyle = `rgba(${v},${v},${v + 4},0.4)`; x.lineWidth = 1;
        x.beginPath(); x.arc(S / 2, S / 2, r, 0, Math.PI * 2); x.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
}

// ---- One key -------------------------------------------------------------------------------------
class Key {
    constructor(dev, o, floorY) {
        this.o = o; this.dev = dev; this.link = !!INFO[o.id];
        this.group = new THREE.Group();
        const [cap, ink] = o.col;
        const grad = cap === 'gradient' ? gradientTexture(o.w, 1 - GAP) : null;
        const top = new THREE.Color(grad ? '#ffffff' : cap);
        this.top = new THREE.MeshPhysicalMaterial({ color: top, map: grad, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.5 });
        this.side = new THREE.MeshPhysicalMaterial({ color: grad ? new THREE.Color('#d2d2d2') : top.clone().offsetHSL(0, 0, -0.07), map: grad, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.6 });
        const shape = capGeometry(o.w);
        this.body = new THREE.Mesh(shape.geo, [this.top, this.side]);
        this.body.castShadow = true; this.body.receiveShadow = true; this.body.userData.key = this;
        this.group.add(this.body);
        this.topY = shape.H;
        if (ICONS[o.id] || o.lines) {
            const tw = shape.topW - 0.04, td = shape.topD - 0.04;
            const mat = new THREE.MeshStandardMaterial({ color: ink, alphaMap: legendTexture(o, tw, td), transparent: true, roughness: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
            // the legend follows the dish
            const pg = new THREE.PlaneGeometry(tw, td, 12, 12); pg.rotateX(-Math.PI / 2); pg.translate(0, 0, shape.topZ);
            const pp = pg.attributes.position;
            for (let i = 0; i < pp.count; i++) pp.setY(i, shape.H - shape.dishAt(pp.getX(i), pp.getZ(i)) + 0.004);
            const lp = new THREE.Mesh(pg, mat);
            this.group.add(lp);
        }
        this.home = new THREE.Vector3(o.x, floorY, o.z);
        this.p = this.home.clone(); this.v = new THREE.Vector3();
        this.r = new THREE.Vector3(); this.w3 = new THREE.Vector3(); this.rT = new THREE.Vector3();
        this.press = 0; this.pv = 0; this.pressT = 0; this.held = 0;
        this.mode = 'rest'; this.lift = 0; this.liftX = 0;
        dev.root.add(this.group);
        this.apply();
    }
    step(dt) {
        let moving = false;
        if (this.mode === 'pop') {   // pulled up off its switch
            const a = 1 - Math.exp(-dt * 24), px = this.p.x, py = this.p.y;
            this.p.x += (this.home.x + this.liftX - this.p.x) * a; this.p.y += (this.home.y + this.lift - this.p.y) * a;
            this.v.set((this.p.x - px) / dt, (this.p.y - py) / dt, 0);
            this.rT.set(0, 0, THREE.MathUtils.clamp(-this.v.x * 0.04, -0.4, 0.4));
            moving = true;
        } else if (this.mode === 'fly') {   // let go: it drops back onto its switch
            this.v.x += (-40 * (this.p.x - this.home.x) - 9 * this.v.x) * dt;
            this.v.y -= 24 * dt; this.p.addScaledVector(this.v, dt);
            if (this.p.y <= this.home.y) {
                this.p.y = this.home.y;
                if (this.v.y < -2) this.v.y *= -0.25; else this.v.y = 0;
            }
            this.rT.set(0, 0, 0);
            if (this.p.y === this.home.y && Math.abs(this.p.x - this.home.x) < 0.004 && this.v.lengthSq() < 0.002 && this.r.lengthSq() < 0.0004) {
                this.p.copy(this.home); this.v.set(0, 0, 0); this.mode = 'rest'; this.dev.showSwitch(this, false);
            }
            moving = true;
        }
        for (const a of ['x', 'y', 'z']) { this.w3[a] += (-150 * (this.r[a] - this.rT[a]) - 11 * this.w3[a]) * dt; this.r[a] += this.w3[a] * dt; }
        const target = this.held > 0 ? 1 : this.pressT;
        this.pv += (-1300 * (this.press - target) - 56 * this.pv) * dt; this.press += this.pv * dt;
        if (Math.abs(this.w3.z) > 0.002 || Math.abs(this.r.z - this.rT.z) > 0.002 || Math.abs(this.pv) > 0.003 || Math.abs(this.press - target) > 0.003) moving = true;
        this.apply();
        return moving;
    }
    apply() {
        this.group.position.set(this.p.x, this.p.y - this.press * TRAVEL, this.p.z);
        this.group.rotation.set(this.r.x, this.r.y, this.r.z);
    }
}

// The switch under a pulled keycap
function makeSwitch() {
    const g = new THREE.Group();
    const house = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.56), new THREE.MeshStandardMaterial({ color: '#232428', roughness: 0.45 }));
    house.position.y = 0.1;
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), new THREE.MeshStandardMaterial({ color: '#d9dade', roughness: 0.3 }));
    top.position.y = 0.26;
    const sm = new THREE.MeshStandardMaterial({ color: '#8a5a2b', roughness: 0.45 });
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.06), sm), b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.2), sm);
    a.position.y = b.position.y = 0.41;
    g.add(house, top, a, b);
    return g;
}

// ---- The device ----------------------------------------------------------------------------------------
export class Device {
    constructor(host, opts) {
        this.host = host; this.opts = opts; this.links = opts.links || {};
        this.stage = host.querySelector('.dev-stage'); this.canvas = host.querySelector('canvas');
        this.knobA = 0; this.knobV = 0; this.knobT = 0; this.detent = 0;
        this.inView = false; this.running = false; this.idle = 0; this.hover = null; this.live = false;
        this.edgeY = 0;
        this.ready = this.init();
    }

    // Built in steps, a frame apart, with the shaders compiled in the background
    // where the browser can, so the page keeps scrolling smoothly while the
    // keyboard gets ready; site.js shows it once `ready` resolves.
    async init() {
        const frame = () => new Promise(res => requestAnimationFrame(() => setTimeout(res, 0)));
        const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
        r.setPixelRatio(Math.min(devicePixelRatio, 2));
        r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping;
        r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
        await frame();
        const s = this.scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(r);
        s.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
        s.environmentIntensity = 0.7;
        await frame();
        this.sun = new THREE.DirectionalLight(0xffffff, 1.9);
        this.sun.castShadow = true;
        this.sun.shadow.mapSize.set(2048, 1024); this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.02;
        s.add(this.sun, this.sun.target, new THREE.HemisphereLight(0xffffff, 0x6f6b63, 0.5));
        this.camera = new THREE.PerspectiveCamera(14, 1, 0.5, 600);
        this.ray = new THREE.Raycaster(); this.ndc = new THREE.Vector2();
        this.build(this.host.clientWidth < 700 ? 'compact' : 'wide');
        this.fit();
        await r.compileAsync(s, this.camera);
        await frame();
        this.live = true;
        this.render();
        this.events();
        // Where the top edge of the case is on screen while the keyboard is in view
        // (null when it isn't), for Apollo (mascot-chat.js) to walk along. The stage's
        // box includes its slide, whether CSS or parallax() is moving it.
        window.footerKeyboardFloor = () => this.inView ? this.stage.getBoundingClientRect().top + this.edgeY : null;
        let lastW = this.host.clientWidth;
        new ResizeObserver(() => { const w = this.host.clientWidth; if (w === lastW) return; lastW = w; const want = w < 700 ? 'compact' : 'wide'; if (want !== this.kind) { this.build(want); r.compile(s, this.camera); } this.fit(); }).observe(this.host);
        // The canvas keeps its last frame off screen, so coming back into view needs no redraw
        new IntersectionObserver(es => es.forEach(e => { this.inView = e.isIntersecting; })).observe(this.host);
    }

    build(kind) {
        this.kind = kind;
        if (this.root) this.scene.remove(this.root);
        const L = this.L = layout(kind === 'compact' ? ROWS_COMPACT : ROWS_WIDE);
        const root = this.root = new THREE.Group(); this.scene.add(root);
        const cz = L.D / 2;
        // Case: a tall tray whose walls come up past the switches, with a cutout per key group
        const caseMat = new THREE.MeshStandardMaterial({ color: '#2f3034', roughness: 0.36, metalness: 0.4 });
        const plateMat = new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.8, metalness: 0.2 });
        const base = new THREE.Mesh(slab(rr(L.W, L.D, 0.55, 0, cz), -1.3, FLOOR, 0.08), caseMat);
        const outer = rr(L.W, L.D, 0.55, 0, cz);
        L.wells.forEach(h => outer.holes.push(rr(h.w, h.d, 0.12, h.x, h.z, THREE.Path)));
        outer.holes.push(circle(L.knob.r + 0.1, L.knob.x, L.knob.z));
        const walls = new THREE.Mesh(slab(outer, FLOOR - 0.02, TOP, 0.09), caseMat);
        const plate = new THREE.Mesh(new THREE.BoxGeometry(L.W - 0.2, 0.02, L.D - 0.2), plateMat);
        plate.position.set(0, FLOOR, cz);
        base.receiveShadow = walls.receiveShadow = plate.receiveShadow = true; walls.castShadow = true;
        root.add(base, walls, plate);
        // Knob: machined aluminium, knurled sides, a polished chamfer and a spun top with an
        // LED line; it turns and clicks, nothing more
        const knob = this.knob = new THREE.Group(), R = L.knob.r, KH = 1.0;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, KH - 0.06, 120, 1, true),
            new THREE.MeshPhysicalMaterial({ color: '#c3c4c9', metalness: 1, roughness: 0.3, bumpMap: knurlTexture(), bumpScale: 1.4, envMapIntensity: 1.5 }));
        body.position.y = (KH - 0.06) / 2; body.castShadow = true;
        const chamfer = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.9, R, 0.06, 120, 1, true),
            new THREE.MeshPhysicalMaterial({ color: '#eceef2', metalness: 1, roughness: 0.1, envMapIntensity: 1.8 }));
        chamfer.position.y = KH - 0.03;
        const face = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.9, R * 0.9, 0.012, 120),
            new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: spunTexture(), metalness: 1, roughness: 0.2, envMapIntensity: 1.6 }));
        face.position.y = KH;
        const mark = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, R * 0.45), new THREE.MeshStandardMaterial({ color: '#000', emissive: LED, emissiveIntensity: 1.4 }));
        mark.position.set(0, KH + 0.008, -R * 0.5);
        [body, chamfer, face].forEach(m => { m.userData.knob = true; });
        knob.add(body, chamfer, face, mark); knob.position.set(L.knob.x, FLOOR, L.knob.z); knob.rotation.y = -this.knobA;
        root.add(knob); this.knobParts = [body, chamfer, face];
        // Keys
        this.keys = L.keys.map(o => new Key(this, o, -0.08));
        this.switches = new Map();
        const sc = this.sun.shadow.camera; Object.assign(sc, { left: -L.W * 0.6, right: L.W * 0.6, top: L.D, bottom: -L.D, near: 1, far: 40 }); sc.updateProjectionMatrix();
        this.sun.target.position.set(0, 0, cz);
        this.sun.position.set(-L.W * 0.2, 12, cz - 4);
    }

    // A gentle perspective from in front and above, framing the whole case side to side
    // (up to a maximum size). The frame stops partway down the number row (on phones,
    // just below email and resume), so the
    // keyboard runs off the bottom of the page.
    fit() {
        const w = this.host.clientWidth; if (!w) return;
        const L = this.L, cam = this.camera, el = 1.08, V = new THREE.Vector3();
        const dir = new THREE.Vector3(0, Math.sin(el), Math.cos(el));
        const target = new THREE.Vector3(0, 0, L.cut * 0.55);
        const fill = Math.min(0.965, 125 * L.W / w);   // share of the page width the case takes
        const corners = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([sx, f]) => new THREE.Vector3(sx * L.W / 2, TOP, f ? L.cut : 0));
        cam.aspect = 1; cam.clearViewOffset();
        let dist = 50;
        const place = () => { cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); };
        for (let i = 0; i < 8; i++) { place(); dist *= Math.max(...corners.map(p => Math.abs(V.copy(p).project(cam).x))) / fill; }
        place();
        const yTop = Math.max(V.set(0, TOP, 0).project(cam).y + 0.03, V.set(0, 1.7, 1.2).project(cam).y);   // room for a pulled keycap
        const yBot = V.set(0, L.open ? 0.6 : TOP, L.cut).project(cam).y;                                   // the cut: through the number row, or across the case
        const h = Math.round((yTop - yBot) / 2 * w);
        cam.setViewOffset(w, w, 0, Math.round((1 - yTop) / 2 * w), w, h);
        this.edgeY = (1 - V.set(0, TOP, 0).project(cam).y) / 2 * h;   // the case's top edge, in canvas pixels
        this.host.style.height = h + 'px';
        this.renderer.setSize(w, h, false);
        this.unitPx = w / (2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
        this.h = h;
        this.placeLinks();
        this.parallax();
        this.render();
    }

    placeLinks() {
        this.keys.forEach(k => {
            const a = this.links[k.o.id]; if (!a) return;
            const r = this.rectOf(k);
            Object.assign(a.style, { left: r.l + 'px', top: r.t + 'px', width: r.w + 'px', height: r.h + 'px' });
            a._key = k;
        });
    }

    rectOf(k) {
        const pts = [], hw = k.o.w / 2, hd = (1 - GAP) / 2, w = this.host.clientWidth, h = this.h;
        for (const x of [-hw, hw]) for (const z of [-hd, hd]) for (const y of [0, k.topY]) pts.push(new THREE.Vector3(k.home.x + x, k.home.y + y, k.home.z + z));
        let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
        pts.forEach(p => { const q = p.project(this.camera); const sx = (q.x + 1) / 2 * w, sy = (1 - q.y) / 2 * h; l = Math.min(l, sx); r = Math.max(r, sx); t = Math.min(t, sy); b = Math.max(b, sy); });
        return { l, t, w: r - l, h: b - t };
    }

    // The keyboard slides up into its place as the page scrolls to the bottom. Where
    // the browser has scroll-driven animations, site.css does this on the compositor,
    // in step with the scroll; this is the fallback.
    parallax() {
        if (!this.stage || scrollDriven) return;
        if (reduce.matches) { this.stage.style.transform = ''; return; }
        const r = this.host.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (innerHeight - r.top) / r.height));
        const e = 1 - (1 - p) ** 3;
        this.stage.style.transform = `translate3d(0, ${((1 - e) * r.height).toFixed(1)}px, 0)`;
    }

    showSwitch(k, on) {
        let m = this.switches.get(k);
        if (on && !m) { m = makeSwitch(); m.position.copy(k.home); this.root.add(m); this.switches.set(k, m); }
        if (m) m.visible = on;
    }

    // Hovering a link key names where it goes, as the canvas's tooltip
    label(h) {
        const i = h && h.body && INFO[h.o.id];
        this.canvas.title = i ? i.name + (i.handle ? ' · ' + i.handle : '') : '';
    }

    events() {
        const c = this.canvas;
        let held = null, start = null;
        const pick = e => {
            const b = c.getBoundingClientRect();
            this.ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
            this.ray.setFromCamera(this.ndc, this.camera);
            const hit = this.ray.intersectObjects([...this.keys.map(k => k.body), ...this.knobParts], false)[0];
            if (!hit) return null;
            return hit.object.userData.knob ? 'knob' : hit.object.userData.key;
        };
        const setHover = h => {
            if (h === this.hover) return;
            const was = this.hover;
            const press = h && h.body && fine.matches && h.mode === 'rest';
            // straight from one key to the next, only the new key's press is heard
            if (was && was.body) { if (was.pressT && !was.held && was.mode === 'rest' && !press) click(true); was.pressT = 0; }
            this.hover = h;
            if (press) { h.pressT = 1; if (!h.held) click(false); }   // hovering presses the key
            this.label(h);
            c.style.cursor = h ? (h === 'knob' ? 'grab' : 'pointer') : '';
            this.wake();
        };
        this.setHover = setHover;
        const angle = e => { const b = c.getBoundingClientRect(), kp = this.knobScreen(); return Math.atan2(e.clientY - b.top - kp.y, e.clientX - b.left - kp.x); };
        c.addEventListener('pointermove', e => {
            if (held && held.k === 'knob') {   // drag around the knob to turn it
                const a = angle(e);
                let d = a - held.a; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
                held.a = a; this.knobT += d; this.wake(); return;
            }
            if (held) {
                const dy = start.y - e.clientY, dx = e.clientX - start.x;
                if (!held.pop && dy > 10 && !reduce.matches) {
                    held.pop = true; held.k.held = 0; held.k.pressT = 0; held.k.mode = 'pop'; this.showSwitch(held.k, true);
                    c.style.cursor = 'grabbing';
                }
                if (held.pop) { held.k.lift = THREE.MathUtils.clamp(dy / this.unitPx * 1.3, 0.4, 1.0); held.k.liftX = THREE.MathUtils.clamp(dx / this.unitPx, -1, 1) * 0.5; }
                this.wake(); return;
            }
            if (e.pointerType === 'mouse') setHover(pick(e));
        });
        c.addEventListener('pointerleave', () => { if (!held) setHover(null); });
        c.addEventListener('pointerdown', e => {
            const k = pick(e); if (!k) return;
            c.setPointerCapture(e.pointerId); start = { x: e.clientX, y: e.clientY };
            if (k === 'knob') { held = { k: 'knob', a: angle(e) }; c.style.cursor = 'grabbing'; return; }
            if (k.mode !== 'rest') return;
            held = { k, pop: false }; k.held = 1;
            this.wake();
        });
        const up = e => {
            if (!held) return;
            const k = held.k;
            if (k === 'knob') { if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 4) this.turn(1, true); c.style.cursor = 'grab'; held = null; return; }
            if (held.pop) { k.mode = 'fly'; c.style.cursor = ''; }
            else { k.held = 0; if (e.type === 'pointerup' && pick(e) === k) { const a = this.links[k.o.id]; if (a) a.click(); } }
            held = null; this.wake();
        };
        c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
        c.addEventListener('wheel', e => { if (pick(e) !== 'knob') return; e.preventDefault(); this.turn(e.deltaY > 0 ? 1 : -1, true); }, { passive: false });
        Object.values(this.links).forEach(a => {
            a.addEventListener('focus', () => a._key && setHover(a._key));
            a.addEventListener('blur', () => setHover(null));
            a.addEventListener('keydown', e => {
                if (e.key !== 'Enter' || !a._key) return;
                a._key.held = 1; this.wake();
                setTimeout(() => { a._key.held = 0; this.wake(); }, 110);
            });
        });
        addEventListener('scroll', () => this.parallax(), { passive: true });
        addEventListener('resize', () => this.parallax());
        reduce.addEventListener('change', () => this.parallax());
    }

    // Where the knob's centre is on the canvas, for turning it by dragging around it
    knobScreen() {
        const p = new THREE.Vector3(this.L.knob.x, 0.5, this.L.knob.z).project(this.camera);
        return { x: (p.x + 1) / 2 * this.host.clientWidth, y: (1 - p.y) / 2 * this.h };
    }
    // Clicks and the wheel step the knob two detents; it only spins
    turn(steps, snap) {
        const det = Math.PI * 2 / 24;
        if (snap) this.knobT = Math.round(this.knobT / det) * det + steps * det * 2; else this.knobT += steps;
        this.wake();
    }

    wake() {
        this.idle = 0;
        if (this.running) return;
        this.running = true; this.last = performance.now();
        requestAnimationFrame(t => this.loop(t));
    }

    loop(t) {
        const dt = Math.min(0.033, (t - this.last) / 1000); this.last = t;
        let moving = false;
        this.knobV += (-220 * (this.knobA - this.knobT) - 24 * this.knobV) * dt; this.knobA += this.knobV * dt;
        this.knob.rotation.y = -this.knobA;
        const det = Math.round(this.knobA / (Math.PI * 2 / 24));
        if (det !== this.detent) { this.detent = det; tick(); }
        if (Math.abs(this.knobA - this.knobT) > 0.001 || Math.abs(this.knobV) > 0.001) moving = true;
        for (let i = 0; i < 3; i++) for (const k of this.keys) moving = k.step(dt / 3) || moving;
        this.render();
        this.idle = moving ? 0 : this.idle + dt;
        if (this.idle > 0.4 || !this.inView && !moving) { this.running = false; return; }
        requestAnimationFrame(tt => this.loop(tt));
    }

    render() { if (this.live) this.renderer.render(this.scene, this.camera); }
}

export async function fontsReady() {
    try {
        await Promise.race([
            Promise.all([document.fonts.load('400 12px "Geist Pixel"'), document.fonts.load('400 100px "Geist Pixel"')]),
            new Promise(r => setTimeout(r, 2500)),
        ]);
    } catch (e) { /* fallbacks */ }
}
export function webgl() {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
