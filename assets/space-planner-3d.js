/* Dhatri Play — Interactive 3D Space Planner Engine (Three.js + automatic 2D Blueprint fallback) */
(function (global) {
  'use strict';

  function SpacePlanner3D(container, callbacks) {
    this.container = container;
    this.cb = callbacks || {};
    this.useFallback2D = false;
    this.lengthFt = 40;
    this.widthFt = 30;
    this.unit = 'ft';
    this.surfaceId = 'epdm';
    this.showSafetyZones = true;
    this.showGrid = true;
    this.showKids = false;
    this.showLabels = true;
    this.animateMotion = true;
    this.autoTour = false;
    this.selectedUid = null;
    this.items = []; // [{uid, productId, x, z, rot}]
    this.conflicts = {};
    this.itemMeshes = {}; // uid -> { root, safeZone, animGroup, prod, targetX, targetZ, targetRot, pop }
    this.isDragging = false;
    this.dragTarget = null;
    this.dragOffset = { x: 0, z: 0 };
    this.cameraGoal = null;
    this.hoverUid = null;
    this.disposed = false;
    this._t = 0;

    if (typeof THREE !== 'undefined' && this._checkWebGL()) {
      try {
        this._initThree();
      } catch (e) {
        console.warn('WebGL init failed, switching to 2D Blueprint mode:', e);
        this.useFallback2D = true;
        this._initFallback2D();
      }
    } else {
      this.useFallback2D = true;
      this._initFallback2D();
    }
  }

  SpacePlanner3D.prototype._checkWebGL = function () {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  };

  /* =========================================================
     THREE.JS INITIALIZATION
     ========================================================= */
  SpacePlanner3D.prototype._initThree = function () {
    var w = Math.max(300, this.container.clientWidth);
    var h = Math.max(260, this.container.clientHeight);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xE3EEF8);
    this.scene.fog = new THREE.Fog(0xE3EEF8, 120, 290);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 450);
    this.camera.position.set(42, 34, 48);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (THREE.sRGBEncoding) this.renderer.outputEncoding = THREE.sRGBEncoding;

    this.container.innerHTML = '';
    this.container.appendChild(this.camera ? this.renderer.domElement : document.createElement('div'));

    if (typeof THREE.OrbitControls !== 'undefined') {
      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.08;
      this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
      this.controls.minDistance = 14;
      this.controls.maxDistance = 165;
      this.controls.target.set(0, 2.5, 0);
      var self = this;
      this.controls.addEventListener('start', function () {
        self.cameraGoal = null;
        if (self.autoTour) {
          self.autoTour = false;
          if (self.cb.onTourChange) self.cb.onTourChange(false);
        }
      });
    }

    // Lighting — Crisp architectural daylight
    var hemi = new THREE.HemisphereLight(0xF6FBFF, 0x8BA88E, 0.88);
    hemi.position.set(0, 80, 0);
    this.scene.add(hemi);

    var sun = new THREE.DirectionalLight(0xFFF6E8, 0.92);
    sun.position.set(44, 62, 36);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 200;
    var d = 68;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    var fill = new THREE.DirectionalLight(0xC5E1F8, 0.35);
    fill.position.set(-40, 28, -32);
    this.scene.add(fill);

    // Outer Park Ground Horizon
    var outerGeo = new THREE.CircleGeometry(175, 48);
    var outerMat = new THREE.MeshStandardMaterial({ color: 0xD6E4D2, roughness: 0.96, metalness: 0.0 });
    var outer = new THREE.Mesh(outerGeo, outerMat);
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = -0.18;
    outer.receiveShadow = true;
    this.scene.add(outer);

    // Subtle concentric walkway apron ring
    var apronGeo = new THREE.PlaneGeometry(1000, 1000);
    apronGeo.dispose();

    // Dynamic groups
    this.siteGroup = new THREE.Group();
    this.decorGroup = new THREE.Group();
    this.itemsGroup = new THREE.Group();
    this.kidsGroup = new THREE.Group();
    this.labelGroup = new THREE.Group();
    this.scene.add(this.siteGroup, this.decorGroup, this.itemsGroup, this.kidsGroup, this.labelGroup);

    // Raycasting
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    // Bind events
    this._bindEvents();
    this.rebuildSite();
    this.fitCamera('iso', false);

    // Animation loop
    var lastTime = performance.now();
    var self2 = this;
    function tick(now) {
      if (self2.disposed) return;
      requestAnimationFrame(tick);
      var dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      self2._animate(dt);
      self2.renderer.render(self2.scene, self2.camera);
    }
    requestAnimationFrame(tick);
  };

  SpacePlanner3D.prototype._createSurfaceTexture = function (surfaceId) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');

    if (surfaceId === 'epdm') {
      ctx.fillStyle = '#409E7A';
      ctx.fillRect(0, 0, 512, 512);
      // subtle speckle granules
      for (var i = 0; i < 4200; i++) {
        ctx.fillStyle = i % 5 === 0 ? '#57B892' : (i % 7 === 0 ? '#328264' : '#FFD16630');
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
      }
      // soft subtle wave curves
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(256, 256, 175, 0, Math.PI * 2);
      ctx.stroke();
    } else if (surfaceId === 'grass') {
      ctx.fillStyle = '#68A352';
      ctx.fillRect(0, 0, 512, 512);
      // Lawn mowing stripes
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (var x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 32, 512);
      for (var g = 0; g < 3500; g++) {
        ctx.fillStyle = g % 2 === 0 ? '#5A9145' : '#7CB864';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 4);
      }
    } else if (surfaceId === 'sand') {
      ctx.fillStyle = '#E0C394';
      ctx.fillRect(0, 0, 512, 512);
      for (var s = 0; s < 4500; s++) {
        ctx.fillStyle = s % 3 === 0 ? '#CCA873' : '#EFE0C1';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 2);
      }
    } else {
      // Interlocking safety rubber tiles
      ctx.fillStyle = '#3375A3';
      ctx.fillRect(0, 0, 512, 512);
      var tile = 64;
      for (var r = 0; r < 8; r++) {
        for (var c = 0; c < 8; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#3A7FAE' : '#2E6B96';
          ctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4);
          ctx.strokeStyle = 'rgba(24,59,86,0.22)';
          ctx.lineWidth = 2;
          ctx.strokeRect(c * tile + 1, r * tile + 1, tile - 2, tile - 2);
        }
      }
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(Math.max(1, this.lengthFt / 16), Math.max(1, this.widthFt / 16));
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  };

  SpacePlanner3D.prototype._makeTextSprite = function (text, bgColor, fgColor, scaleH) {
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext('2d');
    canvas.width = 512;
    canvas.height = 112;

    // Rounded pill
    ctx.fillStyle = bgColor || '#183B56';
    var r = 34, x = 24, y = 14, w = 464, h = 84;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.font = 'bold 42px Manrope, Inter, Arial, sans-serif';
    ctx.fillStyle = fgColor || '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 57);

    var tex = new THREE.CanvasTexture(canvas);
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    var sprite = new THREE.Sprite(mat);
    var sh = scaleH || 2.2;
    sprite.scale.set(sh * 4.55, sh, 1);
    return sprite;
  };

  SpacePlanner3D.prototype._clearGroup = function (g) {
    while (g.children.length > 0) {
      var child = g.children[0];
      g.remove(child);
    }
  };

  SpacePlanner3D.prototype.rebuildSite = function () {
    if (this.useFallback2D) { this._drawFallback2D(); return; }
    this._clearGroup(this.siteGroup);
    this._clearGroup(this.decorGroup);
    this._clearGroup(this.labelGroup);

    var L = this.lengthFt;
    var W = this.widthFt;

    // 1. Concrete Walkway Apron around the play surface
    var apron = new THREE.Mesh(
      new THREE.BoxGeometry(L + 4.4, 0.24, W + 4.4),
      new THREE.MeshStandardMaterial({ color: 0xECEFF3, roughness: 0.9 })
    );
    apron.position.y = -0.14;
    apron.receiveShadow = true;
    this.siteGroup.add(apron);

    // 2. Main Play Surface Pad
    var tex = this._createSurfaceTexture(this.surfaceId);
    var pad = new THREE.Mesh(
      new THREE.BoxGeometry(L, 0.26, W),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.02 })
    );
    pad.position.y = -0.11;
    pad.receiveShadow = true;
    pad.name = 'ground-pad';
    this.siteGroup.add(pad);

    // 3. Crisp Low Perimeter Curbing (Navy + Accent corners)
    var curbMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.55 });
    var curbH = 0.55, curbT = 0.48;
    var curbs = [
      { w: L + curbT * 2, d: curbT, x: 0, z: -W / 2 - curbT / 2 },
      { w: L + curbT * 2, d: curbT, x: 0, z: W / 2 + curbT / 2 },
      { w: curbT, d: W, x: -L / 2 - curbT / 2, z: 0 },
      { w: curbT, d: W, x: L / 2 + curbT / 2, z: 0 }
    ];
    curbs.forEach(function (c) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(c.w, curbH, c.d), curbMat);
      m.position.set(c.x, curbH / 2 - 0.1, c.z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.siteGroup.add(m);
    }, this);

    // 4. Corner bollard posts with warm yellow caps
    var postMat = new THREE.MeshStandardMaterial({ color: 0x183B56, roughness: 0.4, metalness: 0.35 });
    var capMat = new THREE.MeshStandardMaterial({ color: 0xF28C28, roughness: 0.35 });
    [[-L / 2 - 0.3, -W / 2 - 0.3], [L / 2 + 0.3, -W / 2 - 0.3], [-L / 2 - 0.3, W / 2 + 0.3], [L / 2 + 0.3, W / 2 + 0.3]].forEach(function (pt) {
      var p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.5, 12), postMat);
      p.position.set(pt[0], 0.65, pt[1]);
      p.castShadow = true;
      this.siteGroup.add(p);
      var cap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), capMat);
      cap.position.set(pt[0], 1.48, pt[1]);
      this.siteGroup.add(cap);
    }, this);

    // 5. Optional crisp measurement grid (2ft increments)
    if (this.showGrid) {
      var gridLines = new THREE.BufferGeometry();
      var verts = [];
      var step = 2;
      for (var gx = -Math.floor(L / 2); gx <= Math.floor(L / 2); gx += step) {
        verts.push(gx, 0.04, -W / 2, gx, 0.04, W / 2);
      }
      for (var gz = -Math.floor(W / 2); gz <= Math.floor(W / 2); gz += step) {
        verts.push(-L / 2, 0.04, gz, L / 2, 0.04, gz);
      }
      gridLines.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      var grid = new THREE.LineSegments(gridLines, new THREE.LineBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.34 }));
      this.siteGroup.add(grid);
    }

    // 6. Dimension Ruler Labels outside perimeter
    var lText = this.unit === 'm' ? (L * 0.3048).toFixed(1) + ' m Length' : L + ' ft Length';
    var wText = this.unit === 'm' ? (W * 0.3048).toFixed(1) + ' m Width' : W + ' ft Width';
    var sLen = this._makeTextSprite(lText, '#183B56', '#FFFFFF', 2.1);
    sLen.position.set(0, 1.4, W / 2 + 3.6);
    var sWid = this._makeTextSprite(wText, '#2F6F9F', '#FFFFFF', 2.1);
    sWid.position.set(L / 2 + 4.4, 1.4, 0);
    this.labelGroup.add(sLen, sWid);

    // 7. Decorative Ruler Lines
    var ruleMat = new THREE.LineBasicMaterial({ color: 0x183B56, transparent: true, opacity: 0.55 });
    var rGeo1 = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-L / 2, 0.15, W / 2 + 2.8),
      new THREE.Vector3(L / 2, 0.15, W / 2 + 2.8)
    ]);
    var rGeo2 = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(L / 2 + 3.0, 0.15, -W / 2),
      new THREE.Vector3(L / 2 + 3.0, 0.15, W / 2)
    ]);
    this.labelGroup.add(new THREE.Line(rGeo1, ruleMat), new THREE.Line(rGeo2, ruleMat));

    // 8. Architectural Trees & Park Benches outside the boundary for realism & scale
    this._addParkDecor(L, W);
    this._rebuildKids();
    this._updateSafetyZones();
  };

  SpacePlanner3D.prototype._addParkDecor = function (L, W) {
    var treeSpots = [
      [-L / 2 - 7.5, -W / 2 - 4],
      [-L / 2 - 8.5, W / 2 - 3],
      [L / 2 + 8, -W / 2 - 5],
      [-L / 3, -W / 2 - 8],
      [L / 3, -W / 2 - 7.5],
      [L / 2 + 9, W / 2 + 5]
    ];
    treeSpots.forEach(function (pt, idx) {
      var t = new THREE.Group();
      var trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.65, 5.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x7A573B, roughness: 0.9 })
      );
      trunk.position.y = 2.6;
      trunk.castShadow = true;
      t.add(trunk);

      var shade = idx % 2 === 0 ? 0x4E8E49 : 0x62A257;
      var foliage1 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 1), new THREE.MeshStandardMaterial({ color: shade, roughness: 0.85 }));
      foliage1.position.set(0, 6.2, 0);
      foliage1.castShadow = true;
      var foliage2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), new THREE.MeshStandardMaterial({ color: 0x74B463, roughness: 0.85 }));
      foliage2.position.set(1.6, 5.4, 1.1);
      foliage2.castShadow = true;
      t.add(foliage1, foliage2);

      var s = 0.85 + (idx % 3) * 0.18;
      t.scale.set(s, s, s);
      t.position.set(pt[0], 0, pt[1]);
      this.decorGroup.add(t);
    }, this);

    // Stylized park bench facing the play area along top edge
    var bench = new THREE.Group();
    var wood = new THREE.MeshStandardMaterial({ color: 0xB87A4B, roughness: 0.75 });
    var iron = new THREE.MeshStandardMaterial({ color: 0x183B56, roughness: 0.4, metalness: 0.5 });
    var seat = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.25, 1.4), wood);
    seat.position.y = 1.45;
    seat.castShadow = true;
    var back = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.3, 0.2), wood);
    back.position.set(0, 2.35, -0.6);
    back.rotation.x = -0.15;
    back.castShadow = true;
    [-2.2, 2.2].forEach(function (bx) {
      var leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.5, 1.2), iron);
      leg.position.set(bx, 0.75, 0);
      leg.castShadow = true;
      bench.add(leg);
    });
    bench.add(seat, back);
    bench.position.set(-L / 6, 0, -W / 2 - 2.3);
    this.decorGroup.add(bench);
  };

  SpacePlanner3D.prototype._rebuildKids = function () {
    this._clearGroup(this.kidsGroup);
    if (!this.showKids) return;

    var colors = [0xF28C28, 0x2F6F9F, 0xE76F51, 0xFFD166];
    var spots = [
      [-this.lengthFt * 0.28, this.widthFt * 0.25],
      [this.lengthFt * 0.26, this.widthFt * 0.28],
      [0, this.widthFt * 0.34]
    ];
    spots.forEach(function (pt, idx) {
      var k = new THREE.Group();
      var shirt = new THREE.MeshStandardMaterial({ color: colors[idx % colors.length], roughness: 0.6 });
      var skin = new THREE.MeshStandardMaterial({ color: 0xE5B88B, roughness: 0.7 });
      var body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.8, 10), shirt);
      body.position.y = 1.6;
      body.castShadow = true;
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 12), skin);
      head.position.y = 2.9;
      head.castShadow = true;
      var legs = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.85, 8), new THREE.MeshStandardMaterial({ color: 0x183B56 }));
      legs.position.y = 0.45;
      k.add(legs, body, head);
      k.position.set(pt[0], 0, pt[1]);
      this.kidsGroup.add(k);
    }, this);
  };

  /* =========================================================
     PROCEDURAL 3D EQUIPMENT MODELS (ALL 7 CATEGORIES!)
     ========================================================= */
  SpacePlanner3D.prototype._mat = function (color, rough, metal) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: rough !== undefined ? rough : 0.45,
      metalness: metal !== undefined ? metal : 0.12
    });
  };

  SpacePlanner3D.prototype._buildEquipmentMesh = function (prod) {
    var root = new THREE.Group();
    var animGroup = new THREE.Group();
    root.add(animGroup);

    var pal = prod.palette || { primary: 0xF28C28, secondary: 0x2F6F9F, accent: 0xFFD166, roof: 0x183B56 };
    var steelMat = this._mat(0xC9D3DC, 0.3, 0.65);
    var pMat = this._mat(pal.primary, 0.38, 0.08);
    var sMat = this._mat(pal.secondary, 0.42, 0.1);
    var aMat = this._mat(pal.accent, 0.4, 0.08);
    var rMat = this._mat(pal.roof, 0.45, 0.1);

    if (prod.categoryKey === 'multi-play') {
      this._buildMultiPlay(animGroup, prod, pMat, sMat, aMat, rMat, steelMat);
    } else if (prod.categoryKey === 'swings') {
      this._buildSwing(animGroup, prod, pMat, sMat, aMat, steelMat);
    } else if (prod.categoryKey === 'slides') {
      this._buildSlide(animGroup, prod, pMat, sMat, aMat, steelMat);
    } else if (prod.categoryKey === 'merry-go-round') {
      this._buildMerryGoRound(animGroup, prod, pMat, sMat, aMat, rMat, steelMat);
    } else if (prod.categoryKey === 'seesaw') {
      this._buildSeeSaw(animGroup, prod, pMat, sMat, aMat, steelMat);
    } else if (prod.categoryKey === 'spring-riders') {
      this._buildSpringRider(animGroup, prod, pMat, sMat, aMat, steelMat);
    } else if (prod.categoryKey === 'climbers') {
      this._buildClimber(animGroup, prod, pMat, sMat, aMat, steelMat);
    }

    // Scale gently if needed so visual footprint matches product w × d accurately
    root.traverse(function (o) {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });

    // Safety Zone Halo Ring on the ground
    var safeGeo = new THREE.PlaneGeometry(prod.safeW, prod.safeD);
    var safeMat = new THREE.MeshBasicMaterial({
      color: 0x1B6E4B,
      transparent: true,
      opacity: 0.13,
      depthWrite: false
    });
    var safeZone = new THREE.Mesh(safeGeo, safeMat);
    safeZone.rotation.x = -Math.PI / 2;
    safeZone.position.y = 0.06;
    safeZone.userData.isZone = true;

    // Dashed border for safety zone
    var borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(prod.safeW, 0.02, prod.safeD));
    var borderMat = new THREE.LineBasicMaterial({ color: 0x1B6E4B, transparent: true, opacity: 0.72 });
    var border = new THREE.LineSegments(borderGeo, borderMat);
    border.position.y = 0.07;
    safeZone.borderLine = border;
    root.add(safeZone, border);

    // Selection indicator ring (shown when clicked)
    var selGeo = new THREE.RingGeometry(Math.max(prod.w, prod.d) * 0.56, Math.max(prod.w, prod.d) * 0.62, 40);
    var selMat = new THREE.MeshBasicMaterial({ color: 0xF28C28, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    var selRing = new THREE.Mesh(selGeo, selMat);
    selRing.rotation.x = -Math.PI / 2;
    selRing.position.y = 0.11;
    selRing.visible = false;
    root.add(selRing);

    return { root: root, animGroup: animGroup, safeZone: safeZone, safeBorder: border, selRing: selRing };
  };

  SpacePlanner3D.prototype._buildTower = function (g, x, z, size, deckH, hasRoof, pMat, sMat, aMat, rMat, steelMat) {
    var half = size / 2 - 0.18;
    var postH = deckH + (hasRoof ? 4.4 : 2.2);
    // 4 Corner posts
    [[-half, -half], [half, -half], [-half, half], [half, half]].forEach(function (pt) {
      var post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, postH, 10), steelMat);
      post.position.set(x + pt[0], postH / 2, z + pt[1]);
      g.add(post);
    });
    // Deck platform
    var deck = new THREE.Mesh(new THREE.BoxGeometry(size, 0.35, size), sMat);
    deck.position.set(x, deckH, z);
    g.add(deck);
    // Front & back safety rails
    var rail = new THREE.Mesh(new THREE.BoxGeometry(size - 0.2, 1.5, 0.16), aMat);
    rail.position.set(x, deckH + 1.1, z - half);
    g.add(rail);
    // Pitched pyramid roof
    if (hasRoof) {
      var roof = new THREE.Mesh(new THREE.ConeGeometry(size * 0.84, 2.5, 4), rMat);
      roof.position.set(x, deckH + 5.2, z);
      roof.rotation.y = Math.PI / 4;
      g.add(roof);
      var finial = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), pMat);
      finial.position.set(x, deckH + 6.5, z);
      g.add(finial);
    }
  };

  SpacePlanner3D.prototype._buildChute = function (g, x, z, deckH, len, dirX, dirZ, mat) {
    var chuteGroup = new THREE.Group();
    var slopeLen = Math.hypot(len, deckH);
    var angle = Math.atan2(deckH, len);
    var bed = new THREE.Mesh(new THREE.BoxGeometry(len * 0 + slopeLen, 0.22, 1.65), mat);
    var sideL = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.65, 0.16), mat);
    sideL.position.set(0, 0.28, 0.78);
    var sideR = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.65, 0.16), mat);
    sideR.position.set(0, 0.28, -0.78);
    chuteGroup.add(bed, sideL, sideR);
    chuteGroup.rotation.z = -angle;
    chuteGroup.position.set(x + dirX * (len / 2), deckH / 2 + 0.1, z + dirZ * (len / 2));
    if (dirX < 0) chuteGroup.rotation.y = Math.PI;
    else if (dirZ > 0) chuteGroup.rotation.y = -Math.PI / 2;
    else if (dirZ < 0) chuteGroup.rotation.y = Math.PI / 2;
    g.add(chuteGroup);
  };

  SpacePlanner3D.prototype._buildMultiPlay = function (g, prod, pMat, sMat, aMat, rMat, steelMat) {
    var v = prod.variant || 'tower-2';
    if (v === 'tower-1') {
      this._buildTower(g, 0, 0, 4.2, 4.2, true, pMat, sMat, aMat, rMat, steelMat);
      this._buildChute(g, 2.0, 0, 4.2, 5.2, 1, 0, pMat);
      // Ladder on left
      for (var s = 0; s < 5; s++) {
        var step = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 1.8), aMat);
        step.position.set(-2.3 - s * 0.45, 0.7 + s * 0.78, 0);
        g.add(step);
      }
      // Small canopy/tunnel accent
      var arch = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 8, 16, Math.PI), pMat);
      arch.position.set(0, 4.3, 2.0);
      g.add(arch);
    } else if (v === 'tower-2') {
      this._buildTower(g, -3.1, 0, 3.8, 4.4, true, pMat, sMat, aMat, rMat, steelMat);
      this._buildTower(g, 3.1, 0, 3.8, 4.0, true, sMat, pMat, aMat, pMat, steelMat);
      // Connecting bridge
      var bridge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.3, 2.0), aMat);
      bridge.position.set(0, 4.2, 0);
      g.add(bridge);
      [-1.0, 1.0].forEach(function (bz) {
        var br = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.2, 0.15), steelMat);
        br.position.set(0, 4.95, bz);
        g.add(br);
      });
      // Dual slides
      this._buildChute(g, -3.1, 1.8, 4.4, 5.0, 0, 1, pMat);
      this._buildChute(g, 4.9, 0, 4.0, 4.6, 1, 0, sMat);
      // Climbing stairs back side
      for (var s2 = 0; s2 < 5; s2++) {
        var st = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.18, 0.65), pMat);
        st.position.set(-3.1, 0.65 + s2 * 0.82, -2.1 - s2 * 0.45);
        g.add(st);
      }
    } else {
      // Grand 3-tower station
      this._buildTower(g, -4.6, -0.8, 3.8, 4.6, true, pMat, sMat, aMat, rMat, steelMat);
      this._buildTower(g, 0, 0.2, 4.0, 4.8, true, aMat, sMat, pMat, pMat, steelMat);
      this._buildTower(g, 4.8, -0.8, 3.8, 4.2, true, sMat, pMat, aMat, rMat, steelMat);
      // Bridges
      var b1 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 2.0), aMat);
      b1.position.set(-2.3, 4.6, -0.3);
      var b2 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 2.0), aMat);
      b2.position.set(2.4, 4.4, -0.3);
      g.add(b1, b2);
      // Two front slides + spiral hint
      this._buildChute(g, -4.6, 1.0, 4.6, 5.2, 0, 1, pMat);
      this._buildChute(g, 4.8, 1.0, 4.2, 4.8, 0, 1, sMat);
      var coil = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.42, 10, 20, Math.PI * 1.4), aMat);
      coil.position.set(0, 2.6, 3.0);
      coil.rotation.x = Math.PI / 2.6;
      g.add(coil);
    }
  };

  SpacePlanner3D.prototype._buildSwing = function (g, prod, pMat, sMat, aMat, steelMat) {
    var v = prod.variant || 'double';
    if (v === 'hex') {
      // Hexagonal multi-swing frame
      var topRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.22, 10, 6), sMat);
      topRing.rotation.x = Math.PI / 2;
      topRing.position.y = 7.4;
      g.add(topRing);
      for (var i = 0; i < 6; i++) {
        var ang = (i / 6) * Math.PI * 2;
        var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 8.2, 8), steelMat);
        leg.position.set(Math.cos(ang) * 4.5, 3.8, Math.sin(ang) * 4.5);
        leg.rotation.z = Math.cos(ang) * 0.14;
        leg.rotation.x = -Math.sin(ang) * 0.14;
        g.add(leg);
        var sw = new THREE.Group();
        sw.position.set(Math.cos(ang + 0.5) * 3.8, 7.4, Math.sin(ang + 0.5) * 3.8);
        sw.userData.swingPhase = i * 1.1;
        var ch1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.4, 6), steelMat);
        ch1.position.set(0, -2.7, -0.45);
        var ch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.4, 6), steelMat);
        ch2.position.set(0, -2.7, 0.45);
        var seat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 1.3), pMat);
        seat.position.y = -5.4;
        sw.add(ch1, ch2, seat);
        g.add(sw);
      }
      return;
    }

    var span = v === 'five' ? 14 : (v === 'triple' || v === 'arc-3' ? 10.5 : 7.5);
    var seats = v === 'five' ? 5 : (v === 'triple' || v === 'arc-3' ? 3 : 2);
    var h = 7.4;

    // Top bar
    var isArc = v.indexOf('arc') !== -1 || v === 'net';
    var topMat = isArc ? sMat : pMat;
    var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, span, 12), topMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = h;
    g.add(bar);

    // A-Frame legs
    [-span / 2 + 0.2, span / 2 - 0.2].forEach(function (lx) {
      [-1, 1].forEach(function (dir) {
        var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, h * 1.08, 10), steelMat);
        leg.position.set(lx, h / 2, dir * 1.15);
        leg.rotation.x = -dir * 0.30;
        g.add(leg);
      });
    });

    // Swinging seats
    var gap = (span - 2.2) / seats;
    for (var s = 0; s < seats; s++) {
      var sx = -span / 2 + 1.1 + gap * (s + 0.5);
      var pivot = new THREE.Group();
      pivot.position.set(sx, h, 0);
      pivot.userData.swingPhase = s * 1.4;
      if (v === 'net' && s === 1) {
        var ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.14, 8, 18), aMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -5.2;
        pivot.add(ring);
        var rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.2, 6), steelMat);
        rope.position.y = -2.6;
        pivot.add(rope);
      } else {
        [-0.55, 0.55].forEach(function (ox) {
          var ch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 5.2, 6), steelMat);
          ch.position.set(ox, -2.6, 0);
          pivot.add(ch);
        });
        var st = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.65), s % 2 === 0 ? aMat : pMat);
        st.position.y = -5.2;
        pivot.add(st);
      }
      g.add(pivot);
    }
  };

  SpacePlanner3D.prototype._buildSlide = function (g, prod, pMat, sMat, aMat, steelMat) {
    var deckH = 4.6;
    // Platform & 4 posts
    var plat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 2.6), sMat);
    plat.position.set(-2.5, deckH, 0);
    g.add(plat);
    [[-3.6, -1.1], [-1.4, -1.1], [-3.6, 1.1], [-1.4, 1.1]].forEach(function (pt) {
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, deckH + 1.8, 8), steelMat);
      leg.position.set(pt[0], (deckH + 1.8) / 2, pt[1]);
      g.add(leg);
    });
    // Ladder steps
    for (var i = 0; i < 6; i++) {
      var step = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 1.6), aMat);
      step.position.set(-3.8 - i * 0.32, 0.7 + i * 0.68, 0);
      g.add(step);
    }

    if (prod.variant === 'spiral') {
      // Spiral chute around pole
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 6.2, 10), steelMat);
      pole.position.set(1.2, 3.1, 1.2);
      g.add(pole);
      for (var k = 0; k < 18; k++) {
        var t = k / 17;
        var a = t * Math.PI * 1.9;
        var seg = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 1.2), pMat);
        seg.position.set(1.2 + Math.cos(a) * 1.5, deckH - t * 4.2, 1.2 + Math.sin(a) * 1.5);
        seg.rotation.y = -a;
        g.add(seg);
      }
      this._buildChute(g, -1.2, -0.4, deckH, 5.2, 1, 0, sMat);
    } else if (prod.variant === 'curve') {
      for (var c = 0; c < 12; c++) {
        var ct = c / 11;
        var seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.26, 1.75), pMat);
        seg2.position.set(-1.1 + ct * 5.8, deckH - ct * 4.25, Math.sin(ct * Math.PI) * 1.1);
        seg2.rotation.z = -0.58;
        seg2.rotation.y = -Math.cos(ct * Math.PI) * 0.35;
        g.add(seg2);
      }
    } else {
      this._buildChute(g, -1.2, 0, deckH, 6.2, 1, 0, pMat);
    }
  };

  SpacePlanner3D.prototype._buildMerryGoRound = function (g, prod, pMat, sMat, aMat, rMat, steelMat) {
    var rad = prod.w * 0.44;
    var spinner = new THREE.Group();
    spinner.userData.isSpinner = true;

    var base = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.35, rad * 0.5, 0.6, 14), steelMat);
    base.position.y = 0.3;
    g.add(base);

    var deck = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.28, 24), pMat);
    deck.position.y = 0.65;
    spinner.add(deck);

    var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 3.0, 12), sMat);
    hub.position.y = 1.9;
    spinner.add(hub);

    var bars = 6;
    for (var i = 0; i < bars; i++) {
      var ang = (i / bars) * Math.PI * 2;
      var rx = Math.cos(ang) * (rad * 0.78);
      var rz = Math.sin(ang) * (rad * 0.78);
      var post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.2, 8), steelMat);
      post.position.set(rx, 1.8, rz);
      spinner.add(post);

      var rail = new THREE.Mesh(new THREE.BoxGeometry(rad * 0.6, 0.12, 0.12), aMat);
      rail.position.set(Math.cos(ang) * (rad * 0.44), 2.8, Math.sin(ang) * (rad * 0.44));
      rail.rotation.y = -ang;
      spinner.add(rail);

      if (prod.variant === 'seated' || prod.variant === 'canopy') {
        var seat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.7), sMat);
        seat.position.set(Math.cos(ang + 0.5) * (rad * 0.65), 1.35, Math.sin(ang + 0.5) * (rad * 0.65));
        seat.rotation.y = -(ang + 0.5);
        spinner.add(seat);
      }
    }

    var ring = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.78, 0.1, 8, 24), aMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.9;
    spinner.add(ring);

    if (prod.variant === 'canopy') {
      var dome = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.9, 1.4, 8), rMat);
      dome.position.y = 3.9;
      spinner.add(dome);
    }
    g.add(spinner);
  };

  SpacePlanner3D.prototype._buildSeeSaw = function (g, prod, pMat, sMat, aMat, steelMat) {
    var rows = prod.variant === 'multi' || prod.variant === 'double' ? [-1.1, 1.1] : [0];
    var fulcrum = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4, rows.length > 1 ? 3.2 : 1.0), steelMat);
    fulcrum.position.y = 0.7;
    g.add(fulcrum);

    rows.forEach(function (rz, idx) {
      var beamGroup = new THREE.Group();
      beamGroup.position.set(0, 1.45, rz);
      beamGroup.userData.rockPhase = idx * Math.PI;
      var beam = new THREE.Mesh(new THREE.BoxGeometry(prod.w * 0.92, 0.22, 0.42), pMat);
      beamGroup.add(beam);
      [-1, 1].forEach(function (dir) {
        var sx = dir * (prod.w * 0.40);
        var seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 0.85), sMat);
        seat.position.set(sx, 0.24, 0);
        var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.75, 8), aMat);
        handle.position.set(dir * (prod.w * 0.29), 0.52, 0);
        beamGroup.add(seat, handle);
        // Tire shock under each end
        var bump = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 12), this._mat(0x263746, 0.85));
        bump.position.set(sx, 0.18, rz);
        g.add(bump);
      }, this);
      g.add(beamGroup);
    }, this);
  };

  SpacePlanner3D.prototype._buildSpringRider = function (g, prod, pMat, sMat, aMat, steelMat) {
    // Base anchor
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.2, 12), steelMat);
    base.position.y = 0.1;
    g.add(base);

    // Helical spring look via stacked torus rings
    for (var i = 0; i < 4; i++) {
      var coil = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16), sMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = 0.35 + i * 0.26;
      g.add(coil);
    }

    var bodyGroup = new THREE.Group();
    bodyGroup.position.y = 1.4;
    bodyGroup.userData.bobPhase = Math.random() * 6;

    var torso = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 0.72), pMat);
    bodyGroup.add(torso);

    if (prod.variant === 'jcb') {
      var cab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.76), sMat);
      cab.position.set(-0.35, 0.75, 0);
      var bucket = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.8), aMat);
      bucket.position.set(1.3, 0.15, 0);
      bucket.rotation.z = -0.35;
      bodyGroup.add(cab, bucket);
    } else {
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 12), pMat);
      head.position.set(0.95, 0.72, 0);
      var beak = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 10), aMat);
      beak.rotation.z = -Math.PI / 2;
      beak.position.set(1.5, 0.65, 0);
      bodyGroup.add(head, beak);
    }

    var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8), steelMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0.45, 0.68, 0);
    bodyGroup.add(handle);
    g.add(bodyGroup);
  };

  SpacePlanner3D.prototype._buildClimber = function (g, prod, pMat, sMat, aMat, steelMat) {
    var v = prod.variant || 'dome';
    if (v === 'dome') {
      var rad = prod.w * 0.45;
      var wire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(rad, 1),
        new THREE.MeshStandardMaterial({ color: prod.palette.primary, wireframe: true })
      );
      wire.position.y = rad * 0.08;
      // Clip bottom half visually by scaling hemisphere
      var geo = new THREE.SphereGeometry(rad, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
      var domeMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: prod.palette.primary, wireframe: true }));
      domeMesh.position.y = 0.1;
      g.add(domeMesh);

      var rim = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.15, 8, 20), sMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.15;
      g.add(rim);
      // Colored node spheres on top
      var nodeTop = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 10), aMat);
      nodeTop.position.y = rad;
      g.add(nodeTop);
      void wire;
    } else if (v === 'pyramid') {
      var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 8.2, 10), steelMat);
      mast.position.y = 4.1;
      g.add(mast);
      var cone = new THREE.Mesh(new THREE.ConeGeometry(prod.w * 0.44, 7.6, 8, 4, true), new THREE.MeshStandardMaterial({ color: prod.palette.secondary, wireframe: true, side: THREE.DoubleSide }));
      cone.position.y = 3.9;
      g.add(cone);
      var cap = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 12), pMat);
      cap.position.y = 8.25;
      g.add(cap);
    } else {
      // Rainbow Arch / Ladder Climber
      for (var i = 0; i < 3; i++) {
        var arch = new THREE.Mesh(
          new THREE.TorusGeometry(3.2, 0.15, 8, 22, Math.PI),
          i === 1 ? pMat : sMat
        );
        arch.position.set(0, 0.2, (i - 1) * 1.4);
        g.add(arch);
      }
      for (var r = 1; r <= 7; r++) {
        var ang = (r / 8) * Math.PI;
        var rung = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 8), aMat);
        rung.rotation.x = Math.PI / 2;
        rung.position.set(Math.cos(ang) * 3.2, 0.2 + Math.sin(ang) * 3.2, 0);
        g.add(rung);
      }
    }
  };

  /* =========================================================
     SYNC ITEMS, CONFLICTS & SELECTION
     ========================================================= */
  SpacePlanner3D.prototype.setState = function (patch) {
    var siteChanged = false;
    if (patch.lengthFt !== undefined && patch.lengthFt !== this.lengthFt) { this.lengthFt = patch.lengthFt; siteChanged = true; }
    if (patch.widthFt !== undefined && patch.widthFt !== this.widthFt) { this.widthFt = patch.widthFt; siteChanged = true; }
    if (patch.unit !== undefined && patch.unit !== this.unit) { this.unit = patch.unit; siteChanged = true; }
    if (patch.surfaceId !== undefined && patch.surfaceId !== this.surfaceId) { this.surfaceId = patch.surfaceId; siteChanged = true; }
    if (patch.showGrid !== undefined && patch.showGrid !== this.showGrid) { this.showGrid = patch.showGrid; siteChanged = true; }
    if (patch.showKids !== undefined && patch.showKids !== this.showKids) { this.showKids = patch.showKids; if (!this.useFallback2D) this._rebuildKids(); }
    if (patch.showSafetyZones !== undefined) { this.showSafetyZones = patch.showSafetyZones; }
    if (patch.showLabels !== undefined) { this.showLabels = patch.showLabels; if (!this.useFallback2D) this.labelGroup.visible = patch.showLabels; }
    if (patch.animateMotion !== undefined) { this.animateMotion = patch.animateMotion; }
    if (patch.selectedUid !== undefined) { this.selectedUid = patch.selectedUid; }
    if (patch.conflicts !== undefined) { this.conflicts = patch.conflicts; }
    if (patch.items !== undefined) { this.items = patch.items; }

    if (this.useFallback2D) {
      this._drawFallback2D();
      return;
    }

    if (siteChanged) this.rebuildSite();
    this._syncItems();
    this._updateSafetyZones();
  };

  SpacePlanner3D.prototype._syncItems = function () {
    var active = {};
    var self = this;

    this.items.forEach(function (it) {
      active[it.uid] = true;
      var prod = DPData.PRODUCTS_MAP[it.productId];
      if (!prod) return;

      var entry = self.itemMeshes[it.uid];
      if (!entry) {
        var built = self._buildEquipmentMesh(prod);
        built.root.userData.uid = it.uid;
        built.root.traverse(function (o) { o.userData.uid = it.uid; });
        built.root.position.set(it.x, 8, it.z); // Drop in from sky with spring bounce!
        built.root.scale.set(0.01, 0.01, 0.01);
        built.root.rotation.y = -(it.rot || 0) * Math.PI / 180;
        self.itemsGroup.add(built.root);
        entry = {
          uid: it.uid,
          prod: prod,
          root: built.root,
          animGroup: built.animGroup,
          safeZone: built.safeZone,
          safeBorder: built.safeBorder,
          selRing: built.selRing,
          targetX: it.x,
          targetZ: it.z,
          targetRot: -(it.rot || 0) * Math.PI / 180,
          pop: 0.01
        };
        self.itemMeshes[it.uid] = entry;
      } else {
        entry.targetX = it.x;
        entry.targetZ = it.z;
        entry.targetRot = -(it.rot || 0) * Math.PI / 180;
      }
      entry.selRing.visible = (self.selectedUid === it.uid);
    });

    // Remove stale meshes
    Object.keys(this.itemMeshes).forEach(function (uid) {
      if (!active[uid]) {
        self.itemsGroup.remove(self.itemMeshes[uid].root);
        delete self.itemMeshes[uid];
      }
    });
  };

  SpacePlanner3D.prototype._updateSafetyZones = function () {
    if (this.useFallback2D) return;
    var self = this;
    Object.keys(this.itemMeshes).forEach(function (uid) {
      var e = self.itemMeshes[uid];
      var conf = self.conflicts[uid] || {};
      var color = 0x1B6E4B;
      var opacity = 0.12;
      if (conf.outOfBounds || conf.overlapBody) {
        color = 0xBA1A1A; opacity = 0.30;
      } else if (conf.overlapSafe) {
        color = 0xF28C28; opacity = 0.24;
      }
      var show = self.showSafetyZones || conf.outOfBounds || conf.overlapBody;
      e.safeZone.visible = show;
      e.safeBorder.visible = show;
      e.safeZone.material.color.setHex(color);
      e.safeZone.material.opacity = opacity;
      e.safeBorder.material.color.setHex(color);
    });
  };

  /* =========================================================
     ANIMATION LOOP
     ========================================================= */
  SpacePlanner3D.prototype._animate = function (dt) {
    this._t += dt;

    // Smooth camera fly-to presets
    if (this.cameraGoal && this.controls) {
      this.camera.position.lerp(this.cameraGoal.pos, Math.min(1, dt * 5.2));
      this.controls.target.lerp(this.cameraGoal.target, Math.min(1, dt * 5.2));
      if (this.camera.position.distanceTo(this.cameraGoal.pos) < 0.25) {
        this.cameraGoal = null;
      }
    }

    // Gentle auto-tour orbit when enabled
    if (this.autoTour && this.controls) {
      var dist = Math.hypot(this.camera.position.x, this.camera.position.z);
      var ang = Math.atan2(this.camera.position.z, this.camera.position.x) + dt * 0.22;
      this.camera.position.x = Math.cos(ang) * dist;
      this.camera.position.z = Math.sin(ang) * dist;
    }

    if (this.controls) this.controls.update();

    // Animate equipment drop-ins, position lerps & playful living motion
    var t = this._t;
    var self = this;
    Object.keys(this.itemMeshes).forEach(function (uid) {
      var e = self.itemMeshes[uid];
      // Pop-in spring scale
      if (e.pop < 1) {
        e.pop = Math.min(1, e.pop + dt * 3.8);
        var s = 1 - Math.pow(1 - e.pop, 3);
        e.root.scale.set(s, s, s);
      }
      // Smooth glide to target position
      if (!(self.isDragging && self.dragTarget === uid)) {
        e.root.position.x += (e.targetX - e.root.position.x) * Math.min(1, dt * 11);
        e.root.position.z += (e.targetZ - e.root.position.z) * Math.min(1, dt * 11);
      }
      e.root.position.y += (0 - e.root.position.y) * Math.min(1, dt * 9);

      // Smooth rotation
      var diff = e.targetRot - e.root.rotation.y;
      e.root.rotation.y += diff * Math.min(1, dt * 10);

      // Playful live micro-animations on moving equipment
      if (self.animateMotion) {
        e.animGroup.traverse(function (o) {
          if (o.userData.swingPhase !== undefined) {
            o.rotation.x = Math.sin(t * 1.9 + o.userData.swingPhase) * 0.14;
          }
          if (o.userData.isSpinner) {
            o.rotation.y += dt * 0.55;
          }
          if (o.userData.rockPhase !== undefined) {
            o.rotation.z = Math.sin(t * 1.8 + o.userData.rockPhase) * 0.11;
          }
          if (o.userData.bobPhase !== undefined) {
            o.rotation.z = Math.sin(t * 2.4 + o.userData.bobPhase) * 0.08;
          }
        });
      }
    });
  };

  /* =========================================================
     CAMERA PRESETS & TOUR
     ========================================================= */
  SpacePlanner3D.prototype.fitCamera = function (preset, smooth) {
    if (this.useFallback2D) { this._drawFallback2D(); return; }
    var span = Math.max(this.lengthFt, this.widthFt);
    var pos;
    if (preset === 'top') {
      pos = new THREE.Vector3(0.01, span * 1.48, 0.01);
    } else if (preset === 'front') {
      pos = new THREE.Vector3(0, span * 0.34, span * 1.38);
    } else if (preset === 'bird') {
      pos = new THREE.Vector3(span * 0.72, span * 1.05, span * 0.92);
    } else {
      // iso / hero
      pos = new THREE.Vector3(span * 0.85, span * 0.66, span * 1.02);
    }
    var target = new THREE.Vector3(0, 1.5, 0);
    if (smooth === false) {
      this.camera.position.copy(pos);
      if (this.controls) this.controls.target.copy(target);
      this.cameraGoal = null;
    } else {
      this.cameraGoal = { pos: pos, target: target };
    }
  };

  SpacePlanner3D.prototype.setAutoTour = function (on) {
    this.autoTour = !!on;
  };

  SpacePlanner3D.prototype.zoomBy = function (factor) {
    if (this.useFallback2D || !this.camera || !this.controls) return;
    this.cameraGoal = null;
    var offset = this.camera.position.clone().sub(this.controls.target);
    var dist = offset.length();
    var nextDist = Math.max(this.controls.minDistance || 14, Math.min(this.controls.maxDistance || 165, dist * factor));
    offset.setLength(nextDist);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  };

  SpacePlanner3D.prototype.setPanMode = function (enabled) {
    if (!this.controls || typeof THREE === 'undefined' || !THREE.MOUSE) return;
    this.panMode = !!enabled;
    this.controls.mouseButtons.LEFT = enabled ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    this.renderer.domElement.style.cursor = enabled ? 'move' : 'default';
  };

  SpacePlanner3D.prototype.resetView = function () {
    this.setAutoTour(false);
    this.setPanMode(false);
    this.fitCamera('iso', true);
  };

  /* =========================================================
     POINTER EVENTS: SELECT, HOVER & DRAG-TO-MOVE IN 3D!
     ========================================================= */
  SpacePlanner3D.prototype._updatePointer = function (ev) {
    var rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  };

  SpacePlanner3D.prototype._pickUid = function () {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    var meshes = [];
    Object.keys(this.itemMeshes).forEach(function (uid) {
      meshes.push(this.itemMeshes[uid].animGroup);
    }, this);
    var hits = this.raycaster.intersectObjects(meshes, true);
    if (hits.length > 0) {
      return hits[0].object.userData.uid || null;
    }
    return null;
  };

  SpacePlanner3D.prototype._bindEvents = function () {
    var self = this;
    var dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      self._updatePointer(ev);
      var uid = self._pickUid();
      if (uid) {
        self.selectedUid = uid;
        self.isDragging = true;
        self.dragTarget = uid;
        if (self.controls) self.controls.enabled = false;
        self.raycaster.setFromCamera(self.pointer, self.camera);
        var pt = new THREE.Vector3();
        self.raycaster.ray.intersectPlane(self.groundPlane, pt);
        var mesh = self.itemMeshes[uid].root;
        self.dragOffset = { x: mesh.position.x - pt.x, z: mesh.position.z - pt.z };
        dom.style.cursor = 'grabbing';
        if (self.cb.onSelect) self.cb.onSelect(uid);
        self._syncItems();
      } else {
        if (self.selectedUid) {
          self.selectedUid = null;
          if (self.cb.onSelect) self.cb.onSelect(null);
          self._syncItems();
        }
      }
    });

    dom.addEventListener('pointermove', function (ev) {
      var local = self._updatePointer(ev);
      if (self.isDragging && self.dragTarget && self.itemMeshes[self.dragTarget]) {
        self.raycaster.setFromCamera(self.pointer, self.camera);
        var pt = new THREE.Vector3();
        if (self.raycaster.ray.intersectPlane(self.groundPlane, pt)) {
          var nx = +(Math.round((pt.x + self.dragOffset.x) * 2) / 2).toFixed(1);
          var nz = +(Math.round((pt.z + self.dragOffset.z) * 2) / 2).toFixed(1);
          // Clamp loosely near plot so item can't fly off screen
          nx = Math.max(-self.lengthFt * 0.65, Math.min(self.lengthFt * 0.65, nx));
          nz = Math.max(-self.widthFt * 0.65, Math.min(self.widthFt * 0.65, nz));
          var entry = self.itemMeshes[self.dragTarget];
          entry.root.position.x = nx;
          entry.root.position.z = nz;
          entry.targetX = nx;
          entry.targetZ = nz;
          if (self.cb.onMoveLive) self.cb.onMoveLive(self.dragTarget, nx, nz);
        }
        if (self.cb.onHover) self.cb.onHover(null, 0, 0);
        return;
      }

      var uid = self._pickUid();
      dom.style.cursor = uid ? 'grab' : 'default';
      if (self.cb.onHover) self.cb.onHover(uid, local.x, local.y);
    });

    window.addEventListener('pointerup', function () {
      if (self.isDragging && self.dragTarget) {
        var uid = self.dragTarget;
        var pos = self.itemMeshes[uid].root.position;
        self.isDragging = false;
        self.dragTarget = null;
        if (self.controls) self.controls.enabled = true;
        dom.style.cursor = 'grab';
        if (self.cb.onMoveEnd) self.cb.onMoveEnd(uid, +pos.x.toFixed(1), +pos.z.toFixed(1));
      }
    });

    this._onResize = function () { self.resize(); };
    window.addEventListener('resize', this._onResize);
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(function () { self.resize(); });
      this._ro.observe(this.container);
    }
  };

  SpacePlanner3D.prototype.resize = function () {
    if (this.useFallback2D) { this._drawFallback2D(); return; }
    var w = Math.max(260, this.container.clientWidth);
    var h = Math.max(240, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  /* =========================================================
     BRANDED PNG SNAPSHOT EXPORT
     ========================================================= */
  SpacePlanner3D.prototype.captureSnapshot = function (metaText) {
    if (this.useFallback2D && this.fallbackCanvas) {
      return this.fallbackCanvas.toDataURL('image/png');
    }
    this.renderer.render(this.scene, this.camera);
    var src = this.renderer.domElement;
    var out = document.createElement('canvas');
    var footerH = 76;
    out.width = src.width;
    out.height = src.height + footerH;
    var ctx = out.getContext('2d');
    ctx.drawImage(src, 0, 0);

    // Branded navy bar
    ctx.fillStyle = '#183B56';
    ctx.fillRect(0, src.height, out.width, footerH);
    ctx.fillStyle = '#F28C28';
    ctx.fillRect(0, src.height, out.width, 4);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold ' + Math.max(18, Math.round(out.width * 0.018)) + 'px Manrope, Arial, sans-serif';
    ctx.fillText('DHATRI PLAY — 3D Custom Space Layout', 28, src.height + 34);

    ctx.fillStyle = '#D2E4F8';
    ctx.font = Math.max(13, Math.round(out.width * 0.012)) + 'px Inter, Arial, sans-serif';
    ctx.fillText(metaText || 'dhatriplay • WhatsApp: +91-7995949717', 28, src.height + 58);

    return out.toDataURL('image/png');
  };

  /* =========================================================
     GRACEFUL 2D ARCHITECTURAL BLUEPRINT FALLBACK
     (in case WebGL/Three.js CDN cannot load offline)
     ========================================================= */
  SpacePlanner3D.prototype._initFallback2D = function () {
    this.container.innerHTML = '';
    var canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    this.container.appendChild(canvas);
    this.fallbackCanvas = canvas;
    this.fbCtx = canvas.getContext('2d');
    this._bindFallbackEvents();
    this._drawFallback2D();
    this._onResize = this._drawFallback2D.bind(this);
    window.addEventListener('resize', this._onResize);
  };

  SpacePlanner3D.prototype._getFbTransform = function () {
    var w = this.fallbackCanvas.width;
    var h = this.fallbackCanvas.height;
    var pad = 64;
    var scale = Math.min((w - pad * 2) / this.lengthFt, (h - pad * 2) / this.widthFt);
    return { cx: w / 2, cy: h / 2, scale: scale };
  };

  SpacePlanner3D.prototype._drawFallback2D = function () {
    if (!this.fallbackCanvas) return;
    var dpr = window.devicePixelRatio || 1;
    var w = Math.max(300, this.container.clientWidth);
    var h = Math.max(260, this.container.clientHeight);
    this.fallbackCanvas.width = w * dpr;
    this.fallbackCanvas.height = h * dpr;
    var ctx = this.fbCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#EAF3FA';
    ctx.fillRect(0, 0, w, h);

    var pad = 54;
    var scale = Math.min((w - pad * 2) / this.lengthFt, (h - pad * 2) / this.widthFt);
    var cx = w / 2, cy = h / 2;
    var pw = this.lengthFt * scale, ph = this.widthFt * scale;

    // Play surface
    var surfColors = { epdm: '#409E7A', grass: '#68A352', sand: '#E0C394', rubber: '#3375A3' };
    ctx.fillStyle = surfColors[this.surfaceId] || '#409E7A';
    ctx.fillRect(cx - pw / 2, cy - ph / 2, pw, ph);
    ctx.strokeStyle = '#183B56';
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - pw / 2, cy - ph / 2, pw, ph);

    // Dimensions text
    ctx.fillStyle = '#183B56';
    ctx.font = 'bold 13px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.lengthFt + ' ft Length', cx, cy + ph / 2 + 24);
    ctx.fillText(this.widthFt + ' ft', cx + pw / 2 + 26, cy);

    // Items
    var self = this;
    this.items.forEach(function (it) {
      var p = DPData.PRODUCTS_MAP[it.productId];
      if (!p) return;
      var box = DPData.getItemBox(it, false);
      var sbox = DPData.getItemBox(it, true);
      var conf = self.conflicts[it.uid] || {};
      var col = (conf.outOfBounds || conf.overlapBody) ? '#BA1A1A' : (conf.overlapSafe ? '#F28C28' : '#1B6E4B');

      if (self.showSafetyZones) {
        ctx.fillStyle = col + '28';
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.fillRect(cx + sbox.minX * scale, cy + sbox.minZ * scale, sbox.w * scale, sbox.d * scale);
        ctx.strokeRect(cx + sbox.minX * scale, cy + sbox.minZ * scale, sbox.w * scale, sbox.d * scale);
        ctx.setLineDash([]);
      }

      ctx.fillStyle = '#' + p.palette.primary.toString(16).padStart(6, '0');
      ctx.fillRect(cx + box.minX * scale, cy + box.minZ * scale, box.w * scale, box.d * scale);
      ctx.strokeStyle = self.selectedUid === it.uid ? '#F28C28' : '#183B56';
      ctx.lineWidth = self.selectedUid === it.uid ? 3 : 1.5;
      ctx.strokeRect(cx + box.minX * scale, cy + box.minZ * scale, box.w * scale, box.d * scale);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.title.split(' ').slice(0, 2).join(' '), cx + it.x * scale, cy + it.z * scale);
    });
  };

  SpacePlanner3D.prototype._bindFallbackEvents = function () {
    var self = this;
    this.fallbackCanvas.addEventListener('pointerdown', function (ev) {
      var rect = self.fallbackCanvas.getBoundingClientRect();
      var pad = 54;
      var scale = Math.min((rect.width - pad * 2) / self.lengthFt, (rect.height - pad * 2) / self.widthFt);
      var x = (ev.clientX - rect.left - rect.width / 2) / scale;
      var z = (ev.clientY - rect.top - rect.height / 2) / scale;
      var found = null;
      self.items.forEach(function (it) {
        var b = DPData.getItemBox(it, false);
        if (b && x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) found = it.uid;
      });
      self.selectedUid = found;
      if (self.cb.onSelect) self.cb.onSelect(found);
      self._drawFallback2D();
    });
  };

  SpacePlanner3D.prototype.dispose = function () {
    this.disposed = true;
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    if (this._ro) this._ro.disconnect();
    if (this.renderer && this.renderer.dispose) this.renderer.dispose();
  };

  global.SpacePlanner3D = SpacePlanner3D;
})(window);
