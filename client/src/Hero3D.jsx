import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// A small living planet in the banner: fields, trees, orbiting water drops and a sun.
export default function Hero3D() {
  const box = useRef();
  useEffect(() => {
    let r;
    try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }
    const el = box.current, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.1, 50), world = new THREE.Group();
    const mat = (c, glow) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true, emissive: glow ? c : '#000' });
    const add = (geo, m, parent = world) => { const o = new THREE.Mesh(geo, m); parent.add(o); return o; };
    add(new THREE.IcosahedronGeometry(1.25, 2), mat('#38c172'));
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 42; i++) {
      const y = 1 - (i + 0.5) / 21, a = i * 2.4, n = new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
      const item = new THREE.Group(); world.add(item); item.position.copy(n).multiplyScalar(1.24); item.quaternion.setFromUnitVectors(up, n);
      if (i % 7 === 3) { // farmhouse
        add(new THREE.BoxGeometry(0.22, 0.16, 0.18), mat('#fff3dc'), item).position.y = 0.08;
        const roof = add(new THREE.ConeGeometry(0.19, 0.13, 4), mat('#e0533d'), item); roof.position.y = 0.225; roof.rotation.y = Math.PI / 4;
      } else { // rounded tree
        add(new THREE.CylinderGeometry(0.02, 0.03, 0.14, 6), mat('#7a5233'), item).position.y = 0.07;
        add(new THREE.IcosahedronGeometry(0.1, 1), mat(['#1e8f52', '#2fae5f', '#8ed95a'][i % 3]), item).position.y = 0.2;
      }
    }
    [['#f2c14e', 0.3, 0.5], ['#a9713f', 2.4, -0.3], ['#9be15d', 4.3, 0.2]].forEach(([c, a, y]) => { // field patches
      const patch = add(new THREE.SphereGeometry(1.262, 12, 8, a, 0.9, Math.PI / 2 - y - 0.3, 0.6), mat(c)); patch.material.side = THREE.DoubleSide;
    });
    const ring = add(new THREE.TorusGeometry(1.9, 0.02, 8, 90), mat('#8ff3ff', true), scene); ring.rotation.x = 1.25;
    const drops = Array.from({ length: 6 }, () => add(new THREE.SphereGeometry(0.11, 16, 12), mat('#43c6ff', true), scene));
    const sun = add(new THREE.IcosahedronGeometry(0.3, 1), mat('#ffd23f', true), scene);
    const light = new THREE.DirectionalLight('#fff', 2.2); light.position.set(3, 4, 5);
    scene.add(world, light, new THREE.AmbientLight('#fff', 0.8)); cam.position.z = 7;
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(el.clientWidth, el.clientHeight); cam.aspect = el.clientWidth / el.clientHeight || 1; cam.updateProjectionMatrix(); el.appendChild(r.domElement);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    r.setAnimationLoop((t) => {
      const s = still ? 0 : t;
      world.rotation.y = s / 3000; world.rotation.z = 0.25;
      drops.forEach((d, i) => { const a = s / 1400 + (i * Math.PI) / 3; d.position.set(Math.cos(a) * 1.9, Math.sin(a) * 0.6, Math.sin(a) * 1.8); });
      sun.position.set(2.1, 1.1 + Math.sin(s / 900) * 0.15, -0.5); sun.rotation.y = s / 800;
      r.render(scene, cam);
    });
    return () => { r.setAnimationLoop(null); r.dispose(); r.domElement.remove(); };
  }, []);
  return <div className="hero3d" ref={box} aria-hidden="true" />;
}
