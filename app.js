/* =========================================================
   سُفرة — الجزء الأول: الأساسيات
   تحميل · سكرول ناعم · كيرسور · مغناطيس · تايلت · ظهور
   ========================================================= */
window.Sofra = window.Sofra || {};

(function (S) {
  "use strict";

  var $ = S.$ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = S.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var isMobile = window.matchMedia("(max-width: 900px)").matches;

  S.reduceMotion = reduceMotion;
  S.finePointer = finePointer;
  S.isMobile = function () { return window.matchMedia("(max-width: 900px)").matches; };

  S.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  S.lerp = function (a, b, t) { return a + (b - a) * t; };

  /* ---------- حلقة الرسم الواحدة ---------- */
  var tasks = [];
  S.onFrame = function (fn) { tasks.push(fn); };

  var lastTime = 0;
  function loop(time) {
    var dt = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    if (S.lenis) S.lenis.raf(time);
    for (var i = 0; i < tasks.length; i++) tasks[i](time, dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(function (t) { lastTime = t; loop(t); });

  /* ---------- السكرول الناعم ---------- */
  S.lenis = null;
  if (window.Lenis && !reduceMotion) {
    try {
      S.lenis = new Lenis({
        duration: 1.1,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.4,
        syncTouch: false
      });
    } catch (e) { S.lenis = null; }
  }

  S.scrollTo = function (target, offset) {
    var el = typeof target === "string" ? $(target) : target;
    if (!el) return;
    var headerH = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 76;
    var y = el.getBoundingClientRect().top + window.scrollY - headerH - (offset || 0);
    if (S.lenis) S.lenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : "smooth" });
  };

  /* ---------- شاشة التحميل ---------- */
  var loader = $("#loader");
  var loaderFill = $("#loaderFill");
  var loaderCount = $("#loaderCount");
  var loadStart = performance.now();
  var shown = 0;
  var loadDone = false;

  function paintLoader(v) {
    shown = v;
    if (loaderFill) loaderFill.style.width = v + "%";
    if (loaderCount) loaderCount.textContent = String(Math.round(v));
  }

  var tick = setInterval(function () {
    if (loadDone) return;
    var next = shown + (88 - shown) * 0.16;
    paintLoader(next);
  }, 90);

  function finishLoad() {
    if (loadDone) return;
    loadDone = true;
    clearInterval(tick);
    paintLoader(100);
    var elapsed = performance.now() - loadStart;
    var wait = Math.max(reduceMotion ? 250 : 700, (reduceMotion ? 250 : 1600) - elapsed);
    setTimeout(function () {
      if (loader) loader.classList.add("is-done");
      document.body.classList.remove("is-loading");
      document.body.classList.add("is-loaded");
      if (S.lenis) S.lenis.start();
      setTimeout(function () { if (loader && loader.parentNode) loader.parentNode.removeChild(loader); }, 1000);
    }, wait);
  }

  if (loader) {
    if (S.lenis) S.lenis.stop();
    document.body.classList.add("is-loading");
    paintLoader(6);
    if (document.readyState === "complete") setTimeout(finishLoad, 120);
    else window.addEventListener("load", function () { setTimeout(finishLoad, 120); });
    // شبكة أمان: لو حاجة علّقت التحميل
    setTimeout(finishLoad, 4200);
  } else {
    document.body.classList.remove("is-loading");
    document.body.classList.add("is-loaded");
  }

  /* ---------- روابط الأقسام ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute("href");
    if (!id || id === "#") return;
    var target = document.getElementById(id.slice(1));
    if (!target) return;
    e.preventDefault();
    S.scrollTo(target, 8);
    if (S.closeNav) S.closeNav();
  });

  /* ---------- الهيدر ---------- */
  var header = $("#siteHeader");
  var lastY = window.scrollY;
  S.onFrame(function () {
    var y = window.scrollY;
    if (!header) return;
    header.classList.toggle("is-scrolled", y > 40);
    if (y > 480 && y > lastY + 4) header.classList.add("is-hidden");
    else if (y < lastY - 4 || y < 200) header.classList.remove("is-hidden");
    lastY = y;
  });

  /* ---------- قائمة الموبايل ---------- */
  var nav = $("#primaryNav");
  var navToggle = $("#navToggle");
  S.closeNav = function () {
    if (!nav || !navToggle) return;
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "فتح القائمة");
    document.body.style.overflow = "";
  };
  if (nav && navToggle) {
    navToggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
      document.body.style.overflow = open ? "hidden" : "";
      if (S.lenis) { open ? S.lenis.stop() : S.lenis.start(); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") S.closeNav(); });
    window.addEventListener("resize", function () { if (window.innerWidth > 900) S.closeNav(); });
  }

  /* ---------- تمييز رابط القسم ---------- */
  var navLinks = $$('.nav ul a[href^="#"]');
  var watchSections = navLinks.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); }).filter(Boolean);
  if ("IntersectionObserver" in window && watchSections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle("is-active", a.getAttribute("href") === "#" + entry.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    watchSections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- الكيرسور المخصص ---------- */
  if (finePointer && !reduceMotion && !S.isMobile()) {
    var dot = $("#cursorDot");
    var ring = $("#cursorRing");
    var label = $("#cursorLabel");
    var mx = window.innerWidth / 2, my = window.innerHeight / 2;
    var rx = mx, ry = my;
    document.body.classList.add("has-cursor");

    document.addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
      if (dot) dot.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
    }, { passive: true });

    document.addEventListener("mouseover", function (e) {
      var t = e.target.closest ? e.target.closest("a,button,[data-cursor]") : null;
      if (!ring) return;
      if (!t) { ring.classList.remove("is-hover", "is-drag"); if (label) label.textContent = ""; return; }
      var mode = t.getAttribute("data-cursor");
      ring.classList.toggle("is-drag", mode === "drag");
      ring.classList.toggle("is-hover", mode !== "drag");
      if (label) label.textContent = mode === "drag" ? "اسحب" : "";
    });

    document.addEventListener("mouseleave", function () {
      if (ring) ring.style.opacity = "0";
      if (dot) dot.style.opacity = "0";
    });
    document.addEventListener("mouseenter", function () {
      if (ring) ring.style.opacity = "1";
      if (dot) dot.style.opacity = "1";
    });

    S.onFrame(function () {
      rx = S.lerp(rx, mx, 0.18);
      ry = S.lerp(ry, my, 0.18);
      if (ring) ring.style.transform = "translate3d(" + rx + "px," + ry + "px,0)";
    });
  }

  /* ---------- أزرار مغناطيسية ---------- */
  if (finePointer && !reduceMotion) {
    $$("[data-magnetic]").forEach(function (el) {
      var strength = 0.28;
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * strength;
        var y = (e.clientY - r.top - r.height / 2) * strength;
        el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      });
      el.addEventListener("mouseleave", function () {
        el.style.transform = "";
      });
    });
  }

  /* ---------- تايلت 3D ---------- */
  if (finePointer && !reduceMotion) {
    $$("[data-tilt]").forEach(function (el) {
      var max = 7;
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        var ry = (px - 0.5) * max * 2;
        var rxv = (0.5 - py) * max * 2;
        el.style.transform = "perspective(900px) rotateX(" + rxv.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
        el.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      });
      el.addEventListener("mouseleave", function () {
        el.style.transform = "";
      });
    });
  }

  /* ---------- الظهور مع السكرول ---------- */
  // ملاحظة: clip-path بيخلي IntersectionObserver يعتبر العنصر مش ظاهر،
  // فبنعتمد على مكان العنصر في الشاشة بدل الـ observer.
  var revealEls = $$(".mask-title, .reveal-text");
  function checkReveals() {
    if (!revealEls.length) return;
    var vh = window.innerHeight;
    for (var i = 0; i < revealEls.length; i++) {
      var el = revealEls[i];
      if (el.classList.contains("is-revealed")) continue;
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.9 && r.bottom > 0) el.classList.add("is-revealed");
    }
  }
  if (reduceMotion) revealEls.forEach(function (el) { el.classList.add("is-revealed"); });
  else S.onFrame(checkReveals);

  /* ---------- بارالاكس ---------- */
  var parallaxEls = $$("[data-parallax]");
  if (parallaxEls.length && !reduceMotion) {
    S.onFrame(function () {
      var y = window.scrollY;
      for (var i = 0; i < parallaxEls.length; i++) {
        var el = parallaxEls[i];
        var speed = parseFloat(el.getAttribute("data-parallax")) || 0;
        el.style.transform = "translate3d(0," + (y * speed).toFixed(1) + "px,0)";
      }
    });
  }

  /* ---------- سنة الفوتر ---------- */
  var yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

})(window.Sofra);

/* =========================================================
   سُفرة — الجزء الثاني: المشهد 3D · الحكاية · المنيو · الحجز
   ========================================================= */
(function (S) {
  "use strict";

  var $ = S.$, $$ = S.$$, clamp = S.clamp, reduceMotion = S.reduceMotion;

  /* =======================================================
     1) مشهد three.js في الهيرو
     ======================================================= */
  var canvas = $("#heroCanvas");
  var stage = $("#heroStage");
  var fallback = $("#stageFallback");

  function showFallback() {
    if (canvas) canvas.style.display = "none";
    if (fallback) fallback.classList.add("is-on");
  }

  function initScene() {
    if (!canvas || !stage || !window.THREE) return null;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas, antialias: true, alpha: true,
        powerPreference: "high-performance",
        // ارفض سياق WebGL لو المتصفح شايف إنه رندر سوفت وير (بطيء جداً) بدل ما نتعلّق
        failIfMajorPerformanceCaveat: true
      });
    } catch (e) { return null; }
    if (!renderer || !renderer.getContext()) return null;

    var dprCap = S.isMobile() ? 1.5 : 1.9;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    if ("outputEncoding" in renderer) renderer.outputEncoding = THREE.sRGBEncoding;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 1.35, 6.6);

    // بيئة انعكاس مرسومة بالكود: تدرّج + لمعة نافذة، عشان النحاس يلمع بشكل طبيعي
    try {
      var c = document.createElement("canvas");
      c.width = 256; c.height = 128;
      var cx = c.getContext("2d");
      var g = cx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, "#f4e6cd");
      g.addColorStop(0.34, "#b98a52");
      g.addColorStop(0.62, "#4a3624");
      g.addColorStop(1, "#0b120e");
      cx.fillStyle = g; cx.fillRect(0, 0, 256, 128);
      var hl = cx.createRadialGradient(70, 34, 2, 70, 34, 46);
      hl.addColorStop(0, "rgba(255,255,255,.95)");
      hl.addColorStop(1, "rgba(255,255,255,0)");
      cx.fillStyle = hl; cx.fillRect(0, 0, 256, 128);
      var hl2 = cx.createRadialGradient(196, 78, 2, 196, 78, 40);
      hl2.addColorStop(0, "rgba(255,214,160,.55)");
      hl2.addColorStop(1, "rgba(255,214,160,0)");
      cx.fillStyle = hl2; cx.fillRect(0, 0, 256, 128);
      var tex = new THREE.CanvasTexture(c);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      var pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromEquirectangular(tex).texture;
      pmrem.dispose();
      tex.dispose();
    } catch (e) { /* الإضاءة لوحدها كفاية */ }

    var group = new THREE.Group();
    group.position.y = -0.05;
    group.scale.setScalar(0.94);
    scene.add(group);

    // ===== كلوش المطعم: طبق + غطا + ماسكة =====
    var brass = new THREE.MeshStandardMaterial({ color: 0xc08a52, metalness: 0.95, roughness: 0.2, envMapIntensity: 0.55 });
    var brassSoft = new THREE.MeshStandardMaterial({ color: 0x9a6f40, metalness: 0.95, roughness: 0.42, envMapIntensity: 0.45 });

    var plate = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.52, 0.07, 72), brassSoft);
    plate.position.y = -0.66;
    group.add(plate);

    var plateRim = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.035, 12, 80), brass);
    plateRim.rotation.x = Math.PI / 2;
    plateRim.position.y = -0.62;
    group.add(plateRim);

    // الغطا في مجموعة لوحده عشان يتحرك لوحده (حركة "التنفّس")
    var lid = new THREE.Group();
    lid.position.y = -0.62;
    group.add(lid);

    var dome = new THREE.Mesh(new THREE.SphereGeometry(1.36, 64, 34, 0, Math.PI * 2, 0, Math.PI / 2), brass);
    lid.add(dome);

    var domeRim = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.03, 10, 80), brass);
    domeRim.rotation.x = Math.PI / 2;
    lid.add(domeRim);

    var knobStem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.13, 20), brass);
    knobStem.position.y = 1.36 + 0.045;
    lid.add(knobStem);

    var knob = new THREE.Mesh(new THREE.SphereGeometry(0.145, 32, 24), brass);
    knob.position.y = 1.36 + 0.155;
    lid.add(knob);

    // ظل ناعم تحت الطبق
    try {
      var sc = document.createElement("canvas");
      sc.width = sc.height = 128;
      var sctx = sc.getContext("2d");
      var rg = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      rg.addColorStop(0, "rgba(0,0,0,.6)");
      rg.addColorStop(0.55, "rgba(0,0,0,.22)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      sctx.fillStyle = rg; sctx.fillRect(0, 0, 128, 128);
      var shadowTex = new THREE.CanvasTexture(sc);
      var shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(4.8, 4.8),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = -0.74;
      group.add(shadow);
    } catch (e) {}

    // حلقات مدار خفيفة حوالين الشكل
    var ringMat = new THREE.MeshBasicMaterial({ color: 0xf1e7d5, transparent: true, opacity: 0.14 });
    var rings = [];
    for (var i = 0; i < 3; i++) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(2.05 + i * 0.14, 0.004, 6, 120), ringMat);
      ring.rotation.x = Math.PI / 2.6 + i * 0.26;
      ring.rotation.y = i * 0.6;
      ring.position.y = 0.2;
      group.add(ring);
      rings.push(ring);
    }

    // غبار ذهبي
    var count = S.isMobile() ? 120 : 380;
    var pos = new Float32Array(count * 3);
    for (var p = 0; p < count; p++) {
      var rad = 2.8 + Math.random() * 4.4;
      var th = Math.random() * Math.PI * 2;
      var ph = Math.acos(2 * Math.random() - 1);
      pos[p * 3] = Math.sin(ph) * Math.cos(th) * rad;
      pos[p * 3 + 1] = Math.cos(ph) * rad * 0.62;
      pos[p * 3 + 2] = Math.sin(ph) * Math.sin(th) * rad;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    var particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
      color: 0xffdca8, size: 0.032, transparent: true, opacity: 0.7,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
    }));
    scene.add(particles);

    scene.add(new THREE.AmbientLight(0xffffff, 0.14));
    var key = new THREE.DirectionalLight(0xffe6c4, 3.4);
    key.position.set(2.6, 5, 4.5);
    scene.add(key);
    var spec = new THREE.DirectionalLight(0xfff4e2, 2.6);
    spec.position.set(-3.2, 3.4, 3.6);
    scene.add(spec);
    var back = new THREE.PointLight(0xffa268, 34, 24, 2);
    back.position.set(2.4, 1.8, -2.8);
    scene.add(back);
    var rim = new THREE.PointLight(0xd2653a, 14, 20, 2);
    rim.position.set(-4.2, -1.6, 2.4);
    scene.add(rim);
    var fill = new THREE.PointLight(0x9fc7b2, 3.5, 18, 2);
    fill.position.set(3.6, -2.4, -2.2);
    scene.add(fill);

    var pointer = { x: 0, y: 0 };
    var eased = { x: 0, y: 0 };
    var visible = true;
    var scrollP = 0;
    var spin = 0;

    stage.addEventListener("mousemove", function (e) {
      var r = stage.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointer.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    stage.addEventListener("mouseleave", function () { pointer.x = 0; pointer.y = 0; });

    function resize() {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
    else window.addEventListener("resize", resize);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      }, { threshold: 0.02 }).observe(stage);
    }

    var clock = new THREE.Clock();

    function render(dt) {
      eased.x = S.lerp(eased.x, pointer.x, 0.06);
      eased.y = S.lerp(eased.y, pointer.y, 0.06);

      var heroEl = document.getElementById("top");
      var heroH = heroEl ? heroEl.offsetHeight : window.innerHeight;
      scrollP = clamp(window.scrollY / Math.max(heroH, 1), 0, 1);

      var t = clock.elapsedTime;
      if (!reduceMotion) {
        spin += dt * 0.32;
        lid.position.y = -0.62 + Math.sin(t * 0.9) * 0.045;
        lid.rotation.y = Math.sin(t * 0.35) * 0.06;
        particles.rotation.y += dt * 0.018;
        for (var i = 0; i < rings.length; i++) rings[i].rotation.z += dt * (0.05 + i * 0.025);
      }

      group.rotation.y = spin + eased.x * 0.55;
      group.rotation.x = -0.1 + eased.y * 0.16 + scrollP * 0.35;
      group.position.y = -0.05 - scrollP * 1.4;

      particles.rotation.x = eased.y * 0.06;

      camera.position.x = eased.x * 0.5;
      camera.position.y = 1.35 - eased.y * 0.4 - scrollP * 0.6;
      camera.position.z = 6.6 + scrollP * 1.7;
      camera.lookAt(0, -0.05, 0);

      renderer.render(scene, camera);
    }

    S.heroScene = { renderer: renderer, scene: scene, camera: camera, group: group, lid: lid };

    /* ---------- حارس الأداء ----------
       لو الجهاز مش قادر يرسم المشهد (أقل من ~10 فريم/ثانية لمدة ثانية كاملة)،
       نرجع لشكل SVG البديل الموجود بدل ما الصفحة تتعلّق. القياس على زمن الفريم
       الفعلي مش على عرض الشاشة، فالأجهزة اللي بتشتغل عادي (اللابتوب) ما بتتأثرش.
       بنبدأ القياس بعد ما شاشة التحميل تخلص، عشان منحسبش زمن التحميل نفسه. */
    var perfState = 0;    // 0: مستنيين التحميل · 1: بنقيس · 2: خلصنا
    var perfLast = 0;     // وقت آخر فريم
    var perfFirst = 0;    // بداية نافذة القياس
    var perfGaps = [];    // الفجوات بين الفريمات
    var degraded = false; // قررنا نرجع للبديل

    function checkPerf(t) {
      if (perfState === 2) return;
      if (perfState === 0) {
        if (document.body && document.body.classList.contains("is-loaded")) { perfState = 1; perfLast = t; }
        return;
      }
      var gap = t - perfLast;
      perfLast = t;
      // لو التاب كان في الخلفية، الفجوة بتكبر من غير ما يكون الجهاز بطيء: نبدأ من جديد
      if (gap > 1000) { perfGaps.length = 0; perfFirst = 0; return; }
      if (!perfFirst) perfFirst = t;
      perfGaps.push(gap);
      if (perfGaps.length < 3) return;
      if (perfGaps.length < 24 && t - perfFirst < 1200) return;
      perfState = 2;
      var sorted = perfGaps.slice().sort(function (a, b) { return a - b; });
      var median = sorted[Math.floor(sorted.length / 2)];
      if (median > 100) {  // أقل من ~10 فريم في الثانية
        degraded = true;
        showFallback();
      }
    }

    S.onFrame(function (t, dt) {
      if (degraded || !visible) return;
      render(reduceMotion ? 0 : dt);
      checkPerf(t);
    });

    return { resize: resize };
  }

  var scene = null;
  try { scene = initScene(); } catch (e) { scene = null; }
  if (!scene) showFallback();
  else if (fallback) fallback.classList.remove("is-on");

  /* =======================================================
     2) سكشن الحكاية المثبّت
     ======================================================= */
  var story = $("#story");
  var storyFill = $("#storyFill");
  var steps = $$(".step");
  var arts = $$(".story-art");
  var mediaNum = $("#mediaNum");
  var mediaKicker = $("#mediaKicker");
  var mediaTitle = $("#mediaTitle");
  var storyMeta = [
    { k: "06:30 الصبح", t: "السوق" },
    { k: "10:00 الصبح", t: "الفحم" },
    { k: "وقت الغدا", t: "السُفرة" }
  ];
  var storyTop = 0, storyHeight = 0, activeStep = -1;

  function setStep(i) {
    if (i === activeStep) return;
    activeStep = i;
    steps.forEach(function (s, idx) { s.classList.toggle("is-active", idx === i); });
    arts.forEach(function (a, idx) { a.classList.toggle("is-on", idx === i); });
    if (mediaNum) mediaNum.textContent = "0" + (i + 1);
    if (mediaKicker) mediaKicker.textContent = storyMeta[i].k;
    if (mediaTitle) mediaTitle.textContent = storyMeta[i].t;
  }
  if (steps.length) setStep(0);

  function measureStory() {
    if (!story) return;
    if (S.isMobile()) { story.style.height = ""; storyHeight = 0; return; }
    storyHeight = window.innerHeight * 3;
    story.style.height = storyHeight + "px";
    storyTop = story.getBoundingClientRect().top + window.scrollY;
  }

  S.onFrame(function () {
    if (!story || !storyHeight || S.isMobile()) return;
    var vh = window.innerHeight;
    var p = clamp((window.scrollY - storyTop) / Math.max(storyHeight - vh, 1), 0, 1);
    if (storyFill) storyFill.style.width = (p * 100).toFixed(1) + "%";
    setStep(Math.min(2, Math.floor(p * 3)));
  });

  /* =======================================================
     3) سكرول المنيو الأفقي
     ======================================================= */
  var hs = $("#menu");
  var hsViewport = $(".hscroll-viewport");
  var track = $("#hTrack");
  var hsBar = $("#hFill");
  var hsCurrent = $("#hCurrent");
  var hsTotal = $("#hTotal");
  var cards = $$(".hcard");
  var hsTop = 0, hsMax = 0, hsHeight = 0;

  if (hsTotal) hsTotal.textContent = String(cards.length).padStart(2, "0");

  function measureHScroll() {
    if (!hs || !track || !hsViewport) return;
    if (S.isMobile()) {
      hs.style.height = "";
      track.style.transform = "";
      hsHeight = 0;
      return;
    }
    hs.style.height = "auto";
    var tw = track.scrollWidth;
    var vw = hsViewport.clientWidth;
    hsMax = Math.max(0, tw - vw);
    hsHeight = window.innerHeight + hsMax;
    hs.style.height = hsHeight + "px";
    hsTop = hs.getBoundingClientRect().top + window.scrollY;
  }

  function updateHScroll() {
    if (!hs || !hsHeight || S.isMobile()) return;
    var vh = window.innerHeight;
    var p = clamp((window.scrollY - hsTop) / Math.max(hsHeight - vh, 1), 0, 1);
    track.style.transform = "translate3d(" + (p * hsMax).toFixed(1) + "px,0,0)";
    if (hsBar) hsBar.style.width = (p * 100).toFixed(1) + "%";
    if (hsCurrent) {
      var idx = Math.min(cards.length, Math.round(p * (cards.length - 1)) + 1);
      hsCurrent.textContent = String(idx).padStart(2, "0");
    }
  }

  S.onFrame(updateHScroll);

  if (hsViewport) {
    hsViewport.addEventListener("scroll", function () {
      if (!hsCurrent || !S.isMobile()) return;
      var p = Math.abs(hsViewport.scrollLeft) / Math.max(hsViewport.scrollWidth - hsViewport.clientWidth, 1);
      var idx = Math.min(cards.length, Math.round(p * (cards.length - 1)) + 1);
      hsCurrent.textContent = String(idx).padStart(2, "0");
    }, { passive: true });
  }

  /* =======================================================
     4) المنيو الكامل + الفلترة
     ======================================================= */
  var tabs = $$(".tab");
  var dishes = $$(".dish");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) {
        t.classList.remove("is-active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("is-active");
      tab.setAttribute("aria-selected", "true");
      var cat = tab.getAttribute("data-cat");
      dishes.forEach(function (dish) {
        dish.classList.toggle("is-hidden", !(cat === "all" || dish.getAttribute("data-cat") === cat));
      });
    });
  });

  /* =======================================================
     5) فورم الحجز
     ======================================================= */
  var form = $("#reserveForm");
  if (form) {
    var nameEl = $("#name"), phoneEl = $("#phone"), dateEl = $("#date");
    var timeEl = $("#time"), partyEl = $("#party");
    var confirmPanel = $("#confirmPanel"), confirmList = $("#confirmList");
    var confirmLead = $("#confirmLead"), resetBtn = $("#resetBtn");

    var AR_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;
    function toLatinDigits(str) {
      return String(str).replace(AR_DIGITS, function (ch) {
        var code = ch.charCodeAt(0);
        return code >= 0x0660 && code <= 0x0669 ? String(code - 0x0660) : String(code - 0x06F0);
      });
    }
    function normalizePhone(v) { return toLatinDigits(v).replace(/[\s\-()]/g, ""); }
    function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
    function isoDate(d) {
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    }
    function parseISO(v) {
      var parts = String(v).split("-").map(Number);
      if (parts.length !== 3 || !parts[0]) return null;
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    function slotLabel(h, m) {
      var h12 = h % 12 === 0 ? 12 : h % 12;
      var suffix = h === 12 ? "ظهراً" : (h > 12 && h < 17) ? "بعد الظهر" : h >= 17 ? "مساءً" : "صباحاً";
      return h12 + ":" + String(m).padStart(2, "0") + " " + suffix;
    }
    function slotValue(h, m) { return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0"); }

    function buildTimeSlots() {
      var chosen = parseISO(dateEl.value);
      var startHour = chosen && chosen.getDay() === 5 ? 13 : 12;
      var previous = timeEl.value;
      timeEl.innerHTML = '<option value="">اختار الوقت</option>';
      for (var h = startHour; h <= 23; h++) {
        for (var m = 0; m < 60; m += 30) {
          var opt = document.createElement("option");
          opt.value = slotValue(h, m);
          opt.textContent = slotLabel(h, m);
          timeEl.appendChild(opt);
        }
      }
      if (previous && $$("option", timeEl).some(function (o) { return o.value === previous; })) {
        timeEl.value = previous;
      }
    }

    var minDate = today();
    var maxDate = new Date(minDate.getTime());
    maxDate.setDate(maxDate.getDate() + 60);
    dateEl.min = isoDate(minDate);
    dateEl.max = isoDate(maxDate);
    buildTimeSlots();
    dateEl.addEventListener("change", function () {
      buildTimeSlots();
      clearError(dateEl); clearError(timeEl);
    });

    phoneEl.addEventListener("input", function () {
      if (AR_DIGITS.test(phoneEl.value)) {
        var pos = phoneEl.selectionStart;
        phoneEl.value = toLatinDigits(phoneEl.value);
        try { phoneEl.setSelectionRange(pos, pos); } catch (e) {}
      }
      AR_DIGITS.lastIndex = 0;
      clearError(phoneEl);
    });

    function errElFor(input) {
      var map = { name: "err-name", phone: "err-phone", date: "err-date", time: "err-time", party: "err-party" };
      return document.getElementById(map[input.id]);
    }
    function setError(input, message) {
      input.setAttribute("aria-invalid", "true");
      var box = errElFor(input);
      if (box) box.textContent = message;
    }
    function clearError(input) {
      input.removeAttribute("aria-invalid");
      var box = errElFor(input);
      if (box) box.textContent = "";
    }
    [nameEl, phoneEl, dateEl, timeEl, partyEl].forEach(function (input) {
      input.addEventListener("input", function () { clearError(input); });
      input.addEventListener("change", function () { clearError(input); });
    });

    function validate() {
      var ok = true, firstBad = null;
      function fail(input, msg) {
        setError(input, msg);
        if (!firstBad) firstBad = input;
        ok = false;
      }
      var name = nameEl.value.trim().replace(/\s+/g, " ");
      if (!name) fail(nameEl, "اكتب اسمك الأول والأخير.");
      else if (name.length < 3) fail(nameEl, "الاسم قصير جداً، اكتب الاسم بالكامل.");
      else if (!/[\u0600-\u06FFa-zA-Z]/.test(name)) fail(nameEl, "الاسم لازم يكون حروف.");

      var phone = normalizePhone(phoneEl.value);
      if (!phone) fail(phoneEl, "اكتب رقم الموبايل عشان نأكد الحجز.");
      else if (!/^01[0125]\d{8}$/.test(phone)) fail(phoneEl, "الرقم مش صح. لازم 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.");

      var d = parseISO(dateEl.value);
      if (!dateEl.value || !d) fail(dateEl, "اختار يوم الحجز.");
      else if (d < today()) fail(dateEl, "اليوم ده عدّى، اختار يوم من النهارده ورايح.");
      else if (d > maxDate) fail(dateEl, "الحجز متاح لحد 60 يوم قدام بس.");

      if (!timeEl.value) fail(timeEl, "اختار وقت الحجز.");
      else if (d) {
        var parts = timeEl.value.split(":").map(Number);
        var slot = new Date(d.getTime());
        slot.setHours(parts[0], parts[1], 0, 0);
        if (slot.getTime() < Date.now() + 30 * 60 * 1000) {
          fail(timeEl, "الوقت ده قريب أو عدّى، اختار وقت بعده بنص ساعة على الأقل.");
        }
      }

      if (!partyEl.value) fail(partyEl, "اختار عدد الأفراد.");

      if (firstBad) {
        firstBad.focus({ preventScroll: false });
        firstBad.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
      }
      return ok;
    }

    function formatDate(d) {
      try {
        return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
          weekday: "long", day: "numeric", month: "long", year: "numeric"
        }).format(d);
      } catch (e) { return isoDate(d); }
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate()) return;

      var name = nameEl.value.trim().replace(/\s+/g, " ");
      var phone = normalizePhone(phoneEl.value);
      var d = parseISO(dateEl.value);
      var rows = [
        ["رقم الطلب (شكلي)", "SF-" + Math.floor(1000 + Math.random() * 9000)],
        ["الاسم", name],
        ["الموبايل", phone],
        ["اليوم", formatDate(d)],
        ["الوقت", timeEl.options[timeEl.selectedIndex].textContent],
        ["عدد الأفراد", partyEl.options[partyEl.selectedIndex].textContent]
      ];
      confirmList.innerHTML = rows.map(function (r) {
        return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>";
      }).join("");
      confirmLead.textContent = "شكراً يا " + name.split(" ")[0] + ". ده عرض تجريبي: مفيش حجز اتسجّل ومش هنكلمك على " + phone + ".";
      form.hidden = true;
      confirmPanel.hidden = false;
      confirmPanel.setAttribute("tabindex", "-1");
      confirmPanel.focus({ preventScroll: true });
      confirmPanel.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        form.reset();
        [nameEl, phoneEl, dateEl, timeEl, partyEl].forEach(clearError);
        buildTimeSlots();
        confirmPanel.hidden = true;
        form.hidden = false;
        nameEl.focus({ preventScroll: true });
      });
    }
  }

  /* =======================================================
     6) القياسات وإعادة الحساب
     ======================================================= */
  function measureAll() {
    measureStory();
    measureHScroll();
    updateHScroll();
  }

  measureAll();
  window.addEventListener("resize", function () { setTimeout(measureAll, 120); });
  window.addEventListener("load", function () { setTimeout(measureAll, 60); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(measureAll, 60); });
  setTimeout(measureAll, 900);

})(window.Sofra);
