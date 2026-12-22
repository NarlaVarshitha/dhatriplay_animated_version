/* Dhatri Play — Real Product Catalogue (83 SKUs), Space Presets, Layout Packing Engine & Quote Builder */
(function (global) {
  'use strict';

  var WHATSAPP_NUMBER = '917995949717';
  var SALES_EMAIL = 'dhatri.salesdept@gmail.com';

  // Exact 8 B2B Space Categories from the Dhatri Play site
  var SPACES = [
    {
      id: 'schools',
      label: 'Schools & Educational',
      shortLabel: 'Schools',
      icon: 'school',
      desc: 'Primary schools, CBSE/ICSE campuses & preschools',
      defaultL: 50,
      defaultW: 35,
      defaultAge: 'all',
      defaultSurface: 'epdm',
      defaultFocus: 'high-capacity',
      preferredCats: ['multi-play', 'swings', 'slides', 'climbers', 'seesaw', 'merry-go-round', 'spring-riders'],
      pageLink: '../spaces_schools_educational_institutions_desktop/code.html'
    },
    {
      id: 'apartments',
      label: 'Apartments & Communities',
      shortLabel: 'Apartments',
      icon: 'apartment',
      desc: 'Gated societies, central lawns & podium play zones',
      defaultL: 40,
      defaultW: 30,
      defaultAge: 'all',
      defaultSurface: 'epdm',
      defaultFocus: 'balanced',
      preferredCats: ['multi-play', 'swings', 'slides', 'seesaw', 'spring-riders', 'merry-go-round', 'climbers'],
      pageLink: '../spaces_apartments_residential_communities_desktop/code.html'
    },
    {
      id: 'builders',
      label: 'Builders & Developers',
      shortLabel: 'Builders',
      icon: 'domain',
      desc: 'Multi-phase townships & flagship amenity parks',
      defaultL: 60,
      defaultW: 40,
      defaultAge: 'all',
      defaultSurface: 'epdm',
      defaultFocus: 'balanced',
      preferredCats: ['multi-play', 'swings', 'climbers', 'slides', 'merry-go-round', 'seesaw', 'spring-riders'],
      pageLink: '../spaces_builders_real_estate_developers_desktop/code.html'
    },
    {
      id: 'corporate',
      label: 'Corporate & Campuses',
      shortLabel: 'Corporate',
      icon: 'business_center',
      desc: 'IT parks, daycare zones & family recreation courts',
      defaultL: 35,
      defaultW: 25,
      defaultAge: 'young',
      defaultSurface: 'rubber',
      defaultFocus: 'safety-open',
      preferredCats: ['multi-play', 'swings', 'spring-riders', 'seesaw', 'slides'],
      pageLink: '../spaces_corporate_business_spaces_desktop/code.html'
    },
    {
      id: 'government',
      label: 'Government & Public Parks',
      shortLabel: 'Public Parks',
      icon: 'park',
      desc: 'Municipal parks, HMDA/smart-city green zones',
      defaultL: 70,
      defaultW: 45,
      defaultAge: 'all',
      defaultSurface: 'grass',
      defaultFocus: 'high-capacity',
      preferredCats: ['multi-play', 'swings', 'merry-go-round', 'seesaw', 'climbers', 'slides', 'spring-riders'],
      pageLink: '../spaces_government_public_projects_desktop/code.html'
    },
    {
      id: 'resorts',
      label: 'Hotels & Resorts',
      shortLabel: 'Resorts',
      icon: 'villa',
      desc: 'Hospitality lawns, clubhouses & entertainment zones',
      defaultL: 45,
      defaultW: 32,
      defaultAge: 'all',
      defaultSurface: 'grass',
      defaultFocus: 'safety-open',
      preferredCats: ['multi-play', 'swings', 'slides', 'spring-riders', 'merry-go-round', 'seesaw'],
      pageLink: '../spaces_hotels_resorts_entertainment_desktop/code.html'
    },
    {
      id: 'sports',
      label: 'Sports & Fitness',
      shortLabel: 'Sports',
      icon: 'fitness_center',
      desc: 'Activity zones, climbing courts & youth academies',
      defaultL: 48,
      defaultW: 32,
      defaultAge: 'junior',
      defaultSurface: 'rubber',
      defaultFocus: 'active-climb',
      preferredCats: ['climbers', 'swings', 'multi-play', 'slides', 'seesaw', 'merry-go-round'],
      pageLink: '../spaces_sports_fitness_facilities_desktop/code.html'
    },
    {
      id: 'villas',
      label: 'Individual Homes & Villas',
      shortLabel: 'Villas',
      icon: 'home',
      desc: 'Private backyards, villa lawns & farmhouse gardens',
      defaultL: 24,
      defaultW: 18,
      defaultAge: 'young',
      defaultSurface: 'grass',
      defaultFocus: 'safety-open',
      preferredCats: ['slides', 'swings', 'spring-riders', 'seesaw', 'multi-play'],
      pageLink: '../spaces_individual_homes_villas_desktop/code.html'
    }
  ];

  var SURFACES = [
    { id: 'epdm', label: 'EPDM Safety Turf', desc: 'Cushioned wet-pour rubber', swatch: '#3B9E75', secondary: '#E9C46A' },
    { id: 'grass', label: 'Natural Grass', desc: 'Landscaped lawn base', swatch: '#5F9E4A', secondary: '#4C8539' },
    { id: 'sand', label: 'Sand / Bark Mulch', desc: 'Soft natural play bed', swatch: '#DEC090', secondary: '#C9A874' },
    { id: 'rubber', label: 'Rubber Tiles', desc: 'Interlocking safety mats', swatch: '#2E6F9E', secondary: '#D9772B' }
  ];

  var AGE_GROUPS = [
    { id: 'toddler', label: 'Toddlers (2–5 yrs)', min: 2, max: 5 },
    { id: 'young', label: 'Early Kids (3–8 yrs)', min: 3, max: 8 },
    { id: 'junior', label: 'Juniors (6–14 yrs)', min: 6, max: 14 },
    { id: 'all', label: 'All Ages (2–14 yrs)', min: 2, max: 14 }
  ];

  var PLAY_FOCUSES = [
    { id: 'balanced', label: 'Balanced All-Round', icon: 'dashboard', desc: 'Hero station + swings + motion mix' },
    { id: 'high-capacity', label: 'High-Capacity Group', icon: 'groups', desc: 'Fits maximum kids simultaneously' },
    { id: 'safety-open', label: 'Open Safety-First', icon: 'verified_user', desc: 'Extra wide walkways & fall zones' },
    { id: 'active-climb', label: 'Active Climb & Motion', icon: 'terrain', desc: 'Climbers, multi-swings & slides' }
  ];

  var CATEGORIES = [
    { key: 'recommended', label: 'Recommended' },
    { key: 'all', label: 'All (83)' },
    { key: 'multi-play', label: 'Play Stations (26)' },
    { key: 'swings', label: 'Swings (9)' },
    { key: 'slides', label: 'Slides (12)' },
    { key: 'merry-go-round', label: 'Merry Go Rounds (9)' },
    { key: 'seesaw', label: 'See Saws (9)' },
    { key: 'spring-riders', label: 'Spring Riders (9)' },
    { key: 'climbers', label: 'Climbers (9)' }
  ];

  // Curated color palettes matching Dhatri Play's playful professional aesthetic
  var PALETTES = [
    { primary: 0xF28C28, secondary: 0x2F6F9F, accent: 0xFFD166, roof: 0x183B56 },
    { primary: 0x2F6F9F, secondary: 0xF28C28, accent: 0x4ECDC4, roof: 0xE76F51 },
    { primary: 0x2A9D8F, secondary: 0xFFD166, accent: 0xF28C28, roof: 0x264653 },
    { primary: 0xE76F51, secondary: 0x2F6F9F, accent: 0xFFD166, roof: 0x2A9D8F },
    { primary: 0x457B9D, secondary: 0xF4A261, accent: 0xE9C46A, roof: 0x1D3557 },
    { primary: 0x52B788, secondary: 0xF28C28, accent: 0xFFD166, roof: 0x1B4332 }
  ];

  // Helper to build all 83 REAL products from Dhatri Play's catalogue
  var PRODUCTS = [];
  var PRODUCTS_MAP = {};

  function addProduct(item) {
    item.footprintArea = +(item.w * item.d).toFixed(1);
    item.safeW = +(item.w + item.clearance * 2).toFixed(1);
    item.safeD = +(item.d + item.clearance * 2).toFixed(1);
    item.safeArea = +(item.safeW * item.safeD).toFixed(1);
    PRODUCTS.push(item);
    PRODUCTS_MAP[item.id] = item;
  }

  // 1) Multi-Activity Play Stations (26 real SKUs: maps-01 .. maps-26)
  for (var i = 1; i <= 26; i++) {
    var pad = i < 10 ? '0' + i : '' + i;
    var tier = i % 3; // vary compact / medium / grand towers
    var w = tier === 1 ? 14 : (tier === 2 ? 17 : 20);
    var d = tier === 1 ? 10 : (tier === 2 ? 12 : 14);
    var h = tier === 1 ? 10.5 : (tier === 2 ? 11.5 : 12.5);
    var cap = tier === 1 ? 10 : (tier === 2 ? 15 : 22);
    var towers = tier === 1 ? 1 : (tier === 2 ? 2 : 3);
    addProduct({
      id: 'maps-' + pad,
      title: 'Multi-Activity Play Station ' + i,
      category: 'Multi-Activity Play Station',
      categoryKey: 'multi-play',
      img: '../assets/products/dp-maps-' + pad + '.jpg',
      desc: 'Modular multi-tower play station with slides, bridges, climbing and activity panels.',
      age: '3–12 Years',
      minAge: 3, maxAge: 12,
      w: w, d: d, h: h, clearance: 2.5,
      capacity: cap,
      variant: towers === 1 ? 'tower-1' : (towers === 2 ? 'tower-2' : 'tower-3'),
      palette: PALETTES[(i - 1) % PALETTES.length],
      spaces: tier === 1
        ? ['apartments', 'corporate', 'resorts', 'villas', 'schools', 'builders']
        : ['schools', 'apartments', 'builders', 'government', 'resorts', 'sports']
    });
  }

  // 2) Swings (9 real SKUs)
  var swingSpecs = [
    ['sw-01', '3 in 1 Swing', 13, 6.5, 8.5, 5, 'triple'],
    ['sw-02', '2 in 1 Swing', 9.5, 6.5, 8.0, 3, 'double'],
    ['sw-03', '5 in 1 Swing', 18, 7.0, 8.5, 7, 'five'],
    ['sw-04', 'Double Swing', 9.5, 6.0, 8.0, 2, 'double'],
    ['sw-05', 'Double Arc Swing', 10.5, 6.5, 8.5, 2, 'arc-2'],
    ['sw-06', 'Hexagonal Swing', 13, 13, 9.0, 6, 'hex'],
    ['sw-07', 'Triple Swing', 13, 6.0, 8.5, 3, 'triple'],
    ['sw-08', 'Triple Arc Swing', 14, 6.5, 8.5, 3, 'arc-3'],
    ['sw-09', 'Net Arc Swing', 11, 7.5, 8.5, 4, 'net']
  ];
  swingSpecs.forEach(function (s, idx) {
    addProduct({
      id: s[0], title: s[1],
      category: 'Swings', categoryKey: 'swings',
      img: '../assets/products/dp-' + s[0] + '.jpg',
      desc: 'Heavy-duty steel-frame swing set built for continuous public and institutional use.',
      age: '3–14 Years', minAge: 3, maxAge: 14,
      w: s[2], d: s[3], h: s[4], clearance: 2.5,
      capacity: s[5], variant: s[6],
      palette: PALETTES[(idx + 1) % PALETTES.length],
      spaces: ['schools', 'apartments', 'builders', 'corporate', 'government', 'resorts', 'sports', 'villas']
    });
  });

  // 3) Slides (12 real SKUs)
  var slideSpecs = [
    ['sl-01', 'Curve Slide 1', 11, 5.5, 7.5, 'curve'],
    ['sl-02', 'Curve Slide 2', 11.5, 5.5, 8.0, 'curve'],
    ['sl-03', 'Curve Slide 3', 12, 6.0, 8.2, 'curve'],
    ['sl-04', 'Curve Slide 4', 12, 6.0, 8.5, 'curve'],
    ['sl-05', 'Slide 1', 10, 4.0, 7.0, 'straight'],
    ['sl-06', 'Slide 2', 10.5, 4.0, 7.5, 'straight'],
    ['sl-07', 'Slide 3', 11, 4.5, 8.0, 'straight'],
    ['sl-08', 'Slide 4', 11.5, 4.5, 8.5, 'straight'],
    ['sl-09', 'Straight & Spiral Slide 1', 13, 8.0, 9.0, 'spiral'],
    ['sl-10', 'Straight & Spiral Slide 2', 13.5, 8.5, 9.5, 'spiral'],
    ['sl-11', 'Straight & Spiral Slide 3', 14, 8.5, 9.8, 'spiral'],
    ['sl-12', 'Straight & Spiral Slide 4', 14.5, 9.0, 10.0, 'spiral']
  ];
  slideSpecs.forEach(function (s, idx) {
    addProduct({
      id: s[0], title: s[1],
      category: 'Slides', categoryKey: 'slides',
      img: '../assets/products/dp-' + s[0] + '.jpg',
      desc: 'Freestanding slide with sturdy platform and smooth, UV-stabilised plastic run.',
      age: '3–12 Years', minAge: 3, maxAge: 12,
      w: s[2], d: s[3], h: s[4], clearance: 2.0,
      capacity: s[5] === 'spiral' ? 4 : 2, variant: s[5],
      palette: PALETTES[(idx + 2) % PALETTES.length],
      spaces: ['schools', 'apartments', 'builders', 'corporate', 'government', 'resorts', 'sports', 'villas']
    });
  });

  // 4) Merry Go Rounds (9 real SKUs)
  for (var m = 1; m <= 9; m++) {
    var mp = '0' + m;
    var diam = m % 3 === 1 ? 6.5 : (m % 3 === 2 ? 7.5 : 8.5);
    addProduct({
      id: 'mgr-' + mp,
      title: 'Merry Go Round ' + m,
      category: 'Merry Go Round', categoryKey: 'merry-go-round',
      img: '../assets/products/dp-mgr-' + mp + '.jpg',
      desc: 'Rotating play unit with safe handrails and seating for group play.',
      age: '3–12 Years', minAge: 3, maxAge: 12,
      w: diam, d: diam, h: 3.6, clearance: 2.0,
      capacity: m % 3 === 0 ? 8 : 6,
      variant: m % 3 === 0 ? 'canopy' : (m % 2 === 0 ? 'seated' : 'platform'),
      palette: PALETTES[(m + 3) % PALETTES.length],
      spaces: ['schools', 'apartments', 'builders', 'government', 'resorts', 'sports']
    });
  }

  // 5) See Saws (9 real SKUs)
  var seesawSpecs = [
    ['ss-01', 'Single See Saw 1', 8.5, 2.5, 3.0, 2, 'single'],
    ['ss-02', 'Single See Saw 2', 9.0, 2.5, 3.0, 2, 'single'],
    ['ss-03', 'Single See Saw 3', 9.0, 2.8, 3.2, 2, 'single'],
    ['ss-04', 'Multi Seater See Saw 1', 10.0, 4.5, 3.2, 4, 'multi'],
    ['ss-05', 'Multi Seater See Saw 2', 10.5, 4.8, 3.4, 4, 'multi'],
    ['ss-06', 'Multi Seater See Saw 3', 11.0, 5.0, 3.4, 6, 'multi'],
    ['ss-07', 'Animal See Saw 1', 8.5, 3.0, 3.2, 2, 'animal'],
    ['ss-08', 'Double See Saw', 9.5, 5.0, 3.2, 4, 'double'],
    ['ss-09', 'Animal See Saw 2', 8.5, 3.0, 3.2, 2, 'animal']
  ];
  seesawSpecs.forEach(function (s, idx) {
    addProduct({
      id: s[0], title: s[1],
      category: 'See Saw', categoryKey: 'seesaw',
      img: '../assets/products/dp-' + s[0] + '.jpg',
      desc: 'Balanced see-saw with comfortable seats, grips and foot rests.',
      age: '3–10 Years', minAge: 3, maxAge: 10,
      w: s[2], d: s[3], h: s[4], clearance: 1.8,
      capacity: s[5], variant: s[6],
      palette: PALETTES[idx % PALETTES.length],
      spaces: ['schools', 'apartments', 'builders', 'corporate', 'government', 'resorts', 'villas']
    });
  });

  // 6) Spring Riders (9 real SKUs)
  var riderSpecs = [
    ['sr-01', 'JCB Rider', 0xFFD166, 'jcb'],
    ['sr-02', 'Puppy Rider', 0xE76F51, 'animal'],
    ['sr-03', 'Frog Rider', 0x2A9D8F, 'animal'],
    ['sr-04', 'Sea Horse Rider', 0x2F6F9F, 'animal'],
    ['sr-05', 'Goat Rider', 0xF4A261, 'animal'],
    ['sr-06', 'Horse Rider', 0xC87D4B, 'animal'],
    ['sr-07', 'Kitty Rider', 0xF28C28, 'animal'],
    ['sr-08', 'Fish Rider', 0x38A3A5, 'animal'],
    ['sr-09', 'Duck Rider', 0xFFD166, 'bird']
  ];
  riderSpecs.forEach(function (r) {
    addProduct({
      id: r[0], title: r[1],
      category: 'Spring Rider', categoryKey: 'spring-riders',
      img: '../assets/products/dp-' + r[0] + '.jpg',
      desc: 'Spring-mounted rocking rider in bright, child-safe moulded plastic.',
      age: '2–8 Years', minAge: 2, maxAge: 8,
      w: 3.2, d: 2.2, h: 3.0, clearance: 1.4,
      capacity: 1, variant: r[3],
      palette: { primary: r[2], secondary: 0x183B56, accent: 0xF28C28, roof: r[2] },
      spaces: ['schools', 'apartments', 'builders', 'corporate', 'government', 'resorts', 'villas']
    });
  });

  // 7) Climbers (9 real SKUs)
  var climberVariants = ['dome', 'arch', 'pyramid', 'ladder', 'dome', 'arch', 'pyramid', 'web', 'dome'];
  for (var c = 1; c <= 9; c++) {
    var cp = '0' + c;
    var cv = climberVariants[c - 1];
    var cw = cv === 'dome' || cv === 'pyramid' ? 9.5 : (cv === 'web' ? 10.5 : 8.5);
    var cd = cv === 'dome' || cv === 'pyramid' ? 9.5 : (cv === 'web' ? 8.0 : 5.0);
    addProduct({
      id: 'cl-' + cp,
      title: 'Climber ' + c,
      category: 'Climber', categoryKey: 'climbers',
      img: '../assets/products/dp-cl-' + cp + '.jpg',
      desc: 'Climbing frame that builds strength, balance and coordination.',
      age: '4–14 Years', minAge: 4, maxAge: 14,
      w: cw, d: cd, h: cv === 'pyramid' ? 8.5 : 7.0, clearance: 2.0,
      capacity: cv === 'dome' || cv === 'pyramid' ? 8 : 5,
      variant: cv,
      palette: PALETTES[(c + 4) % PALETTES.length],
      spaces: ['schools', 'apartments', 'builders', 'government', 'sports', 'resorts']
    });
  }

  // Compute effective axis-aligned bounding dimensions after rotation (0, 90, 180, 270 or arbitrary deg)
  function getRotatedBounds(w, d, rotDeg) {
    var rad = ((rotDeg || 0) * Math.PI) / 180;
    var cos = Math.abs(Math.cos(rad));
    var sin = Math.abs(Math.sin(rad));
    return {
      w: +(w * cos + d * sin).toFixed(2),
      d: +(w * sin + d * cos).toFixed(2)
    };
  }

  function getItemBox(item, useSafety) {
    var p = PRODUCTS_MAP[item.productId];
    if (!p) return null;
    var rawW = useSafety ? p.safeW : p.w;
    var rawD = useSafety ? p.safeD : p.d;
    var b = getRotatedBounds(rawW, rawD, item.rot || 0);
    return {
      minX: item.x - b.w / 2,
      maxX: item.x + b.w / 2,
      minZ: item.z - b.d / 2,
      maxZ: item.z + b.d / 2,
      w: b.w,
      d: b.d
    };
  }

  function boxesOverlap(a, b, gap) {
    gap = gap || 0;
    return !(
      a.maxX + gap <= b.minX ||
      a.minX >= b.maxX + gap ||
      a.maxZ + gap <= b.minZ ||
      a.minZ >= b.maxZ + gap
    );
  }

  function isInsideBounds(box, L, W, margin) {
    margin = margin || 0;
    var halfL = L / 2 - margin;
    var halfW = W / 2 - margin;
    return box.minX >= -halfL && box.maxX <= halfL && box.minZ >= -halfW && box.maxZ <= halfW;
  }

  // Analyze complete layout metrics & collisions
  function analyzeLayout(placedItems, L, W) {
    var siteArea = L * W;
    var footprintArea = 0;
    var safetyArea = 0;
    var totalCapacity = 0;
    var conflicts = {}; // uid -> { outOfBounds, overlapSafe, overlapBody }

    placedItems.forEach(function (it) {
      var p = PRODUCTS_MAP[it.productId];
      if (!p) return;
      footprintArea += p.footprintArea;
      safetyArea += p.safeArea;
      totalCapacity += p.capacity;
      conflicts[it.uid] = { outOfBounds: false, overlapSafe: false, overlapBody: false };
    });

    for (var i = 0; i < placedItems.length; i++) {
      var a = placedItems[i];
      var aBody = getItemBox(a, false);
      var aSafe = getItemBox(a, true);
      if (!aBody || !aSafe) continue;

      if (!isInsideBounds(aBody, L, W, 0.3)) {
        conflicts[a.uid].outOfBounds = true;
      } else if (!isInsideBounds(aSafe, L, W, 0)) {
        conflicts[a.uid].overlapSafe = true;
      }

      for (var j = i + 1; j < placedItems.length; j++) {
        var b = placedItems[j];
        var bBody = getItemBox(b, false);
        var bSafe = getItemBox(b, true);
        if (!bBody || !bSafe) continue;

        if (boxesOverlap(aBody, bBody, 0.1)) {
          conflicts[a.uid].overlapBody = true;
          conflicts[b.uid].overlapBody = true;
        } else if (boxesOverlap(aSafe, bSafe, 0)) {
          conflicts[a.uid].overlapSafe = true;
          conflicts[b.uid].overlapSafe = true;
        }
      }
    }

    var safePct = siteArea > 0 ? Math.round((safetyArea / siteArea) * 100) : 0;
    var rawPct = siteArea > 0 ? Math.round((footprintArea / siteArea) * 100) : 0;
    var freeArea = Math.max(0, Math.round(siteArea - footprintArea));
    var hasHardConflict = Object.keys(conflicts).some(function (k) {
      return conflicts[k].outOfBounds || conflicts[k].overlapBody;
    });
    var hasSoftConflict = Object.keys(conflicts).some(function (k) {
      return conflicts[k].overlapSafe;
    });

    var status = 'comfortable';
    var statusLabel = 'Comfortable Fit';
    if (hasHardConflict || safePct > 100) {
      status = 'overfit';
      statusLabel = 'Overfitted / Congested';
    } else if (safePct >= 82 || hasSoftConflict) {
      status = 'congested';
      statusLabel = 'Tight / Congested';
    } else if (safePct >= 58) {
      status = 'optimal';
      statusLabel = 'Optimal Fit';
    }

    return {
      siteArea: Math.round(siteArea),
      footprintArea: Math.round(footprintArea),
      safetyArea: Math.round(safetyArea),
      freeArea: freeArea,
      safePct: safePct,
      rawPct: rawPct,
      totalCapacity: totalCapacity,
      conflicts: conflicts,
      hasHardConflict: hasHardConflict,
      hasSoftConflict: hasSoftConflict,
      status: status,
      statusLabel: statusLabel
    };
  }

  // Find a free (x, z, rot) slot for a product inside (L, W)
  function findBestSlot(product, existingItems, L, W, useSafety) {
    var margin = useSafety ? 0.5 : 0.4;
    var rots = [0, 90];
    var step = 1.0;

    // Prioritize visually balanced center-out or tidy grid positions
    var best = null;
    var bestScore = Infinity;

    for (var ri = 0; ri < rots.length; ri++) {
      var rot = rots[ri];
      var b = getRotatedBounds(useSafety ? product.safeW : product.w, useSafety ? product.safeD : product.d, rot);
      if (b.w + margin * 2 > L || b.d + margin * 2 > W) continue;

      var minX = -L / 2 + b.w / 2 + margin;
      var maxX = L / 2 - b.w / 2 - margin;
      var minZ = -W / 2 + b.d / 2 + margin;
      var maxZ = W / 2 - b.d / 2 - margin;

      for (var z = minZ; z <= maxZ + 0.01; z += step) {
        for (var x = minX; x <= maxX + 0.01; x += step) {
          var cand = {
            minX: x - b.w / 2, maxX: x + b.w / 2,
            minZ: z - b.d / 2, maxZ: z + b.d / 2
          };
          var clash = false;
          for (var k = 0; k < existingItems.length; k++) {
            var eb = getItemBox(existingItems[k], useSafety);
            if (eb && boxesOverlap(cand, eb, useSafety ? 0 : 0.6)) {
              clash = true;
              break;
            }
          }
          if (!clash) {
            // Architectural zoning: anchor hero stations toward rear-center for clear front play sightlines;
            // pack remaining equipment tightly along neat grid rows to maximize usable space without blocking
            var isHero = product.categoryKey === 'multi-play';
            var score;
            if (existingItems.length === 0 && isHero) {
              score = Math.abs(x) * 0.45 + Math.abs(z + W * 0.14) * 0.65;
            } else {
              // Prefer filling rows cleanly from back-left to front-right so large items fit together smoothly
              score = (z - minZ) * 0.55 + (x - minX) * 0.32 + (rot === 90 ? 0.35 : 0);
            }
            if (score < bestScore) {
              bestScore = score;
              best = { x: +x.toFixed(1), z: +z.toFixed(1), rot: rot };
            }
          }
        }
      }
    }
    return best;
  }

  // Test adding a product and return clean / tight / overfit verdict + smart resize recommendation
  function evaluateAddition(product, existingItems, L, W) {
    var current = analyzeLayout(existingItems, L, W);
    var safeSlot = findBestSlot(product, existingItems, L, W, true);
    var projectedSafePct = Math.round(((current.safetyArea + product.safeArea) / (L * W)) * 100);

    // Suggest minimum expanded dimensions that comfortably fit the new item
    var neededArea = Math.ceil((current.safetyArea + product.safeArea) * 1.18);
    var aspect = Math.max(1.15, Math.min(1.65, L / W));
    var recL = Math.max(L, Math.ceil(Math.sqrt(neededArea * aspect) / 2) * 2, Math.ceil(product.safeW + 4));
    var recW = Math.max(W, Math.ceil(Math.sqrt(neededArea / aspect) / 2) * 2, Math.ceil(product.safeD + 4));

    // Find a smaller real product in the same category as compact alternative
    var alt = PRODUCTS
      .filter(function (p) { return p.categoryKey === product.categoryKey && p.safeArea < product.safeArea; })
      .sort(function (a, b) { return a.safeArea - b.safeArea; })[0] || null;

    if (safeSlot && projectedSafePct <= 84) {
      return { verdict: 'ok', slot: safeSlot, projectedSafePct: projectedSafePct, current: current };
    }

    if (safeSlot && projectedSafePct > 84) {
      return {
        verdict: 'congested',
        slot: safeSlot,
        projectedSafePct: projectedSafePct,
        reason: 'Adding ' + product.title + ' raises safety-zone coverage to ' + projectedSafePct + '%, leaving reduced walkway space for children and supervisors.',
        suggestedL: recL,
        suggestedW: recW,
        alternative: alt,
        current: current
      };
    }

    // Doesn't fit with full safety clearance — try tighter footprint fit
    var tightSlot = findBestSlot(product, existingItems, L, W, false);
    if (tightSlot) {
      return {
        verdict: 'congested-tight',
        slot: tightSlot,
        projectedSafePct: projectedSafePct,
        reason: 'Full safety clearance for ' + product.title + ' (approx. ' + product.safeW + ' × ' + product.safeD + ' ft) overlaps nearby equipment or edges in your ' + L + ' × ' + W + ' ft space.',
        suggestedL: recL,
        suggestedW: recW,
        alternative: alt,
        current: current
      };
    }

    return {
      verdict: 'overfit',
      slot: null,
      projectedSafePct: projectedSafePct,
      reason: product.title + ' (approx. ' + product.w + ' × ' + product.d + ' ft, ' + product.safeW + ' × ' + product.safeD + ' ft with safety zone) cannot physically fit inside your remaining ' + L + ' × ' + W + ' ft space without overlapping existing units.',
      suggestedL: recL,
      suggestedW: recW,
      alternative: alt,
      current: current
    };
  }

  // Auto-arrange all placed items cleanly (largest first for optimal packing!)
  function autoArrange(placedItems, L, W) {
    var sorted = placedItems.slice().sort(function (a, b) {
      var pa = PRODUCTS_MAP[a.productId], pb = PRODUCTS_MAP[b.productId];
      return (pb ? pb.safeArea : 0) - (pa ? pa.safeArea : 0);
    });
    var result = [];
    sorted.forEach(function (item) {
      var p = PRODUCTS_MAP[item.productId];
      if (!p) return;
      var slot = findBestSlot(p, result, L, W, true) || findBestSlot(p, result, L, W, false);
      if (slot) {
        result.push({ uid: item.uid, productId: item.productId, x: slot.x, z: slot.z, rot: slot.rot });
      } else {
        result.push({ uid: item.uid, productId: item.productId, x: item.x, z: item.z, rot: item.rot });
      }
    });
    return result;
  }

  // Generate 3 distinct, intelligent, collision-free 3D layout suggestions
  var uidCounter = 1;
  function nextUid() { return 'item-' + (uidCounter++); }

  function pickProduct(catKey, preferredIdx, maxW, maxD) {
    var pool = PRODUCTS.filter(function (p) {
      return p.categoryKey === catKey && p.safeW <= maxW && p.safeD <= maxD;
    });
    if (!pool.length) {
      pool = PRODUCTS.filter(function (p) {
        return p.categoryKey === catKey && p.w <= maxW && p.d <= maxD;
      });
    }
    if (!pool.length) return null;
    return pool[preferredIdx % pool.length];
  }

  function buildPresetItems(queue, L, W, targetSafePct, useSafetyFirst) {
    var placed = [];
    var totalArea = L * W;
    var usedSafe = 0;

    for (var i = 0; i < queue.length; i++) {
      var p = queue[i];
      if (!p) continue;
      if ((usedSafe + p.safeArea) / totalArea * 100 > targetSafePct && placed.length >= 2) {
        continue;
      }
      var slot = findBestSlot(p, placed, L, W, useSafetyFirst);
      if (!slot && !useSafetyFirst) {
        slot = findBestSlot(p, placed, L, W, false);
      }
      if (slot) {
        placed.push({ uid: nextUid(), productId: p.id, x: slot.x, z: slot.z, rot: slot.rot });
        usedSafe += p.safeArea;
      }
    }
    return placed;
  }

  function generateLayouts(opts) {
    var L = opts.lengthFt;
    var W = opts.widthFt;
    var space = SPACES.find(function (s) { return s.id === opts.spaceId; }) || SPACES[0];
    var age = opts.ageId || 'all';
    var focus = opts.focusId || space.defaultFocus;
    var maxDimW = Math.max(L, W);
    var minDimD = Math.min(L, W);

    // Choose age-appropriate curated candidate pools (real Dhatri Play SKUs!)
    var isToddler = age === 'toddler' || age === 'young';
    var isJunior = age === 'junior';
    var isCompact = (L * W) <= 550;

    // Preset A: Balanced Signature
    var qA = isCompact ? [
      pickProduct('slides', 4, maxDimW, minDimD),
      pickProduct('swings', 1, maxDimW, minDimD),
      pickProduct('seesaw', 0, maxDimW, minDimD),
      pickProduct('spring-riders', 8, maxDimW, minDimD),
      pickProduct('spring-riders', 1, maxDimW, minDimD)
    ] : [
      pickProduct('multi-play', L >= 50 ? 17 : 6, maxDimW, minDimD),
      pickProduct('swings', L >= 45 ? 6 : 3, maxDimW, minDimD),
      pickProduct('slides', isToddler ? 4 : 1, maxDimW, minDimD),
      pickProduct('merry-go-round', 2, maxDimW, minDimD),
      pickProduct('seesaw', isToddler ? 6 : 7, maxDimW, minDimD),
      pickProduct('climbers', 0, maxDimW, minDimD),
      pickProduct('spring-riders', 8, maxDimW, minDimD),
      pickProduct('spring-riders', 1, maxDimW, minDimD),
      pickProduct('spring-riders', 0, maxDimW, minDimD)
    ];

    // Preset B: High-Engagement Active
    var qB = isCompact ? [
      pickProduct('multi-play', 0, maxDimW, minDimD),
      pickProduct('spring-riders', 8, maxDimW, minDimD),
      pickProduct('spring-riders', 1, maxDimW, minDimD),
      pickProduct('spring-riders', 2, maxDimW, minDimD)
    ] : (isJunior ? [
      pickProduct('multi-play', 1, maxDimW, minDimD),
      pickProduct('climbers', 1, maxDimW, minDimD),
      pickProduct('swings', 0, maxDimW, minDimD),
      pickProduct('slides', 0, maxDimW, minDimD),
      pickProduct('climbers', 3, maxDimW, minDimD),
      pickProduct('merry-go-round', 0, maxDimW, minDimD),
      pickProduct('seesaw', 0, maxDimW, minDimD),
      pickProduct('spring-riders', 0, maxDimW, minDimD),
      pickProduct('spring-riders', 5, maxDimW, minDimD)
    ] : [
      pickProduct('multi-play', 11, maxDimW, minDimD),
      pickProduct('swings', 2, maxDimW, minDimD),
      pickProduct('climbers', 0, maxDimW, minDimD),
      pickProduct('merry-go-round', 8, maxDimW, minDimD),
      pickProduct('seesaw', 3, maxDimW, minDimD),
      pickProduct('slides', 9, maxDimW, minDimD),
      pickProduct('climbers', 3, maxDimW, minDimD),
      pickProduct('spring-riders', 2, maxDimW, minDimD),
      pickProduct('spring-riders', 5, maxDimW, minDimD)
    ]);

    // Preset C: Open Safety-First
    var qC = isCompact ? [
      pickProduct('slides', 4, maxDimW, minDimD),
      pickProduct('seesaw', 6, maxDimW, minDimD),
      pickProduct('spring-riders', 8, maxDimW, minDimD),
      pickProduct('spring-riders', 1, maxDimW, minDimD)
    ] : [
      pickProduct('multi-play', 0, maxDimW, minDimD),
      pickProduct('swings', 1, maxDimW, minDimD),
      pickProduct('slides', 0, maxDimW, minDimD),
      pickProduct('spring-riders', 8, maxDimW, minDimD),
      pickProduct('spring-riders', 1, maxDimW, minDimD),
      pickProduct('seesaw', 0, maxDimW, minDimD),
      pickProduct('merry-go-round', 0, maxDimW, minDimD)
    ];

    // Put preferred focus layout first with Recommended badge
    var defs = [
      {
        id: 'balanced',
        name: 'Balanced Signature',
        tagline: 'Ideal mix for ' + space.shortLabel.toLowerCase() + ' — centered hero play station with swings & motion units.',
        badge: focus === 'balanced' ? 'Best Match' : 'Popular',
        accent: '#F28C28',
        items: buildPresetItems(qA, L, W, 78, true)
      },
      {
        id: 'active',
        name: 'High-Capacity Active',
        tagline: 'Maximizes group play capacity with climbers, multi-swings & spiral slides.',
        badge: (focus === 'high-capacity' || focus === 'active-climb') ? 'Best Match' : 'High Footfall',
        accent: '#2F6F9F',
        items: buildPresetItems(qB, L, W, 83, true)
      },
      {
        id: 'safety-open',
        name: 'Open Safety-First',
        tagline: 'Generous walkways, clear sightlines & lower density for younger children.',
        badge: focus === 'safety-open' ? 'Best Match' : 'Extra Clearance',
        accent: '#1B6E4B',
        items: buildPresetItems(qC, L, W, 62, true)
      }
    ];

    // Ensure even very compact plots (e.g. 20×15) still get useful suggested items
    defs.forEach(function (d) {
      if (d.items.length === 0) {
        var fallback = [
          pickProduct('slides', 4, maxDimW, minDimD),
          pickProduct('spring-riders', 8, maxDimW, minDimD),
          pickProduct('spring-riders', 1, maxDimW, minDimD),
          pickProduct('seesaw', 0, maxDimW, minDimD)
        ];
        d.items = buildPresetItems(fallback, L, W, 92, false);
      }
      d.metrics = analyzeLayout(d.items, L, W);
    });

    // Sort Best Match first
    defs.sort(function (a, b) {
      return (b.badge === 'Best Match' ? 1 : 0) - (a.badge === 'Best Match' ? 1 : 0);
    });

    return defs;
  }

  // Group placed items by SKU for clean Quote & Summary tables
  function summarizeItems(placedItems) {
    var map = {};
    var order = [];
    placedItems.forEach(function (it) {
      var p = PRODUCTS_MAP[it.productId];
      if (!p) return;
      if (!map[p.id]) {
        map[p.id] = { product: p, qty: 0 };
        order.push(p.id);
      }
      map[p.id].qty++;
    });
    return order.map(function (id) { return map[id]; });
  }

  // Build crisp, professionally structured B2B WhatsApp Quote Message
  function buildQuoteMessage(state) {
    var space = SPACES.find(function (s) { return s.id === state.spaceId; }) || SPACES[0];
    var surface = SURFACES.find(function (s) { return s.id === state.surfaceId; }) || SURFACES[0];
    var age = AGE_GROUPS.find(function (a) { return a.id === state.ageId; }) || AGE_GROUPS[3];
    var focus = PLAY_FOCUSES.find(function (f) { return f.id === state.focusId; }) || PLAY_FOCUSES[0];
    var metrics = analyzeLayout(state.items, state.lengthFt, state.widthFt);
    var grouped = summarizeItems(state.items);
    var totalUnits = grouped.reduce(function (sum, e) { return sum + e.qty; }, 0);
    var totalDistinct = grouped.length;

    var areaSqFt = metrics.siteArea.toLocaleString('en-IN') + ' sq.ft';
    var areaSqM = (metrics.siteArea * 0.0929).toFixed(1) + ' m²';
    var dimStr = state.unit === 'm'
      ? (state.lengthFt * 0.3048).toFixed(1) + ' m × ' + (state.widthFt * 0.3048).toFixed(1) + ' m (' + areaSqM + ' / ' + areaSqFt + ')'
      : state.lengthFt + ' ft × ' + state.widthFt + ' ft (' + areaSqFt + ' / ' + areaSqM + ')';

    var lines = [
      '*DHATRI PLAY — CUSTOM 3D LAYOUT QUOTE REQUEST*',
      '------------------------------------',
      'Hello Dhatri Play Team,',
      '',
      'I would like to request a formal quotation for my customised playground layout created on the Dhatri Play 3D Space Planner.',
      '',
      '*PROJECT & SPACE DETAILS*',
      '• Space Category: ' + space.label,
      '• Final Site Dimensions: ' + dimStr,
      '• Selected Layout: ' + (state.activeLayoutName || 'Custom Layout'),
      '• Layout Style Focus: ' + focus.label,
      '• Target Age Group: ' + age.label,
      '• Preferred Ground Surface: ' + surface.label,
      '• Space Utilization: ' + metrics.safePct + '% (' + metrics.statusLabel + ')',
      '• Estimated Play Capacity: ~' + metrics.totalCapacity + ' children simultaneously'
    ];

    if (state.orgName && state.orgName.trim()) {
      lines.push('• Organization / Project: ' + state.orgName.trim());
    }
    if (state.city && state.city.trim()) {
      lines.push('• City / Location: ' + state.city.trim());
    }

    lines.push('');
    lines.push('*ITEMISED PRODUCT LIST*');

    if (grouped.length === 0) {
      lines.push('• No products selected yet — please recommend a suitable package for this space.');
    } else {
      grouped.forEach(function (entry, idx) {
        var p = entry.product;
        lines.push((idx + 1) + '. ' + p.title + '  |  Qty: ' + entry.qty);
      });
    }

    lines.push('');
    lines.push('*LAYOUT SUMMARY*');
    lines.push('• Total Number of Products (Units): ' + totalUnits);
    lines.push('• Total Distinct Product Types: ' + totalDistinct);
    lines.push('• Final Space Dimensions: ' + dimStr);
    lines.push('• Safety-Zone Status: ' + metrics.statusLabel);
    if (metrics.hasHardConflict || metrics.hasSoftConflict) {
      lines.push('• Note: Please review CAD safety clearance during final engineering confirmation.');
    }

    if (state.notes && state.notes.trim()) {
      lines.push('');
      lines.push('*ADDITIONAL NOTES*');
      lines.push(state.notes.trim());
    }

    lines.push('');
    lines.push('------------------------------------');
    lines.push('Please share the formal B2B quotation, final CAD layout confirmation, and delivery/installation timeline. Thank you!');

    return lines.join('\n');
  }

  function buildWhatsAppUrl(message) {
    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
  }

  function buildMailtoUrl(message, orgName) {
    var subj = 'Quote Request: Custom 3D Play Space Layout' + (orgName ? ' — ' + orgName : '');
    return 'mailto:' + SALES_EMAIL + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(message);
  }

  global.DPData = {
    WHATSAPP_NUMBER: WHATSAPP_NUMBER,
    SALES_EMAIL: SALES_EMAIL,
    SPACES: SPACES,
    SURFACES: SURFACES,
    AGE_GROUPS: AGE_GROUPS,
    PLAY_FOCUSES: PLAY_FOCUSES,
    CATEGORIES: CATEGORIES,
    PRODUCTS: PRODUCTS,
    PRODUCTS_MAP: PRODUCTS_MAP,
    nextUid: nextUid,
    getRotatedBounds: getRotatedBounds,
    getItemBox: getItemBox,
    analyzeLayout: analyzeLayout,
    findBestSlot: findBestSlot,
    evaluateAddition: evaluateAddition,
    autoArrange: autoArrange,
    generateLayouts: generateLayouts,
    summarizeItems: summarizeItems,
    buildQuoteMessage: buildQuoteMessage,
    buildWhatsAppUrl: buildWhatsAppUrl,
    buildMailtoUrl: buildMailtoUrl
  };
})(window);
