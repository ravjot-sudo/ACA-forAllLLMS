/* Hero background — the resume loop, drawn.
   A run travels the ring, dies when the window empties, then picks up from the
   exact angle it died at. That is the product, so that is the animation. */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const mount = document.getElementById('hero3d');
if (mount && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch { /* no WebGL — the CSS grid backdrop stands on its own */ }

  if (renderer) {
    const COUNT = 2600;          // points on the ring
    const R = 2.15;              // ring radius
    const TURNS = 3;             // coils, so the band reads as depth not a circle

    const css = getComputedStyle(document.documentElement);
    const readAccent = () => new THREE.Color(css.getPropertyValue('--accent').trim() || '#d8613c');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
    camera.position.set(0, 0.32, 5.4);

    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    /* geometry: a coiled ribbon of points, each tagged with its position along the path */
    const pos = new Float32Array(COUNT * 3);
    const prog = new Float32Array(COUNT);      // 0..1 along the path
    const rnd  = new Float32Array(COUNT);

    for (let i = 0; i < COUNT; i++) {
      const t = i / COUNT;
      const a = t * Math.PI * 2 * TURNS;
      const wobble = 0.10 * Math.sin(a * 2.7) + 0.05 * Math.cos(a * 5.1);
      const r = R + wobble;
      pos[i * 3]     = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.sin(a) * r * 0.42 + Math.sin(t * Math.PI * 2) * 0.30;
      pos[i * 3 + 2] = Math.sin(a) * r * 0.55;
      prog[i] = t;
      rnd[i]  = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aProg', new THREE.BufferAttribute(prog, 1));
    geo.setAttribute('aRnd',  new THREE.BufferAttribute(rnd, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      /* Normal, not additive. With 2600 sprites on overlapping coils additive
         blending sums every overlap toward white, which turned the ribbon into
         one blown-out smear across the hero. Normal blending keeps a dot a dot
         no matter how many sit behind it; the head still reads hot because the
         glow term drives colour, not accumulated alpha. */
      blending: THREE.NormalBlending,
      uniforms: {
        uHead:   { value: 0 },      // where the current run has reached, 0..1
        uAlive:  { value: 1 },      // 1 running, 0 dead (quota gone)
        uTime:   { value: 0 },
        uAccent: { value: readAccent() },
        /* Additive blending accumulates: too much per-point alpha and 2600
           overlapping sprites saturate into a solid white blob instead of a
           ribbon. Keep each point faint and let density do the work. */
        uBase:   { value: new THREE.Color('#7d8b96') },
        uSize:   { value: 1.7 },
        uDim:    { value: 0.42 }
      },
      vertexShader: /* glsl */`
        attribute float aProg;
        attribute float aRnd;
        uniform float uHead, uAlive, uTime, uSize;
        varying float vGlow;
        varying float vRnd;
        void main(){
          vRnd = aRnd;
          /* distance behind the head, wrapped — this is the comet tail */
          float d = uHead - aProg;
          d = d - floor(d);
          float tail = smoothstep(0.16, 0.0, d);        // bright just behind head
          float spark = smoothstep(0.012, 0.0, d);      // hot core at the head
          vGlow = clamp(tail * 0.85 + spark, 0.0, 1.0) * uAlive;

          vec3 p = position;
          p += normalize(p) * vGlow * 0.10;             // the live stretch lifts off the ring
          p.y += sin(uTime * 0.6 + aRnd * 6.28) * 0.012;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (uSize + vGlow * 3.4) * (300.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        precision mediump float;
        uniform vec3 uAccent, uBase;
        uniform float uDim;
        varying float vGlow;
        varying float vRnd;
        void main(){
          vec2 c = gl_PointCoord - 0.5;
          float m = smoothstep(0.5, 0.06, length(c));   // soft round point
          if (m < 0.01) discard;
          vec3 col = mix(uBase, uAccent, vGlow);
          float a = m * (uDim * (0.45 + vRnd * 0.55) + vGlow * 0.95);
          gl_FragColor = vec4(col, a);
        }`
    });

    const points = new THREE.Points(geo, mat);
    scene.add(points);

    /* ── the loop being illustrated ─────────────────────────────────
       run  → head advances
       dead → head frozen, glow off (the window is empty)
       wake → glow returns at the SAME head position and carries on     */
    let head = 0, phase = 'run', phaseT = 0;
    const RUN_SPEED = 0.052;      // path fraction per second
    const RUN_FOR   = 5.2;        // seconds before the window empties
    const DEAD_FOR  = 1.5;        // the gap you would otherwise lose

    /* pointer parallax */
    let px = 0, py = 0, tx = 0, ty = 0;
    addEventListener('pointermove', (e) => {
      tx = (e.clientX / innerWidth - 0.5) * 0.34;
      ty = (e.clientY / innerHeight - 0.5) * 0.22;
    }, { passive: true });

    const resize = () => {
      const w = mount.clientWidth, h = mount.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      mat.uniforms.uSize.value = w < 700 ? 1.3 : 1.7;
    };
    new ResizeObserver(resize).observe(mount);
    resize();

    /* only render when the hero is actually on screen and the tab is awake */
    let onScreen = true;
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { threshold: 0.02 })
      .observe(mount);

    /* theme swap repaints the accent */
    new MutationObserver(() => { mat.uniforms.uAccent.value = readAccent(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      if (!onScreen || document.hidden) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      phaseT += dt;

      if (phase === 'run') {
        head = (head + RUN_SPEED * dt) % 1;
        mat.uniforms.uAlive.value += (1 - mat.uniforms.uAlive.value) * Math.min(dt * 7, 1);
        if (phaseT > RUN_FOR) { phase = 'dead'; phaseT = 0; }
      } else {
        /* head does not move — progress is held in the state file, not in the run */
        mat.uniforms.uAlive.value += (0 - mat.uniforms.uAlive.value) * Math.min(dt * 4, 1);
        if (phaseT > DEAD_FOR) { phase = 'run'; phaseT = 0; }
      }

      mat.uniforms.uHead.value = head;
      mat.uniforms.uTime.value += dt;

      px += (tx - px) * 0.045;
      py += (ty - py) * 0.045;
      points.rotation.y += dt * 0.055;
      points.rotation.x = -0.20 + py;
      points.rotation.z = px * 0.5;

      renderer.render(scene, camera);
    });
  }
}
