import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const SPOTS = [[-5.5, -1], [5.5, -1], [-5.5, 8], [5.5, 8]];

export default function Farm({ zones, watering }) {
  const box = useRef(), live = useRef({}), [failed, setFailed] = useState(false);
  live.current = { zones, watering };
  useEffect(() => {
    let r;
    try { r = new THREE.WebGLRenderer({ antialias: true }); } catch { return setFailed(true); }
    const el = box.current, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    scene.background = new THREE.Color('#bfe0f5'); scene.fog = new THREE.Fog('#bfe0f5', 45, 100);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(r.domElement); cam.position.set(0, 13, 27);
    const ctl = new OrbitControls(cam, r.domElement);
    Object.assign(ctl, { enableDamping: true, enablePan: false, minDistance: 14, maxDistance: 38, maxPolarAngle: 1.35, minPolarAngle: 0.5 }); ctl.target.set(0, 0, -1);
    const cache = {}, mat = (c) => (cache[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
    const add = (geo, m, x, y, z, parent = scene) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
    const group = (x, y, z, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    const box3 = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), ball = (s) => new THREE.SphereGeometry(s, 10, 8);
    const rnd = (a) => (Math.random() - 0.5) * a, dummy = new THREE.Object3D();
    const scatter = (geo, m, n, place, parent = scene) => { const mesh = new THREE.InstancedMesh(geo, m, n); for (let i = 0; i < n; i++) { dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); place(dummy, i); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); } mesh.castShadow = true; parent.add(mesh); return mesh; };

    const sun = new THREE.DirectionalLight('#ffe9bd', 2.6); sun.position.set(14, 22, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 });
    scene.add(sun, new THREE.HemisphereLight('#dff1ff', '#6b7f45', 1.3));
    add(new THREE.PlaneGeometry(240, 240), '#86a94f', 0, 0, 0).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 9; i++) add(ball(9), '#6f955c', -52 + i * 13, -3, -48 - (i % 2) * 6).scale.y = 0.7 + rnd(0.3);
    add(box3(60, 0.04, 2), '#b7956a', 0, 0.02, -7.5); add(box3(1.6, 0.05, 22), '#b7956a', 0, 0.03, 3);

    const blade = new THREE.ConeGeometry(0.05, 0.8, 4), leafGeo = new THREE.IcosahedronGeometry(0.22, 0);
    const fields = SPOTS.map(([x, z], i) => {
      add(box3(9, 0.2, 7.6), '#7a5233', x, 0.05, z);
      const green = new THREE.MeshStandardMaterial({ color: '#4f9a35', roughness: 0.8 });
      const at = (n, cols, j) => [x - 4 + (j % cols) * (8 / (cols - 1)), z - 3.3 + Math.floor(j / cols) * (6.6 / (n / cols - 1))];
      if (i < 2) scatter(blade, green, 1400, (o, j) => { const [a, b] = at(1400, 70, j); o.position.set(a + rnd(0.1), 0.5, b + rnd(0.15)); o.rotation.set(rnd(0.5), 0, rnd(0.5)); if (i === 0) o.scale.setScalar(0.75); });
      else if (i === 2) { scatter(cyl(0.035, 0.05, 1.3, 5), green, 96, (o, j) => { const [a, b] = at(96, 12, j); o.position.set(a, 0.8, b); }); scatter(new THREE.ConeGeometry(0.09, 0.9, 3), green, 480, (o, j) => { const [a, b] = at(96, 12, Math.floor(j / 5)), turn = j * 2.4; o.position.set(a + Math.cos(turn) * 0.22, 0.5 + (j % 5) * 0.22, b + Math.sin(turn) * 0.22); o.rotation.set(Math.sin(turn), 0, -Math.cos(turn)); }); }
      else { scatter(leafGeo, green, 240, (o, j) => { const [a, b] = at(80, 10, Math.floor(j / 3)); o.position.set(a + rnd(0.3), 0.35 + rnd(0.2), b + rnd(0.3)); }); scatter(ball(0.08), mat('#d8402c'), 80, (o, j) => { const [a, b] = at(80, 10, j); o.position.set(a + 0.2, 0.4, b + 0.15); }); }
      const drops = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 300 }, () => [x + rnd(8.6), Math.random() * 3, z + rnd(7)]).flat(), 3)), new THREE.PointsMaterial({ color: '#2f8fe0', size: 0.12 }));
      drops.visible = false; scene.add(drops);
      return { green, drops };
    });

    const roofShape = new THREE.Shape([new THREE.Vector2(-1.7, 0), new THREE.Vector2(1.7, 0), new THREE.Vector2(0, 1.2)]);
    const roof = new THREE.ExtrudeGeometry(roofShape, { depth: 2.6, bevelEnabled: false });
    [-17, -13, -9, -5, 4, 8, 12, 16, -11, 10].forEach((x, i) => {
      const h = group(x, 0, i > 7 ? -16 : -11 - (i % 2)); h.rotation.y = rnd(0.4);
      add(box3(2.8, 1.8, 2.2), ['#f2e3c6', '#e9c9a1', '#dfeadf', '#f0d7d0'][i % 4], 0, 0.9, 0, h);
      add(roof, i % 3 ? '#b4532f' : '#8c6a45', 0, 1.8, -1.3, h);
      add(box3(0.55, 1.1, 0.06), '#5b3a22', 0, 0.55, 1.12, h);
      [-0.9, 0.9].forEach((w) => add(box3(0.45, 0.45, 0.06), '#35546b', w, 1.1, 1.12, h));
    });
    add(cyl(0.8, 0.8, 0.8, 16), '#9a9388', 0, 0.4, -10); add(cyl(0.65, 0.65, 0.05, 16), '#2c5f7c', 0, 0.82, -10);

    const tree = (x, z, s) => {
      const g = group(x, 0, z); g.scale.setScalar(s);
      add(cyl(0.18, 0.32, 2.2), '#6b4a30', 0, 1.1, 0, g);
      [-0.6, 0.6].forEach((a) => { add(cyl(0.06, 0.12, 1.2), '#6b4a30', a * 0.6, 2.2, 0, g).rotation.z = -a; });
      scatter(new THREE.IcosahedronGeometry(0.22, 0), mat(Math.random() > 0.5 ? '#3f7a32' : '#4d8c38'), 260, (o) => { const v = new THREE.Vector3().randomDirection().multiplyScalar(0.5 + Math.random()); o.position.set(v.x * 1.1, 3.1 + v.y * 0.75, v.z * 1.1); o.rotation.set(rnd(3), rnd(3), 0); }, g);
    };
    [[-12, -6], [-13, 2], [-12, 10], [12.5, -5], [13, 4], [12, 11], [-7, -14], [2, -15], [14, -13], [-19, -7], [19, -8]].forEach(([x, z]) => tree(x, z, 0.85 + Math.random() * 0.35));
    const frond = new THREE.ConeGeometry(0.3, 2, 4); frond.translate(0, 1, 0); frond.scale(1, 1, 0.15);
    [[-15, -13], [6, -14], [18, -2], [-17, 6], [0.5, -18]].forEach(([x, z]) => {
      for (let k = 0; k < 8; k++) add(cyl(0.14, 0.18, 0.65), k % 2 ? '#8a6f4d' : '#7c6344', x + k * k * 0.006, 0.3 + k * 0.62, z);
      for (let k = 0; k < 9; k++) { const f = add(frond, '#3c7d34', x + 0.3, 5.1, z); f.rotation.order = 'YXZ'; f.rotation.set(1.85, k * 0.7, 0); }
    });

    const farmers = [[-5.5, 0.6], [5.5, -2.4], [-7, 7], [6.5, 9], [3, 6.5], [-3, -2.5]].map(([x, z], i) => {
      const g = group(x, 0.1, z), body = group(0, 0.62, 0, g), skin = '#a8714a';
      [-0.13, 0.13].forEach((a) => add(cyl(0.08, 0.07, 0.62), '#e9e2d0', a, 0.31, 0, g));
      add(cyl(0.19, 0.24, 0.65), ['#c8473a', '#2f6fb0', '#e0a21f', '#7a4aa0', '#2e8b72', '#d96a9b'][i], 0, 0.33, 0, body);
      add(ball(0.17), skin, 0, 0.83, 0, body); add(new THREE.ConeGeometry(0.34, 0.2, 14), '#d9b562', 0, 1.02, 0, body);
      [-0.26, 0.26].forEach((a) => { add(cyl(0.05, 0.05, 0.55), skin, a, 0.35, 0.2, body).rotation.x = -0.9; });
      add(cyl(0.025, 0.025, 1.2), '#6b4a30', 0, -0.05, 0.6, body).rotation.x = -0.7; add(box3(0.3, 0.06, 0.14), '#555a5e', 0, -0.5, 0.98, body);
      return { g, body, x, phase: i * 1.7 };
    });
    [[-2.2, 12.8], [2.6, -8.8]].forEach(([x, z]) => {
      const c = group(x, 0, z);
      add(box3(1.5, 0.7, 0.65), '#e8e0d2', 0, 0.9, 0, c); add(box3(0.5, 0.45, 0.4), '#c9bca6', 0.95, 1.15, 0, c);
      [-0.55, 0.55].forEach((a) => [-0.22, 0.22].forEach((b) => add(cyl(0.08, 0.07, 0.6), '#c9bca6', a, 0.3, b, c)));
    });

    const sprinklers = SPOTS.map(([x, z]) => {
      add(cyl(0.07, 0.07, 1.4), '#4b5358', x, 0.7, z); add(ball(0.14), '#d8503c', x, 1.45, z);
      const pts = []; for (let k = 0; k < 4; k++) for (let j = 1; j < 40; j++) { const d = j / 11, a = k * Math.PI / 2; pts.push(Math.cos(a) * d + rnd(0.15), 1.45 + d * 0.9 - d * d * 0.35, Math.sin(a) * d + rnd(0.15)); }
      const spray = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.PointsMaterial({ color: '#3ea6f5', size: 0.13 }));
      spray.position.set(x, 0, z); scene.add(spray); return spray;
    });
    add(box3(1.6, 1.4, 1.4), '#d9cdb4', -11.4, 0.7, 4.5); add(box3(1.9, 0.15, 1.7), '#8a3b2a', -11.4, 1.5, 4.5);
    add(cyl(0.14, 0.14, 1.3), '#2f6fb0', -10.3, 0.65, 4.5); add(box3(0.9, 0.2, 0.2), '#2f6fb0', -10, 1.25, 4.5); add(box3(1.2, 0.3, 1), '#8d867b', -9.6, 0.15, 4.5);
    const stream = add(cyl(0.08, 0.12, 0.95), '#3ea6f5', -9.6, 0.75, 4.5);
    [[0, 3], [-9.8, -3.5]].forEach(([x, z]) => {
      add(cyl(0.07, 0.07, 2), '#6b4a30', x, 1, z); add(box3(1.5, 0.09, 0.09), '#6b4a30', x, 1.55, z);
      add(box3(0.6, 0.75, 0.3), '#c8473a', x, 1.35, z); add(ball(0.25), '#d9b562', x, 1.95, z); add(new THREE.ConeGeometry(0.42, 0.35, 12), '#4a3328', x, 2.25, z);
    });
    const tractor = group(0, 0, -7.5);
    add(box3(1.3, 0.55, 0.8), '#c62f22', 0.45, 0.85, 0, tractor); add(box3(0.9, 0.9, 0.9), '#d8402c', -0.6, 1.05, 0, tractor); add(box3(1, 0.1, 1), '#2b2f33', -0.6, 2, 0, tractor);
    [-1, -0.2].forEach((x) => add(cyl(0.04, 0.04, 0.6), '#2b2f33', x, 1.7, 0.4, tractor)); add(cyl(0.07, 0.07, 0.7), '#2b2f33', 0.7, 1.45, 0.2, tractor);
    const wheels = [[-0.7, 0.62], [0.9, 0.38]].flatMap(([x, s]) => [-0.55, 0.55].map((z) => { const w = group(x, s, z, tractor); add(cyl(s, s, 0.25, 14), '#1d1f21', 0, 0, 0, w).rotation.x = Math.PI / 2; add(box3(s * 1.2, 0.12, 0.28), '#e8c23a', 0, 0, 0, w); return w; }));
    // sky life: clouds, windmill, birds, survey drone, butterflies
    const clouds = [[-20, 11, -30], [2, 13, -36], [22, 10, -28]].map(([x, y, z]) => { const g = group(x, y, z); [[0, 0, 1.8], [1.8, -0.3, 1.3], [-1.7, -0.3, 1.2]].forEach(([a, b, s]) => { add(ball(s), '#ffffff', a, b, 0, g).castShadow = false; }); return g; });
    add(cyl(0.2, 0.55, 7), '#e8ecef', 17, 3.5, -10);
    const rotor = group(17, 7, -9.6); add(ball(0.3), '#e0533d', 0, 0, 0, rotor);
    for (let k = 0; k < 4; k++) { const arm = group(0, 0, 0, rotor); arm.rotation.z = k * Math.PI / 2; add(box3(0.5, 3, 0.08), k % 2 ? '#f47230' : '#257de0', 0, 1.7, 0, arm); }
    const wing = box3(0.7, 0.04, 0.25); wing.translate(0.35, 0, 0);
    const flyer = (color, s) => { const g = group(0, 0, 0); g.scale.setScalar(s); const l = add(wing, color, 0, 0, 0, g), rw = add(wing, color, 0, 0, 0, g); rw.rotation.y = Math.PI; return { g, l, rw }; };
    const birds = Array.from({ length: 7 }, () => flyer('#33414d', 1));
    const butterflies = ['#ee7fac', '#f2a600', '#6a4ce2', '#ec4647', '#ffffff'].map((c) => flyer(c, 0.45));
    const drone = group(0, 5, 0); add(box3(0.9, 0.28, 0.9), '#6a4ce2', 0, 0, 0, drone); add(ball(0.16), '#00e0ff', 0, -0.22, 0, drone);
    const props = [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].map(([x, z]) => { add(cyl(0.05, 0.05, 0.2), '#2b2f33', x, 0.08, z, drone); return add(box3(1, 0.03, 0.09), '#2b2f33', x, 0.22, z, drone); });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#00e0ff', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = -2.3; drone.add(beam);
    const sky = (t) => {
      clouds.forEach((c, i) => { c.position.x = ((t / (900 + i * 200) + i * 22 + 35) % 70) - 35; });
      rotor.rotation.z = -t / 500;
      birds.forEach((b, i) => { const a = t / 3200 + i * 0.16; b.g.position.set(Math.cos(a) * (16 + i % 3), 9 + Math.sin(t / 700 + i) * 0.5, Math.sin(a) * 11 - 6); b.g.rotation.y = -a - Math.PI / 2; b.l.rotation.z = Math.sin(t / 110 + i) * 0.6; b.rw.rotation.z = Math.sin(t / 110 + i) * 0.6; });
      butterflies.forEach((b, i) => { b.g.position.set(Math.sin(t / 1900 + i * 2) * 8, 1.6 + Math.sin(t / 500 + i) * 0.5, 4 + Math.cos(t / 2300 + i * 3) * 6); b.g.rotation.y = t / 1500 + i; b.l.rotation.z = Math.sin(t / 60) * 0.9; b.rw.rotation.z = Math.sin(t / 60) * 0.9; });
      drone.position.set(Math.sin(t / 3500) * 7, 5.2 + Math.sin(t / 600) * 0.25, 3 + Math.sin(t / 1750) * 4); props.forEach((p) => { p.rotation.y = t / 30; });
    };
    sky(0);
    const ro = new ResizeObserver(() => { r.setSize(el.clientWidth, el.clientHeight); cam.aspect = el.clientWidth / el.clientHeight; cam.fov = cam.aspect < 1.2 ? 62 : 42; cam.updateProjectionMatrix(); });
    ro.observe(el);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    r.setAnimationLoop((t) => {
      const { zones, watering } = live.current;
      fields.forEach((f, i) => {
        const z = zones[i]; if (!z) return;
        f.green.color.set(z.need > 0.5 ? '#c3a13a' : i === 1 ? '#8fae3c' : '#4f9a35');
        f.drops.visible = watering === z.name;
        if (f.drops.visible) { const p = f.drops.geometry.attributes.position, [x, z] = SPOTS[i]; for (let k = 0; k < p.count; k++) { const u = (t / 900 + k / p.count * 7) % 1, a = k * 2.4 + t / 500, d = u * (2 + (k % 5) * 0.4); p.setXYZ(k, x + Math.cos(a) * d, 1.65 + u * 2.2 - u * u * 3.6, z + Math.sin(a) * d); } p.needsUpdate = true; }
      });
      if (!still) farmers.forEach((f) => { f.body.rotation.x = 0.25 + Math.max(0, Math.sin(t / 450 + f.phase)) * 0.55; f.g.position.x = f.x + Math.sin(t / 4000 + f.phase) * 1.2; f.g.rotation.y = Math.cos(t / 4000 + f.phase) > 0 ? 1.2 : -1.2; });
      sprinklers.forEach((sp, i) => { sp.visible = !!zones[i] && watering === zones[i].name; sp.rotation.y = t / 180; });
      stream.visible = !!watering;
      if (!still) { sky(t); tractor.position.x = ((t / 600) % 36) - 18; wheels.forEach((w) => { w.rotation.z = -t / 300; }); }
      ctl.update(); r.render(scene, cam);
    });
    return () => { ro.disconnect(); r.setAnimationLoop(null); ctl.dispose(); r.dispose(); r.domElement.remove(); };
  }, []);
  return <div className="farm" ref={box}>{failed && <p>3D view needs WebGL.</p>}</div>;
}
