// L'arche en volume (Three.js, servi par le site) : le point la trace, la porte s'ouvre sur l'image, et l'on y entre en défilant.
// Plus bas dans la page, la même arche revient et l'on plonge dans le point citron.
export function createArche(T, canvas, pictures) {
  const FOV = 24, D = 16, TAN = Math.tan((FOV * Math.PI) / 360), HV = 2 * D * TAN, SIZE = 3.12;
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const settle = (t) => 1 - Math.pow(1 - t, 3);
  const inout = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const mix = (a, b, t) => a + (b - a) * t;
  const CITRON = 0xd6f465, C = [214 / 255, 244 / 255, 101 / 255], BG = [17 / 255, 20 / 255, 24 / 255];

  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setClearColor(0, 0);
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.2;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, 0.01, 60);

  // Un petit studio : la lumière vient de grands panneaux, pas de points.
  const studio = new T.Scene();
  studio.background = new T.Color(0x07090b);
  const panel = (w, h, x, y, z, color, power) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  panel(10, 3, 0, 7, 3, 0xffffff, 6);
  panel(1.6, 9, -7, 1, 3, 0xffffff, 4.4);
  panel(1.2, 7, 7, 0, 1, CITRON, 2.4);
  panel(8, 1.2, 0, -6, 4, 0xbfd0e0, 1);
  const pm = new T.PMREMGenerator(r);
  scene.environment = pm.fromScene(studio, 0.02).texture;
  const key = new T.DirectionalLight(0xffffff, 1.3);
  key.position.set(-3, 5, 7);
  scene.add(key);

  const rootG = new T.Group();
  scene.add(rootG);
  // Le tracé exact du logo : M166,390 L166,276 A76,76 L318,276 L318,390.
  const pt = (x, y) => new T.Vector3((x - 260) / 100, (265 - y) / 100, 0);
  const pts = [];
  for (let i = 0; i <= 12; i++) pts.push(pt(166, 390 - (114 * i) / 12));
  for (let i = 1; i < 48; i++) { const a = Math.PI - (Math.PI * i) / 48; pts.push(pt(242 + 76 * Math.cos(a), 276 - 76 * Math.sin(a))); }
  for (let i = 0; i <= 12; i++) pts.push(pt(318, 276 + (114 * i) / 12));
  const curve = new T.CatmullRomCurve3(pts, false, 'centripetal');
  const ceramic = new T.MeshPhysicalMaterial({ color: 0xeeefe9, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.16, envMapIntensity: 1 });
  const tube = new T.Mesh(new T.TubeGeometry(curve, 260, 0.29, 48, false), ceramic);
  const fullCount = tube.geometry.index.count;
  const capGeo = new T.SphereGeometry(0.29, 48, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); // la moitié du bas seulement : l'autre se battait avec le tube
  const capA = new T.Mesh(capGeo, ceramic), capB = new T.Mesh(capGeo, ceramic);
  capA.position.copy(pt(166, 390)); capB.position.copy(pt(318, 390));
  rootG.add(tube, capA, capB);

  // Le point : ses couleurs sont écrites telles quelles, pour finir exactement sur le citron de la page.
  const dotPos = pt(338, 160), footEnd = pt(318, 390);
  const lin = { value: 0 };
  const dotMat = new T.ShaderMaterial({
    uniforms: { uFlat: { value: 0 }, uC: { value: new T.Vector3(...C) }, uLin: lin }, toneMapped: false,
    vertexShader: 'varying vec3 vN;varying vec3 vV;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform float uFlat;uniform float uLin;uniform vec3 uC;varying vec3 vN;varying vec3 vV;void main(){vec3 c=uC;vec3 n=normalize(vN);vec3 v=normalize(vV);float f=pow(1.-max(dot(n,v),0.),2.2);vec3 h=normalize(normalize(vec3(-.5,.8,.7))+v);float s=pow(max(dot(n,h),0.),70.);vec3 o=mix(c,c*.56,f*.8)+vec3(.3)*s+vec3(.05)*max(n.y,0.);o=mix(o,c,uFlat);if(uLin>.5)o=pow(o,vec3(2.2));gl_FragColor=vec4(o,1.);}',
  });
  const dot = new T.Mesh(new T.SphereGeometry(0.31, 64, 48), dotMat);
  const ring = new T.Mesh(new T.TorusGeometry(0.5, 0.011, 16, 160), new T.MeshBasicMaterial({ color: CITRON, transparent: true, opacity: 0.5, toneMapped: false }));
  ring.position.copy(dotPos);
  const glow = new T.PointLight(CITRON, 0, 4, 1.6);
  glow.position.copy(dotPos).add(new T.Vector3(-0.1, -0.1, 0.5));
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const cx = cv.getContext('2d'), grad = cx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(214,244,101,.5)'); grad.addColorStop(0.34, 'rgba(214,244,101,.18)'); grad.addColorStop(1, 'rgba(214,244,101,0)');
  cx.fillStyle = grad; cx.fillRect(0, 0, 256, 256);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false }));
  halo.scale.set(2.3, 2.3, 1);
  halo.position.copy(dotPos).add(new T.Vector3(0, 0, -0.32));
  rootG.add(dot, ring, glow, halo);

  // La porte : le vide de l'arche. L'image y est posée dans l'écran, pas sur un panneau : en avançant, elle ne se déforme jamais.
  const FLOOR = 417, HALF = 49; // 27 autour de chaque pied : l'image épouse son arrondi jusqu'au sol
  const shape = new T.Shape(), footA = pt(166, 390), footB = pt(318, 390), p0 = pt(166, FLOOR), top = pt(242, 276);
  shape.moveTo(p0.x, p0.y); shape.absarc(footA.x, footA.y, 0.27, -Math.PI / 2, 0, false); shape.lineTo(top.x - HALF / 100, top.y);
  shape.absarc(top.x, top.y, HALF / 100, Math.PI, 0, true);
  shape.lineTo(top.x + HALF / 100, footB.y); shape.absarc(footB.x, footB.y, 0.27, Math.PI, Math.PI * 1.5, false); shape.closePath();
  const blank = new T.DataTexture(new Uint8Array([17, 20, 24, 255]), 1, 1);
  blank.needsUpdate = true;
  const doorU = {
    uA: { value: blank }, uB: { value: blank }, uMix: { value: 0 }, uRa: { value: new T.Vector4(0, 0, 1, 1) }, uRb: { value: new T.Vector4(0, 0, 1, 1) },
    uOpen: { value: 0 }, uShade: { value: 1 }, uScale: { value: 1 }, uFlip: { value: 0 }, uFloor: { value: 0 }, uFade: { value: 0 }, uLin: lin, uCx: { value: top.x }, uCy: { value: p0.y },
  };
  const door = new T.Mesh(new T.ShapeGeometry(shape, 48), new T.ShaderMaterial({
    uniforms: doorU, toneMapped: false, side: T.DoubleSide,
    vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D uA,uB;uniform vec4 uRa,uRb;uniform float uMix,uOpen,uShade,uScale,uFlip,uFloor,uFade,uLin,uCx,uCy;varying vec2 vP;
      void main(){vec2 f=gl_FragCoord.xy*uScale;if(uFlip>.5)f.y=2.*uFloor-f.y;
      vec3 a=texture2D(uA,(f-uRa.xy)/uRa.zw).rgb,b=texture2D(uB,(f-uRb.xy)/uRb.zw).rgb;vec3 c=mix(a,b,uMix);
      float x=abs(vP.x-uCx)/.47;float o=smoothstep(0.,.35,uOpen*1.4-x);
      float edge=smoothstep(1.02,.62,x);c*=mix(1.,.5+.5*edge,uShade);
      float foot=smoothstep(0.,.55,vP.y-uCy);c*=mix(1.,.72+.28*foot,uShade);
      c=mix(vec3(.03,.035,.042),c,o)+c*(1.-abs(2.*o-1.))*.5*step(.001,uOpen)*uShade;
      c=mix(c,mix(vec3(.0667,.0784,.0941),c,smoothstep(0.,.62,vP.y-uCy)),uFade);
      if(uLin>.5)c=pow(c,vec3(2.2));gl_FragColor=vec4(c,1.);}`,
  }));
  door.position.z = -0.01;
  rootG.add(door);
  const spill = new T.PointLight(0xffffff, 0, 4.4, 1.3);
  spill.position.copy(pt(242, 330)).add(new T.Vector3(0, 0, -0.06));
  rootG.add(spill);

  // La salle : le reflet du sol poli et la lumière de l'image qui sort par la porte.
  const mir = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: T.HalfFloatType });
  const roomU = { uMir: { value: mir.texture }, uRes: { value: new T.Vector2(1, 1) }, uFloor: { value: 0 }, uDoor: { value: new T.Vector3(0.5, 0.05, 0.3) }, uTint: { value: new T.Vector3(1, 0.5, 0.2) }, uOn: { value: 0 }, uMirOn: { value: 1 }, uBg: { value: new T.Vector3(...BG) } };
  const room = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: roomU, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D uMir;uniform vec2 uRes;uniform float uFloor,uOn,uMirOn;uniform vec3 uDoor,uTint,uBg;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;vec2 d=vec2((uv.x-uDoor.x)*asp,uv.y-uFloor);vec3 c=uBg;
      float w=dot((d-vec2(0.,uDoor.z*.5))*vec2(1.,.8),(d-vec2(0.,uDoor.z*.5))*vec2(1.,.8));
      c+=uTint*uOn*(.17*exp(-w*7.)+.05*exp(-w*1.6))*smoothstep(-.02,.06,d.y);
      if(d.y<0.){float t=clamp(-d.y/max(min(uFloor,.17),.001),0.,1.);
        if(uMirOn>.5){vec3 s=vec3(0.);float R=mix(.0015,.02,sqrt(t));for(int i=0;i<16;i++){float a=float(i)*2.39996;float q=sqrt((float(i)+.5)/16.)*R;vec4 m=texture2D(uMir,uv+vec2(cos(a)/asp,sin(a)*1.7)*q);s+=m.rgb*m.a;}s/=16.;s=pow(s/(s*.55+.72),vec3(1./2.2));c+=s*.52*pow(1.-t,1.7);}
        float W=uDoor.y*asp+(-d.y)*.85;c+=uTint*uOn*.62*exp(-pow(abs(d.x)/W,2.)*1.5)*exp(d.y*7.5)*pow(1.-t,1.2);}
      c+=(hash(gl_FragCoord.xy)-.5)/170.;gl_FragColor=vec4(c,1.);}`,
  }));
  room.renderOrder = -10;
  room.frustumCulled = false;
  scene.add(room);

  // Les images derrière la porte
  const loader = new T.TextureLoader();
  const pics = pictures.map((p) => ({ ...p, tex: null, tint3: new T.Vector3(...p.tint.map((v) => v / 255)) }));
  const load = (i) => new Promise((ok) => {
    if (pics[i].tex) return ok();
    loader.load(pics[i].src, (t) => { t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; pics[i].tex = t; ok(); }, undefined, ok);
  });

  let W = 1, H = 1, dpr = 1, slot = { x: 0, y: 0, s: 1 }, mode = 'hero';
  let z = 0, k = 0, zt = 0, hide = 0, time = 0, t0 = 0, live = false, last = 0;
  let px = 0, py = 0, tx = 0, ty = 0, frames = 0, spent = 0, prev = 0, low = false;
  let cur = 0, next = -1, m = 0, since = 0, openT = -1, intro = 0;
  const v = new T.Vector3(), w = new T.Vector3(), tint = new T.Vector3(), white = new T.Color();

  function size() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    dpr = Math.min(devicePixelRatio || 1, low ? 1 : 2);
    r.setPixelRatio(dpr); r.setSize(W, H, false);
    mir.setSize(Math.max(2, Math.round((W * dpr) / 3)), Math.max(2, Math.round((H * dpr) / 3)));
    cam.aspect = W / H; cam.updateProjectionMatrix();
    roomU.uRes.value.set(W * dpr, H * dpr);
  }
  const project = (x, y) => { v.copy(pt(x, y)); rootG.localToWorld(v); v.project(cam); return [((v.x + 1) / 2) * W, ((v.y + 1) / 2) * H]; };
  // Où tombe l'image, en pixels depuis le bas : cadrée sur son sujet dans la porte, puis plein écran.
  function place(pic, out, cxp, floorY, doorH) {
    const cover = Math.max(H, (W * 941) / 1672) * 1.002, h0 = Math.min(doorH * 1.14, cover);
    const t = seg(h0, restH, cover), e = t * t * (3 - 2 * t), iw = (h0 * 1672) / 941;
    const fx = mix(pic.fx, W < H ? 0.82 : 0.5, e);
    let x = mix(cxp, W / 2, e) - fx * iw, y = mix(floorY - doorH * 0.05, H / 2 - h0 / 2, e);
    if (W < H && e > 0) x = mix(x, Math.min(0, Math.max(W - iw, W / 2 - 0.82 * iw)), e);
    out.set(x * dpr, y * dpr, iw * dpr, h0 * dpr);
  }
  let restH = 1;

  function paintHero() {
    const u = HV / H, d = intro, run = d / 0.6;
    // le point trace l'arche d'un pied à l'autre, puis saute à sa place
    tube.geometry.setDrawRange(0, Math.floor((fullCount * Math.min(1, run)) / 3) * 3);
    capA.visible = d > 0; capB.visible = run >= 1;
    const jump = seg(d, 0.6, 0.86), grow = settle(seg(d, 0.8, 1));
    if (run < 1) { curve.getPointAt(clamp(run), dot.position); dot.scale.setScalar(1.02); }
    else {
      const e = inout(jump);
      dot.position.lerpVectors(footEnd, dotPos, e);
      dot.position.x += Math.sin(e * Math.PI) * 0.75; dot.position.z = Math.sin(e * Math.PI) * 0.5;
      dot.scale.setScalar(1);
    }
    ring.scale.setScalar(Math.max(0.0001, grow));
    ring.rotation.set(0.42 + Math.sin(time * 0.5) * 0.12, 0.34 + Math.cos(time * 0.4) * 0.12, 0);
    halo.material.opacity = grow * (1 - seg(z, 0.2, 0.7));
    glow.intensity = 5 * grow;
    px += (tx - px) * 0.05; py += (ty - py) * 0.05;
    const e = inout(z), calm = 1 - settle(Math.min(1, z * 1.6));
    rootG.scale.setScalar(slot.s * u);
    rootG.position.set((slot.x - W / 2) * u, -(slot.y - H / 2) * u, 0);
    rootG.rotation.set(0, (-0.3 + Math.sin(time * 0.42) * 0.07 + px * 0.16) * calm, 0);
    const s = slot.s * u, tanx = TAN * cam.aspect;
    const end = Math.min((0.47 * s * 0.88) / tanx, (0.93 * s * 0.9) / TAN);
    rootG.updateMatrixWorld(true);
    w.copy(pt(242, 326)); rootG.localToWorld(w);
    const f = settle(Math.min(1, e * 1.25));
    cam.position.set(w.x * f + px * 0.12 * calm, w.y * f + py * -0.06 * calm, D * Math.pow(end / D, e));
    cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(true);

    const [cxp, fl] = project(242, FLOOR), [, tp] = project(242, 229), [ex] = project(242 + 47, 330), doorH = Math.max(1, tp - fl);
    if (z <= 0) restH = Math.min(doorH * 1.14, Math.max(H, (W * 941) / 1672) - 1);
    const A = pics[cur], B = pics[next < 0 ? cur : next];
    place(A, doorU.uRa.value, cxp, fl, doorH); place(B, doorU.uRb.value, cxp, fl, doorH);
    doorU.uA.value = A.tex || blank; doorU.uB.value = B.tex || blank; doorU.uMix.value = m * m * (3 - 2 * m);
    doorU.uOpen.value = settle(openT < 0 ? 0 : seg(time, openT, openT + 1.5));
    doorU.uShade.value = 1 - seg(e, 0.25, 0.8);
    doorU.uFade.value = seg(e, 0.05, 0.3) * (1 - seg(e, 0.82, 0.97));
    tint.lerpVectors(A.tint3, B.tint3, doorU.uMix.value);
    white.setRGB(tint.x, tint.y, tint.z, T.SRGBColorSpace);
    spill.color.copy(white); spill.intensity = 5.5 * doorU.uOpen.value * (0.96 + Math.sin(time * 1.7) * 0.04);
    roomU.uTint.value.copy(tint);
    roomU.uOn.value = doorU.uOpen.value * (1 - seg(e, 0.1, 0.62));
    roomU.uFloor.value = fl / H; roomU.uDoor.value.set(cxp / W, Math.abs(ex - cxp) / W, doorH / H);
    const mirror = !low && e < 0.5;
    roomU.uMirOn.value = mirror ? 1 : 0;
    if (mirror) {
      room.visible = false; lin.value = 1; doorU.uFlip.value = 1; doorU.uScale.value = 3; doorU.uFloor.value = fl * dpr;
      const y = rootG.position.y, sc = rootG.scale.y;
      v.copy(pt(242, FLOOR)); rootG.localToWorld(v);
      rootG.position.y = 2 * v.y - y; rootG.scale.y = -sc;
      r.setRenderTarget(mir); r.clear(); r.render(scene, cam); r.setRenderTarget(null);
      rootG.position.y = y; rootG.scale.y = sc; rootG.updateMatrixWorld(true);
      lin.value = 0; doorU.uFlip.value = 0; doorU.uScale.value = 1;
    }
    room.visible = true; door.visible = true;
    r.render(scene, cam);
  }

  function paintDive() {
    const u = HV / H, s = (Math.min(H * 0.5, W * 0.72) * u) / SIZE, e = settle(k);
    room.visible = false; door.visible = false; spill.intensity = 0; glow.intensity = 5;
    tube.geometry.setDrawRange(0, fullCount); capA.visible = capB.visible = true;
    dot.position.copy(dotPos); dot.scale.setScalar(1); ring.scale.setScalar(1);
    ring.rotation.set(0.42, 0.34, 0);
    rootG.position.set(0, 0, 0); rootG.scale.setScalar(s * (0.84 + e * 0.16)); rootG.rotation.set(0.04, -0.95 + e * 0.8, 0);
    rootG.updateMatrixWorld(true);
    w.copy(dotPos); rootG.localToWorld(w);
    const dist = D * Math.pow((0.31 * s * 1.3) / D, zt), f = settle(Math.min(1, zt * 1.5));
    cam.position.set(w.x * f, w.y * f, w.z * f + dist); cam.lookAt(w.x * f, w.y * f, w.z * f);
    dotMat.uniforms.uFlat.value = seg(zt, 0.72, 0.96);
    halo.material.opacity = 1 - seg(zt, 0, 0.5);
    r.render(scene, cam);
    dotMat.uniforms.uFlat.value = 0;
  }

  function tick(now) {
    if (!live || !canvas.isConnected) return;
    if (!t0) t0 = now;
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now; time += dt;
    intro = Math.min(1, intro + dt / 1.5);
    if (intro >= 0.9 && openT < 0 && pics[0].tex) openT = time;
    // Au repos, la porte change d'image ; dès que l'on avance, elle revient à celle où l'on va entrer.
    if (z > 0.2 && (cur !== 0 || next > 0) && pics[0].tex) { cur = 0; next = -1; m = 0; since = time; } // un saut brutal : tout de suite la bonne
    if (openT >= 0) {
      if (next < 0) {
        const want = z > 0.004 ? 0 : time - since > 5.4 && time - openT > 4 ? (cur + 1) % pics.length : cur;
        if (want !== cur) { if (pics[want].tex) { next = want; m = 0; } else { load(want); since = time - 4.6; } }
        else if (z > 0.004) since = time;
      } else {
        m = Math.min(1, m + dt / (z > 0.2 ? 0.12 : z > 0.004 ? 0.28 : 1.3));
        if (m >= 1) { cur = next; next = -1; m = 0; since = time; }
      }
    }
    paintHero();
    // Sur un appareil qui peine, on allège plutôt que de saccader.
    if (prev && !low && intro >= 1) { spent += now - prev; if (++frames === 60) { if (spent / 60 > 25) { low = true; size(); } frames = 0; spent = 0; } }
    prev = now;
    requestAnimationFrame(tick);
  }
  function sync() {
    const hero = mode === 'hero' && z < 1, dive = mode === 'dive' && k > 0 && hide < 1;
    canvas.style.opacity = hero ? 1 : dive ? k * (1 - hide) : 0;
    canvas.style.visibility = hero || dive ? 'visible' : 'hidden';
    if (hero && !live) { live = true; last = prev = 0; requestAnimationFrame(tick); }
    if (!hero) live = false;
    if (dive) paintDive();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) live = false; else sync(); });
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  size();
  return {
    // Les programmes de la carte graphique se préparent sans figer la page, pour l'écran puis pour le reflet.
    ready: Promise.all([load(0), Promise.race([(async () => {
      await r.compileAsync(scene, cam);
      r.setRenderTarget(mir); const p = r.compileAsync(scene, cam); r.setRenderTarget(null); await p;
    })().catch(() => {}), new Promise((ok) => setTimeout(ok, 4000))])]),
    hero(pin, zoom) { if (canvas.parentNode !== pin) pin.prepend(canvas); mode = 'hero'; z = zoom; sync(); },
    dive(pin, a, b, c) { if (canvas.parentNode !== pin) pin.prepend(canvas); mode = 'dive'; k = a; zt = b; hide = c; sync(); },
    off() { if (mode === 'off') return; mode = 'off'; sync(); },
    layout(x, y, w2, h2) { size(); slot = { x: x + w2 / 2, y: y + h2 / 2, s: Math.min(w2, h2) / SIZE }; if (mode === 'dive') sync(); },
  };
}
