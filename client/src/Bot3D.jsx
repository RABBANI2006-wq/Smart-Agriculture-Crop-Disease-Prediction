import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function Bot3D({ talk = 0, size = 96 }) {
  const box = useRef(), until = useRef(0);
  useEffect(() => { if (talk) until.current = performance.now() + 2000; }, [talk]);
  useEffect(() => {
    let r;
    try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.1, 50), bot = new THREE.Group();
    const add = (geo, color, x, y, z, parent = bot, glow) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.15, emissive: glow ? color : '#000' })); m.position.set(x, y, z); parent.add(m); return m; };
    const ball = (s) => new THREE.SphereGeometry(s, 32, 24);
    add(ball(0.85), '#ffffff', 0, 0.45, 0).scale.set(1.12, 0.92, 1);
    add(ball(0.62), '#151a3a', 0, 0.45, 0.33).scale.set(1.15, 0.78, 1);
    const eyes = [-0.24, 0.24].map((x) => add(ball(0.1), '#35f0ff', x, 0.53, 0.93, bot, true));
    const mouth = add(new THREE.BoxGeometry(0.3, 0.05, 0.05), '#35f0ff', 0, 0.27, 0.94, bot, true);
    [-0.98, 0.98].forEach((x) => add(ball(0.2), '#6a4ce2', x, 0.45, 0));
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.35), '#6a4ce2', 0, 1.35, 0);
    const tip = add(ball(0.13), '#ff5fa2', 0, 1.6, 0, bot, true);
    add(ball(0.5), '#6a4ce2', 0, -0.68, 0).scale.set(1, 1.1, 0.85);
    add(ball(0.14), '#3ddc84', 0, -0.6, 0.45, bot, true);
    const arms = [-1, 1].map((d) => { const a = new THREE.Group(); a.position.set(d * 0.55, -0.45, 0); bot.add(a); add(new THREE.CapsuleGeometry(0.11, 0.4, 6, 12), '#ffffff', d * 0.15, -0.25, 0, a).rotation.z = d * 0.5; return a; });
    const halo = add(new THREE.TorusGeometry(0.75, 0.045, 12, 64), '#35f0ff', 0, -1.45, 0, scene, true); halo.rotation.x = Math.PI / 2.25;
    const key = new THREE.DirectionalLight('#fff', 2.2); key.position.set(2, 3, 4);
    const rim = new THREE.DirectionalLight('#ff5fa2', 1.5); rim.position.set(-3, 0, -1);
    scene.add(bot, key, rim, new THREE.AmbientLight('#fff', 0.8)); cam.position.z = 6;
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(size, size); box.current.appendChild(r.domElement);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    r.setAnimationLoop((t) => {
      const speaking = performance.now() < until.current;
      if (!still) {
        bot.position.y = Math.sin(t / 550) * 0.1; bot.rotation.y = Math.sin(t / 1300) * 0.4;
        arms[1].rotation.z = speaking || t % 6000 < 1400 ? 1.6 + Math.sin(t / 110) * 0.4 : 0;
        halo.scale.setScalar(1 + Math.sin(t / 400) * 0.06); tip.scale.setScalar(1 + Math.sin(t / 250) * 0.2);
      }
      mouth.scale.y = speaking ? 1 + Math.abs(Math.sin(t / 90)) * 4 : 1;
      eyes.forEach((e) => { e.scale.y = t % 3500 < 140 ? 0.1 : 1; });
      r.render(scene, cam);
    });
    return () => { r.setAnimationLoop(null); r.dispose(); r.forceContextLoss(); r.domElement.remove(); };
  }, [size]);
  return <div className="bot3d" ref={box} style={{ width: size, height: size }} aria-hidden="true" />;
}
