/* The Lab's test chamber, in 3D: a dark hall with a ring of white light, a pad, and two robot arms. What is being
   researched floats over the pad as a hologram and is built solid from the bottom up; the line between the two is how
   far along it is. The models are the gear room's own (marker3d, shoe3d, mask3d, uni3d). Nothing is downloaded.

   makeLab(T, env) gives { scene, cam, show(group, color), state({ d, mode, pace }), frame(dt), size(w, h), turn(dx) }.
   mode: 'run' building, 'dry' no money (arms parked), 'idle' nothing running (shown solid), 'holo' not yours yet. */
export function makeLab(T, env) {
  const scene = new T.Scene(); scene.background = new T.Color(0x050607); scene.fog = new T.Fog(0x050607, 26, 62); scene.environment = env;
  const cam = new T.PerspectiveCamera(30, 1, 0.5, 120), FLOOR = -5.4;
  const std = (c, m, r, x) => new T.MeshStandardMaterial(Object.assign({ color: c, metalness: m, roughness: r }, x || {})), lit = (c, k) => new T.MeshBasicMaterial(Object.assign({ color: c, fog: false }, k || {}));
  const add = (p, g, m, x, y, z) => { const k = new T.Mesh(g, m); k.position.set(x || 0, y || 0, z || 0); p.add(k); return k; };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const glow = (c, w, h, o) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.set(w, h, 1); return s; };

  const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(-5, 14, 11); scene.add(key);
  const rim = new T.DirectionalLight(0xbfe4ff, 1.6); rim.position.set(7, 5, -12); scene.add(rim);

  // The hall: a polished floor, tall ribs of light running away behind, and the ring overhead
  const floor = add(scene, new T.CircleGeometry(60, 64), std(0x0b0d10, 0.85, 0.34, { envMapIntensity: 0.35 }), 0, FLOOR, 0); floor.rotation.x = -Math.PI / 2;
  const RIB = std(0x15191e, 0.7, 0.45), STRIP = lit(0xdcefff);
  for (let i = 0; i < 5; i++) [-1, 1].forEach(s => { const z = -9 - i * 7, x = s * (9.5 + i * 0.4); add(scene, new T.BoxGeometry(1.5, 17, 1.1), RIB, x, FLOOR + 8.5, z); add(scene, new T.BoxGeometry(0.16, 15.4, 0.12), STRIP, x - s * 0.5, FLOOR + 8.2, z + 0.6); const r = add(scene, new T.PlaneGeometry(0.9, 9), lit(0x9fd0f0, { transparent: true, opacity: 0.1, map: glowTex, blending: T.AdditiveBlending, depthWrite: false }), x - s * 0.6, FLOOR + 0.03, z + 5); r.rotation.x = -Math.PI / 2; });
  add(scene, new T.BoxGeometry(30, 17, 0.6), std(0x0d1013, 0.6, 0.6), 0, FLOOR + 8.5, -42); const door = glow(0xa9d8ff, 26, 16, 0.3); door.position.set(0, -1, -40); scene.add(door);
  const halo = add(scene, new T.TorusGeometry(6.4, 0.13, 10, 120), lit(0xffffff), 0, 6.5, -1); halo.rotation.x = Math.PI / 2; const halo2 = add(scene, new T.TorusGeometry(6.4, 0.42, 10, 90), std(0x171b20, 0.8, 0.4), 0, 6.95, -1); halo2.rotation.x = Math.PI / 2;
  const air = glow(0xcfeaff, 24, 9, 0.16); air.position.set(0, 6.2, -2); scene.add(air);

  // The pad
  add(scene, new T.CylinderGeometry(4.7, 5.0, 0.5, 96), std(0x1a1e23, 0.9, 0.3), 0, FLOOR + 0.25, 0); add(scene, new T.CylinderGeometry(3.9, 3.9, 0.1, 96), std(0x08090b, 0.9, 0.18), 0, FLOOR + 0.52, 0);
  const padRing = add(scene, new T.TorusGeometry(4.3, 0.05, 8, 120), lit(0xffffff), 0, FLOOR + 0.56, 0); padRing.rotation.x = Math.PI / 2;
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, t = add(scene, new T.BoxGeometry(i % 4 ? 0.14 : 0.34, 0.02, 0.03), lit(i % 4 ? 0x6d7883 : 0xffffff), Math.cos(a) * 5.5, FLOOR + 0.02, Math.sin(a) * 5.5); t.rotation.y = -a; }
  const padGlow = glow(0x9fd8ff, 11, 3.6, 0.3); padGlow.position.set(0, FLOOR + 0.9, 0); scene.add(padGlow);

  // Two arms. Each is a base that turns, an upper arm and a forearm that bend to reach a point.
  const WHITE = new T.MeshPhysicalMaterial({ color: 0xeef1f4, metalness: 0.1, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 }), JOINT = std(0x16191d, 0.9, 0.35), L1 = 4.7, L2 = 4.7;
  const arm = (x, z) => {
    const b = new T.Group(); b.position.set(x, FLOOR, z); scene.add(b); add(b, new T.CylinderGeometry(0.95, 1.15, 0.5, 40), JOINT, 0, 0.25, 0); add(b, new T.CylinderGeometry(0.7, 0.8, 1.5, 36), WHITE, 0, 1.2, 0);
    const up = new T.Group(); up.position.y = 2.3; b.add(up); const hub = (p, r, w) => { const h = add(p, new T.CylinderGeometry(r, r, w, 32), JOINT); h.rotation.x = Math.PI / 2; }; hub(up, 0.72, 1.3);
    const seg = (p, l, r0, r1) => { const c = add(p, new T.CylinderGeometry(r1, r0, l, 28), WHITE, l / 2, 0, 0); c.rotation.z = -Math.PI / 2; }; seg(up, L1, 0.5, 0.36);
    const fo = new T.Group(); fo.position.x = L1; up.add(fo); hub(fo, 0.54, 1.0); seg(fo, L2 - 1.3, 0.36, 0.22); const wr = add(fo, new T.CylinderGeometry(0.28, 0.28, 0.5, 24), JOINT, L2 - 1.1, 0, 0); wr.rotation.z = Math.PI / 2; const nz = add(fo, new T.ConeGeometry(0.2, 0.8, 20), JOINT, L2 - 0.45, 0, 0); nz.rotation.z = -Math.PI / 2;
    const tip = glow(0xffffff, 1.5, 1.5, 0); scene.add(tip); const beam = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 1, 6), lit(0xffffff, { transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); scene.add(beam);
    return { b, up, fo, tip, beam, x, z, at: new T.Vector3(x * 1.05, 3, z + 1) };
  };
  const arms = [arm(-6.3, -3.2), arm(6.3, -3.2)], tmp = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  const reach = a => { const dx = a.at.x - a.x, dz = a.at.z - a.z, h = a.at.y - (FLOOR + 2.3), q = Math.hypot(dx, dz), D = Math.min(L1 + L2 - 0.05, Math.max(1.5, Math.hypot(q, h))); a.b.rotation.y = -Math.atan2(dz, dx); a.up.rotation.z = Math.atan2(h, q) + Math.acos(Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))); a.fo.rotation.z = -(Math.PI - Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2))))); };

  // The hologram: bright at the edges, with fine lines running up it. Only the part above the cut is drawn.
  const uni = { cut: { value: 0 }, t: { value: 0 }, tint: { value: new T.Color(0x8fd4ff) }, k: { value: 1 } };
  const HOLO = new T.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: 'varying vec3 n; varying vec3 v; varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; vec4 e = viewMatrix * p; n = normalize(normalMatrix * normal); v = normalize(-e.xyz); gl_Position = projectionMatrix * e; }',
    fragmentShader: 'uniform float cut; uniform float t; uniform float k; uniform vec3 tint; varying vec3 n; varying vec3 v; varying vec3 w; void main(){ if (w.y < cut) discard; float r = pow(1. - abs(dot(normalize(n), normalize(v))), 2.2); float l = .5 + .5 * sin(w.y * 42. - t * 3.); float near = exp(-(w.y - cut) * 2.2); gl_FragColor = vec4(tint * (r * .75 + .05 + l * .035 + near * .25) * k, 1.); }' });
  const LINE = new T.LineBasicMaterial({ color: 0x8fd4ff, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false, fog: false });
  const keep = new T.Plane(new T.Vector3(0, -1, 0), 0), above = new T.Plane(new T.Vector3(0, 1, 0), 0); LINE.clippingPlanes = [above];
  const pivot = new T.Group(); scene.add(pivot); const solid = new T.Group(), ghost = new T.Group(); pivot.add(solid, ghost);
  const scan = new T.Group(); scene.add(scan); const sr = add(scan, new T.TorusGeometry(1, 0.008, 6, 120), lit(0xffffff, { transparent: true, blending: T.AdditiveBlending, depthWrite: false })); sr.rotation.x = Math.PI / 2; const sg = glow(0xaee0ff, 1, 1, 0.55); scan.add(sg);
  // Sparks where the arms work
  const N = 46, pos = new Float32Array(N * 3), life = new Float32Array(N), vel = []; for (let i = 0; i < N; i++) { vel.push([0, 0, 0]); pos[i * 3 + 1] = -99; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3)); const sparks = new T.Points(pg, new T.PointsMaterial({ size: 0.16, map: glowTex, color: 0xfff0cf, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); sparks.frustumCulled = false; scene.add(sparks);

  let lo = -3.6, hi = 3.6, rad = 3, cur = 0, goal = { d: 1, mode: 'idle', pace: 1 }, time = 0, ang = -0.5, hold = 0, sway = null, dir = 1, next = 0;
  const wipe = () => { solid.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { ['map', 'bumpMap', 'normalMap', 'alphaMap'].forEach(k => { if (m[k]) m[k].dispose(); }); m.dispose(); }); }); ghost.traverse(o => { if (o.isLineSegments) o.geometry.dispose(); }); solid.clear(); ghost.clear(); };
  function show(g, color) {
    wipe(); sway = g.userData.sway || null; ang = -0.5; g.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(g), s = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3()), flat = Math.max(s.x, s.z), k = Math.min(7.4 / s.y, 9.2 / flat);
    const wrap = () => { const a = new T.Group(); a.scale.setScalar(k); a.position.set(-c.x * k, -c.y * k, -c.z * k); return a; }, A = wrap(), B = wrap(); solid.add(A); ghost.add(B);
    const seen = []; g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible) seen.push(o); });
    seen.forEach(o => { const m = new T.Mesh(o.geometry, HOLO); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); B.add(m); const n = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; if (n < 9000) { const e = new T.LineSegments(new T.EdgesGeometry(o.geometry, 32), LINE); e.matrixAutoUpdate = false; e.matrix.copy(o.matrixWorld); B.add(e); } });
    A.add(g); g.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.clippingPlanes = [keep]; m.fog = false; }); });
    hi = s.y * k / 2; lo = -hi; rad = Math.min(5.2, flat * k / 2); cur = 0; padRing.material.color.set(color || '#ffffff');
  }
  const busy = () => goal.mode === 'run';
  function frame(dt) {
    time += dt; const want = goal.mode === 'holo' ? 0 : goal.d; cur += (want - cur) * Math.min(1, dt * 2.6); if (Math.abs(want - cur) < 0.002) cur = want;
    const part = cur > 0.001 && cur < 0.999, y = cur <= 0.001 ? lo - 0.05 : cur >= 0.999 ? hi + 0.05 : lo + (hi - lo) * cur; keep.constant = y; above.constant = -y; uni.cut.value = y; uni.t.value = time;
    const hp = goal.mode === 'holo' ? 0.75 : goal.mode === 'dry' ? 0.55 : 1; uni.k.value = hp * (0.94 + 0.06 * Math.sin(time * 9)); LINE.opacity = 0.3 * hp; ghost.visible = cur < 0.999; solid.visible = cur > 0.001;
    const sp = busy() ? 0.35 + Math.min(1.6, goal.pace * 0.45) : 0;
    scan.visible = part || busy(); scan.position.y = Math.max(lo, Math.min(hi, y)); sr.scale.setScalar(rad * 1.12); sr.material.opacity = busy() ? 0.9 : 0.35; sg.scale.set(rad * 2.9, 1.0 + 0.12 * Math.sin(time * 11), 1); sg.material.opacity = busy() ? 0.5 : 0.16;
    padGlow.material.opacity = busy() ? 0.3 + 0.07 * Math.sin(time * 2.2) : 0.14;
    arms.forEach((a, i) => { const s = i ? 1 : -1;
      if (busy()) { const th = time * sp * (i ? 1.0 : 1.27) + i * 2.1, q = 0.62 + 0.3 * Math.sin(th * 0.7 + i); tmp.set(s * rad * q + s * 0.9, scan.position.y + 0.55 + 0.35 * Math.sin(th * 1.9), 0.9 * Math.cos(th)); } else tmp.set(s * 7.6, 2.6, -1.6);
      a.at.lerp(tmp, Math.min(1, dt * 3)); reach(a); a.tip.position.copy(a.at); a.tip.material.opacity = busy() ? 0.75 + 0.25 * Math.sin(time * 31 + i) : 0;
      const hit = tmp.set(a.at.x - s * (0.9 + 0.25 * Math.sin(time * 5 + i)), scan.position.y, a.at.z * 0.4), len = hit.distanceTo(a.at); a.beam.position.copy(hit).add(a.at).multiplyScalar(0.5); a.beam.scale.y = len; a.beam.quaternion.setFromUnitVectors(UP, hit.clone().sub(a.at).normalize()); a.beam.material.opacity = busy() ? 0.85 : 0;
      if (busy() && Math.random() < dt * (16 + 22 * sp)) { const j = next = (next + 1) % N; pos[j * 3] = hit.x; pos[j * 3 + 1] = hit.y; pos[j * 3 + 2] = hit.z; vel[j] = [(Math.random() - 0.5) * 4, 1 + Math.random() * 2.6, Math.random() * 3]; life[j] = 0.7; } });
    for (let j = 0; j < N; j++) if (life[j] > 0) { life[j] -= dt; vel[j][1] -= 9 * dt; for (let q = 0; q < 3; q++) pos[j * 3 + q] += vel[j][q] * dt; if (life[j] <= 0) pos[j * 3 + 1] = -99; } pg.attributes.position.needsUpdate = true;
    if (hold > 0) hold -= dt; else if (sway) { if (ang > sway[1]) dir = -1; else if (ang < sway[0]) dir = 1; ang += dt * 0.3 * dir; } else ang += dt * 0.3; pivot.rotation.y = ang; pivot.position.y = 0;
  }
  // A narrow screen stands further back, so the whole item and the ring of light stay in view
  function size(w, h) { const a = w / h; cam.aspect = a; const d = Math.max(24.5, 12.4 / (2 * Math.tan(Math.PI / 12) * a)); cam.position.set(0, 1.5, d); cam.lookAt(0, 0.2, 0); cam.updateProjectionMatrix(); }
  return { scene, cam, show, frame, size, state: g => { goal = g; }, snap: () => { cur = goal.mode === 'holo' ? 0 : goal.d; }, turn: dx => { ang += dx * 0.012; hold = 2.5; } };
}
// The scope on its own, taken off the marker it is built on
export function scopeOnly(T, m) { const s = m.getObjectByName('scope'), g = new T.Group(); if (s) { s.parent.remove(s); g.add(s); } return g; }
