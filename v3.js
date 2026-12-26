/* ============================================================
   Oh Donuts — app layer (v3.js)
   Flow: home colour cards -> category grid -> full-bleed product
         -> components (layers + size) -> cart -> WhatsApp
   Uses his boot data, his cart state and his WhatsApp handoff.
   ============================================================ */
(function () {
  "use strict";

  var bootEl = document.getElementById("boot");
  if (!bootEl) return;
  var B = JSON.parse(bootEl.textContent);
  var SHOP = B.shop || {}, CATS = B.categories || [];
  if (!CATS.length) return;
  var SLUG = SHOP.slug || "oh-donuts";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  var num = function (n) { return new Intl.NumberFormat("en-US").format(n); };
  var jm = function (n) { return num(n) + " ج.م"; };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- photos ---------------- */
  var DONUT = ["n01", "n02", "n03", "n04", "n05", "n06"];
  var PASTRY = ["n07", "n08", "n09", "n10"];
  var DRINK = ["n11", "n12", "n13", "n14", "n15", "n16"];

  var GROUP = {
    bomb: "donut", ring: "donut", lychee: "donut", boxes: "donut", boxmore: "donut",
    kunafa: "sweet", kunafabowl: "sweet", profiterole: "sweet", icecream: "sweet",
    croissant: "pastry", cinnamon: "pastry", cookies: "pastry", danish: "pastry",
    muffin: "pastry", pate: "pastry"
  };
  var POOL = { donut: DONUT, sweet: PASTRY, pastry: PASTRY, drink: DRINK };

  var DESC = {
    bomb: "دونات محشي، مغطى بالشوكولاتة أو الجليز",
    ring: "دونات رينج مقلي، بالجليز أو الشوكولاتة",
    lychee: "دونات ليتشي بحشوة كريمية",
    boxes: "بوكس دوناتس جاهز للتجمعات",
    boxmore: "بوكسات كلاسيك وخليط",
    croissant: "كرواسون بالزبدة، حلو أو حادق",
    cinnamon: "سينامون رول بالقرفة",
    cookies: "كوكيز طازة من الفرن",
    danish: "دانيش بالباستري",
    muffin: "مافن شوكولاتة",
    pate: "باتيه حادق",
    kunafa: "كنافة مليفيه",
    kunafabowl: "بول كنافة بالكريمة",
    profiterole: "بروفدل بالشوكولاتة",
    icecream: "ايس كريم",
    shake: "ميلك شيك بالحليب",
    mojito: "موهيتو بالنعناع",
    juice: "عصير طازة",
    juice2: "مشروبات منعشة",
    hotcoffee: "قهوة ساخنة",
    icedcoffee: "قهوة مثلجة",
    frappe: "فرابيه بالتلج",
    turkish: "قهوة تركي",
    tea: "شاي",
    hotchoc: "هوت شوكلت",
    extras: "إضافة على أي طلب"
  };

  var LAYERS = {
    donut: ["عجينة الدونات", "الصوص", "التوبينج"],
    sweet: ["القاعدة", "الكريمة", "الصوص"],
    pastry: ["العجينة", "الزبد", "الحشو"],
    drink: ["إسبريسو", "حليب", "تلج"],
    shake: ["حليب", "الفليفر", "كريمة"],
    juice: ["فاكهة", "تلج", "سكر"]
  };
  function layersFor(sec) {
    if (sec === "shake" || sec === "frappe") return LAYERS.shake;
    if (sec === "juice" || sec === "juice2" || sec === "mojito") return LAYERS.juice;
    if (sec === "hotcoffee" || sec === "turkish") return ["إسبريسو", "مياه", "رغوة"];
    if (sec === "tea") return ["شاي", "مياه", "نعناع"];
    if (sec === "hotchoc") return ["شوكلت", "حليب", "كريمة"];
    var g = GROUP[sec] || "drink";
    return LAYERS[g] || LAYERS.drink;
  }

  var TINTS = ["#f8d3e0", "#e9dcf7", "#f8e6cb", "#fbd9c4", "#dbead8", "#f3d6ea"];

  /* ---------------- normalise menu ---------------- */
  var SECT = {}, ORDER = [], ITEMS = [];
  CATS.forEach(function (sec, si) {
    SECT[sec.id] = { id: sec.id, name: sec.name, items: [] };
    ORDER.push(sec.id);
    sec.items.forEach(function (it, ii) {
      var sizes = it.sizes && it.sizes.length ? it.sizes.slice() : [{ label: "", price: it.price || 0 }];
      var g = GROUP[sec.id] || "drink";
      var pool = POOL[g] || DRINK;
      var photo = pool[(si * 3 + ii) % pool.length];
      var o = {
        sec: sec.id, secName: sec.name, name: it.name, sizes: sizes,
        key: sec.id + "::" + it.name, group: g, soldOut: !!it.soldOut,
        photo: "",
        tint: TINTS[(si + ii) % TINTS.length],
        desc: DESC[sec.id] || sec.name,
        variant: (ii + si) % 6
      };
      SECT[sec.id].items.push(o);
      ITEMS.push(o);
    });
  });
  var byKey = {};
  ITEMS.forEach(function (o) { byKey[o.key] = o; });

  /* photos identified one by one: an item gets a photo only when that photo
     plainly shows it and no other item on the menu can be it. */
  var PINS = {"ring::جليز": "p_g12.png", "cinnamon::كلاسيك": "p_570aa2d64bb4.png", "muffin::شوكلت": "p_g11.png", "hotcoffee::لاتيه": "p_g22.png", "bomb::باستري جليز": "px_bomb_7.webp", "bomb::باستري كريم": "px_bomb_8.webp", "bomb::ميلك شوكلت": "px_bomb_10.webp", "bomb::دبل": "px_bomb_11.webp", "lychee::كلاسيك": "px_lychee_12.webp", "boxes::بومب بوكس 4 قطع": "px_boxes_13.webp", "croissant::جبنة": "px_croissant_18.webp", "croissant::اوريو": "px_croissant_20.webp", "croissant::نوتيلا": "px_croissant_21.webp", "croissant::فراولة": "px_croissant_23.webp", "croissant::كيندر": "px_croissant_24.webp", "croissant::بستاشيو": "px_croissant_25.webp", "croissant::دبل": "px_croissant_26.webp", "cinnamon::شيكولاتة": "px_cinnamon_27.webp", "cinnamon::كراميل": "px_cinnamon_28.webp", "cookies::كلاسيك": "px_cookies_29.webp", "cookies::شوكلت": "px_cookies_30.webp", "kunafabowl::بستاشيو": "px_kunafabowl_38.webp", "shake::فراولة": "px_shake_40.webp", "shake::اوريو": "px_shake_41.webp", "shake::نوتيلا": "px_shake_42.webp", "shake::اسبريسو": "px_shake_43.webp", "shake::فسدق": "px_shake_44.webp", "mojito::بلوبيري": "px_mojito_47.webp", "juice::برتقال": "px_juice_48.webp", "juice::مانجو": "px_juice_49.webp", "juice::ليمون بالنعناع": "px_juice_50.webp", "hotcoffee::ميكاتو": "px_hotcoffee_54.webp", "hotcoffee::كورتادو": "px_hotcoffee_55.webp", "hotcoffee::كابتشينو": "px_hotcoffee_57.webp", "hotcoffee::كارميل ميكاتو": "px_hotcoffee_59.webp", "hotcoffee::موكا": "px_hotcoffee_60.webp", "hotcoffee::اسبانش لاتيه": "px_hotcoffee_61.webp", "icedcoffee::امريكانو": "px_icedcoffee_62.webp", "icedcoffee::كابتشينو": "px_icedcoffee_64.webp", "icedcoffee::فلات وايت": "px_icedcoffee_65.webp", "frappe::اوة فرابيه كوكيز": "px_frappe_68.webp", "frappe::اوة فرابيه براونيز": "px_frappe_69.webp", "tea::احمر": "px_tea_72.webp", "tea::ايرلي جراي": "px_tea_73.webp", "tea::اخضر بالنعناع": "px_tea_74.webp", "extras::حليب": "px_extras_76.webp", "extras::شوكلت": "px_extras_77.webp", "extras::فراولة": "px_extras_78.webp", "extras::فليفر": "px_extras_79.webp", "extras::اسبريسو": "px_extras_80.webp", "extras::ايس كريم": "px_extras_83.webp", "extras::كيندر": "px_extras_84.webp", "ring::سكر": "px2_01.webp", "ring::ميلك شوكلت": "px2_02.webp", "ring::وايت شوكلت اوريو": "px2_03.webp", "ring::كيندر": "px2_04.webp", "ring::فسدق": "px2_05.webp", "ring::نوتيلا": "px2_06.webp", "bomb::سنو فراولة": "px2_07.webp", "bomb::فسدق": "px2_08.webp", "croissant::باستري سنو": "px2_09.webp", "croissant::لوتس": "px2_10.webp", "croissant::سموكد تركي": "px2_11.webp", "croissant::بلوبيري": "px2_12.webp", "hotcoffee::اسبريسو": "px2_13.webp", "hotcoffee::فلات وايت": "px2_14.webp", "hotcoffee::امريكان": "px2_15.webp", "shake::فانيليا": "px2_16.webp", "icedcoffee::لاتيه": "px2_17.webp", "icedcoffee::موكا": "px2_18.webp", "icedcoffee::وايت موكا": "px2_19.webp", "icedcoffee::اسبانش لاتيه": "px2_20.webp", "frappe::كراميل": "px2_21.webp", "icecream::بولة": "px2_22.webp", "icecream::بولتين": "px2_23.webp", "icecream::3 بولات": "px2_24.webp", "kunafa::كلاسيك سكر": "px2_25.webp", "kunafa::مانجا": "px2_26.webp", "kunafa::فراولة": "px2_27.webp", "kunafabowl::لوتس": "px2_28.webp", "kunafabowl::روشيه": "px2_29.webp", "danish::باستري": "px2_30.webp", "profiterole::توفي": "px2_31.webp", "boxes::رينج بوكس 4 قطع": "px2_32.webp", "boxes::بومب بوكس 6 قطع": "px2_33.webp", "boxes::ميني بومب بوكس 12 قطعة": "px2_34.webp", "hotchoc::كلاسيك": "px2_35.webp", "kunafabowl::رافيلو": "px2_36.webp", "ring::لوتس": "px2_37.webp", "hotcoffee::وايت موكا": "px2_38.webp", "mojito::كلاسيك": "px2_39.webp", "ring::توفي كراميل": "px2_40.webp", "bomb::سنو نوتيلا": "px2_41.webp", "croissant::سادة": "px2_42.webp", "icedcoffee::ايس كراميل ميكاتو": "px2_43.webp", "extras::وينج كريم": "px2_44.webp", "frappe::كوفي فرابيه": "px2_45.webp", "juice2::كركديه": "px2_46.webp", "boxes::ميني بومب بوكس 6 قطع": "px2_47.webp", "boxes::رينج بوكس 6 قطع": "px2_48.webp", "danish::فراولة": "px2_49.webp", "extras::لوتس": "px2_50.webp", "kunafabowl::فراولة": "px2_51.webp", "boxmore::بوكس خليط عين جمل كراميل": "px2_52.webp", "shake::شوكلت": "px2_53.webp", "profiterole::وافل شوكليت": "px2_54.webp", "bomb::وايت شوكلت اوريو": "px2_55.webp", "extras::كراميل": "px2_56.webp", "shake::كراميل": "px2_57.webp", "danish::بلوبيري": "px2_61.webp", "profiterole::كيندر": "px2_62.webp", "bomb::توفي كراميل": "px2_63.webp", "lychee::فراولة": "px2_64.webp", "extras::مياه معدنية": "px2_65.webp", "extras::فسدق": "px2_66.webp", "bomb::باستري نوتيلا": "px2_67.webp", "kunafabowl::مانجا": "px2_68.webp", "profiterole::فسدق": "px2_69.webp", "extras::بلو بيري": "px2_70.webp", "frappe::جوز هند فراولة": "px2_71.webp", "boxmore::بوكس كلاسيك اسمر": "px2_72.webp", "boxmore::بوكس كلاسيك لايت": "px2_73.webp", "turkish::فرنساوي": "px2_74.webp", "bomb::سنو لوتس": "px2_75.webp", "frappe::بلوبيري": "px2_76.webp", "bomb::نوتيلا": "px2_77.webp", "bomb::سنو لوتس": "px2_78.webp", "shake::مانجو": "px2_79.webp", "lychee::مانجا": "px2_80.webp", "pate::جبنة وزعتر": "px2_81.webp", "hotchoc::ايطالي": "px2_82.webp"};
  ITEMS.forEach(function (o) { o.pin = PINS[o.key] || ""; });

  /* home groups */
  var GROUPS = [
    { id: "donut", name: "دونات", secs: ["bomb", "ring", "lychee"], tint: "#f8d3e0", photo: "n01" },
    { id: "boxes", name: "بوكسات", secs: ["boxes", "boxmore"], tint: "#f8e6cb", photo: "n03" },
    { id: "pastry", name: "مخبوزات", secs: ["croissant", "cinnamon", "cookies", "danish", "muffin", "pate"], tint: "#fbd9c4", photo: "n07" },
    { id: "sweet", name: "حلويات", secs: ["kunafa", "kunafabowl", "profiterole", "icecream"], tint: "#e9dcf7", photo: "n09" },
    { id: "drink", name: "مشروبات", secs: ["hotcoffee", "icedcoffee", "frappe", "turkish", "tea", "hotchoc", "shake", "mojito", "juice", "juice2"], tint: "#dbead8", photo: "n11" }
  ];
  GROUPS.forEach(function (g) {
    g.items = [];
    g.secs.forEach(function (s) { if (SECT[s]) g.items = g.items.concat(SECT[s].items); });
  });

  /* ---------------- cart bridge (his state) ---------------- */
  function readCart() {
    try { return JSON.parse(localStorage.getItem(SLUG + ".cart") || "{}") || {}; } catch (e) { return {}; }
  }
  function readLS(k, d) {
    try { var v = localStorage.getItem(SLUG + "." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
  }
  var proxy = document.createElement("div");
  proxy.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;opacity:0";
  proxy.setAttribute("aria-hidden", "true");

  function bridge(attr, key) {
    var b = document.createElement("button");
    b.setAttribute(attr, key);
    proxy.appendChild(b);
    b.click();
    proxy.removeChild(b);
  }
  function addKey(key, n) { bridge(n < 0 ? "data-dec" : "data-add", key); }
  function cartTotals() {
    var c = readCart(), count = 0, total = 0, lines = [];
    Object.keys(c).forEach(function (k) {
      var it = byKey[k.split("::").slice(0, 2).join("::")];
      var q = c[k];
      if (!it || !q) return;
      var label = k.split("::")[2] || "";
      var size = null;
      for (var i = 0; i < it.sizes.length; i++) { if ((it.sizes[i].label || "") === label) size = it.sizes[i]; }
      if (!size) size = it.sizes[0];
      count += q; total += size.price * q;
      lines.push({ key: k, item: it, label: label, qty: q, price: size.price });
    });
    return { count: count, total: total, lines: lines };
  }

  /* ---------------- shell ---------------- */
  var app = document.createElement("div");
  app.id = "odapp";
  app.setAttribute("dir", "rtl");
  app.innerHTML =
    '<header id="odh">' +
      '<a id="odlogo" href="#"><i class="odmark"></i><b>اوه دوناتس</b></a>' +
      '<div id="odacts">' +
        '<button id="odcart" aria-label="الطلب"><svg viewBox="0 0 24 24"><path d="M6 7h12l-1 12H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><span id="odcount">0</span></button>' +
        '<button class="ic" id="odsrch" aria-label="بحث"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg></button>' +
        '<button class="ic" id="odmenu" aria-label="القائمة"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.4" height="6.4" rx="1.6"/><rect x="13.6" y="4" width="6.4" height="6.4" rx="1.6"/><rect x="4" y="13.6" width="6.4" height="6.4" rx="1.6"/><rect x="13.6" y="13.6" width="6.4" height="6.4" rx="1.6"/></svg></button>' +
      '</div>' +
    '</header>' +
    '<nav id="odchips"></nav>' +
    '<section id="vHome" class="v on"><div class="pad"><h1>إيه مزاجك النهاردة؟</h1><div id="odcards"></div><div id="odhomefoot"></div></div></section>' +
    '<section id="vGrid" class="v"><div class="pad"><div class="ghead"><h2 id="gtitle"></h2><span id="gcount"></span></div><div id="ggrid"></div><div id="gfoot"></div></div></section>' +
    '<section id="vProd" class="v"><div class="pbody"><div class="pphoto"><img id="pimg" alt=""><div id="pexpl"></div><span class="pcat" id="pcat"></span></div>' +
      '<div class="pcopy"><h2 id="pname"></h2><p id="pdesc"></p><div id="pprice"></div>' +
        '<div class="pacts"><button id="padd">أضفه لطلبي</button><button id="pcomp">وش داخله؟</button></div></div>' +
      '<div id="players"></div></div><div id="prail"></div></section>' +
    '<section id="vCart" class="v"><div class="pad"><h2>طلبك جاهز</h2><div class="sub" id="csub"></div><div id="clines"></div>' +
      '<div class="cbr" id="cbr"></div><div class="cfoot"><div class="big" id="ctotal"></div><div class="ph"><img id="cph" alt=""></div></div>' +
      '<a id="cwa" href="#">أكد الطلب على واتساب</a><div class="cnote" id="cnote"></div><a id="cback">رجوع للمنيو</a></div></section>' +
    '<section id="vSearch" class="v"><div class="pad"><div class="sbar"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>' +
      '<input id="odq" type="search" placeholder="دور على صنف…" autocomplete="off"><button id="sqx" aria-label="إغلاق">✕</button></div><div id="odsres"></div></div></section>' +
    '<div id="odtoast"></div>';
  document.body.appendChild(app);
  document.body.appendChild(proxy);
  document.body.classList.add("od-app");

  var V = { home: $("#vHome"), grid: $("#vGrid"), prod: $("#vProd"), cart: $("#vCart"), search: $("#vSearch") };
  var toast = $("#odtoast");
  var cur = "home", stack = [];
  var curItem = null, curSize = 0, curGroup = null, curSec = null;

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("on");
    clearTimeout(showToast.t);
    showToast.t = setTimeout(function () { toast.classList.remove("on"); }, 1500);
  }
  function paintCount() {
    var t = cartTotals();
    $("#odcount").textContent = t.count;
    $("#odcart").classList.toggle("bump", false);
    void $("#odcart").offsetWidth;
    if (t.count) $("#odcart").classList.add("bump");
    $$(".gt .gplus").forEach(function (b) {
      var k = b.getAttribute("data-key");
      var q = readCart()[k] || 0;
      b.classList.toggle("has", q > 0);
    });
  }

  /* ---------------- transitions ---------------- */
  function rectOf(el) { return el.getBoundingClientRect(); }
  function appRect() { return app.getBoundingClientRect(); }

  function openFrom(el, view, dur, done) {
    dur = dur || 380;
    var a = appRect(), r = el ? rectOf(el) : null;
    if (reduce || !r) {
      view.classList.add("on");
      if (done) done();
      return;
    }
    var t = Math.max(0, r.top - a.top), l = Math.max(0, r.left - a.left);
    var rr = Math.max(0, a.right - r.right), bb = Math.max(0, a.bottom - r.bottom);
    var rad = Math.min(24, Math.max(8, Math.round(r.width * 0.11)));
    view.style.transition = "none";
    view.style.clipPath = "inset(" + t + "px " + rr + "px " + bb + "px " + l + "px round " + rad + "px)";
    view.classList.add("on", "clip");
    void view.offsetWidth;
    view.style.transition = "clip-path " + dur + "ms cubic-bezier(.22,.86,.24,1)";
    view.style.clipPath = "inset(0px 0px 0px 0px round 0px)";
    setTimeout(function () {
      view.style.transition = "";
      view.style.clipPath = "";
      view.classList.remove("clip");
      if (done) done();
    }, dur + 16);
  }

  function closeTo(el, view, dur, done) {
    dur = dur || 320;
    var a = appRect(), r = el ? rectOf(el) : null;
    if (reduce || !r) {
      view.classList.remove("on");
      if (done) done();
      return;
    }
    var t = Math.max(0, r.top - a.top), l = Math.max(0, r.left - a.left);
    var rr = Math.max(0, a.right - r.right), bb = Math.max(0, a.bottom - r.bottom);
    view.classList.add("clip");
    view.style.transition = "clip-path " + dur + "ms cubic-bezier(.4,.1,.6,1)";
    view.style.clipPath = "inset(" + t + "px " + rr + "px " + bb + "px " + l + "px round 18px)";
    setTimeout(function () {
      view.classList.remove("on", "clip");
      view.style.transition = "";
      view.style.clipPath = "";
      if (done) done();
    }, dur + 16);
  }

  function circleOpen(origin, view, dur) {
    dur = dur || 600;
    var a = appRect();
    var x = origin ? origin.left + origin.width / 2 - a.left : a.width - 40;
    var y = origin ? origin.top + origin.height / 2 - a.top : 40;
    var far = Math.max(
      Math.hypot(x, y), Math.hypot(a.width - x, y),
      Math.hypot(x, a.height - y), Math.hypot(a.width - x, a.height - y)
    );
    if (reduce) { view.classList.add("on"); return; }
    view.style.transition = "none";
    view.style.clipPath = "circle(0px at " + x + "px " + y + "px)";
    view.classList.add("on", "clip");
    void view.offsetWidth;
    view.style.transition = "clip-path " + dur + "ms cubic-bezier(.34,.06,.2,1)";
    view.style.clipPath = "circle(" + Math.ceil(far) + "px at " + x + "px " + y + "px)";
    setTimeout(function () {
      view.style.transition = "";
      view.style.clipPath = "";
      view.classList.remove("clip");
    }, dur + 16);
  }
  function circleClose(origin, view, dur) {
    dur = dur || 460;
    var a = appRect();
    var x = origin ? origin.left + origin.width / 2 - a.left : a.width - 40;
    var y = origin ? origin.top + origin.height / 2 - a.top : 40;
    if (reduce) { view.classList.remove("on"); return; }
    view.style.transition = "clip-path " + dur + "ms cubic-bezier(.4,.05,.7,.4)";
    view.style.clipPath = "circle(0px at " + x + "px " + y + "px)";
    setTimeout(function () {
      view.classList.remove("on", "clip");
      view.style.transition = "";
      view.style.clipPath = "";
    }, dur + 16);
  }
  /* ---------------- footer blocks ---------------- */
  function branchChips() {
    var b = readLS("branch", SHOP.branches && SHOP.branches[0] ? SHOP.branches[0].id : null);
    return (SHOP.branches || []).map(function (x) {
      return '<button data-branch="' + esc(x.id) + '" class="' + (x.id === b ? "on" : "") + '">' + esc(x.name) + "</button>";
    }).join("");
  }
  function infoBlock() {
    var h = '<div class="card"><h4>' + esc(SHOP.name || "") + "</h4>";
    if (SHOP.hours) h += '<div class="kv"><b>المواعيد</b><span>' + esc(SHOP.hours.text) + (SHOP.hours.trial ? '<span class="tr">تجريبي</span>' : "") + "</span></div>";
    if (SHOP.delivery) h += '<div class="kv"><b>التوصيل</b><span>' + esc(SHOP.delivery.text) + (SHOP.delivery.trial ? '<span class="tr">تجريبي</span>' : "") + "</span></div>";
    if (SHOP.phone) h += '<div class="kv"><b>تليفون</b><span dir="ltr">' + esc(SHOP.phone) + "</span></div>";
    h += '<div class="br">' + branchChips() + "</div>";
    h += '<div class="acts">';
    if (SHOP.phone) h += '<a href="tel:' + esc(SHOP.phone) + '">اتصل</a>';
    if (SHOP.whatsapp) h += '<a class="pri" href="https://wa.me/' + esc(SHOP.whatsapp) + '" target="_blank" rel="noopener">واتساب</a>';
    h += "</div>";
    if (B.notes && B.notes.length) h += '<ul class="notes">' + B.notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>";
    h += '<div class="pv"><i></i> Unofficial preview</div>';
    h += '<div class="sig">Designed &amp; developed by <a href="https://wa.me/201555380638" target="_blank" rel="noopener">Tarek Hossam</a></div>';
    h += '<div class="end" style="margin-top:8px;font-size:11px;opacity:.75">' + esc(B.footerNote || "") + "</div>";
    h += "</div>";
    return h;
  }
  function homeInfo() {
    var h = "";
    if (SHOP.hours) h += '<div class="kv"><b>المواعيد</b><span>' + esc(SHOP.hours.text) + (SHOP.hours.trial ? '<span class="tr">تجريبي</span>' : "") + "</span></div>";
    if (SHOP.delivery) h += '<div class="kv"><b>التوصيل</b><span>' + esc(SHOP.delivery.text) + (SHOP.delivery.trial ? '<span class="tr">تجريبي</span>' : "") + "</span></div>";
    h += '<div class="br">' + branchChips() + "</div>";
    h += '<div class="pv"><i></i> Unofficial preview</div>';
    h += '<div class="sig">Designed &amp; developed by <a href="https://wa.me/201555380638" target="_blank" rel="noopener">Tarek Hossam</a></div>';
    return h;
  }

  /* ---------------- home ---------------- */
  function renderHome() {
    $("#odcards").innerHTML = GROUPS.map(function (g) {
      return '<button class="ocard" data-group="' + g.id + '" style="background:' + g.tint + '">' +
        '<span class="cn">' + esc(g.name) + '</span>' +
        '<span class="cc">' + num(g.items.length) + " صنف</span>" +
        '<span class="cp"><img src="' + ({n01:"px_lychee_12.webp",n03:"px_bomb_11.webp",n07:"px_croissant_18.webp",n09:"px_cinnamon_27.webp",n11:"px_mojito_47.webp"}[g.photo] || g.photo) + '" alt=""></span></button>';
    }).join("");
    $("#odhomefoot").innerHTML = homeInfo();
  }

  /* ---------------- grid ---------------- */
  function renderChips(secs, active) {
    var nav = $("#odchips");
    if (!secs || !secs.length) { nav.innerHTML = ""; app.classList.remove("haschips"); return; }
    app.classList.add("haschips");
    nav.innerHTML = secs.map(function (s) {
      return '<button class="chip ' + (s === active ? "on" : "") + '" data-sec="' + esc(s) + '">' + esc(SECT[s].name) + "</button>";
    }).join("");
    var on = $(".chip.on", nav);
    if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest", inline: "center" });
  }

  function renderGrid(group, sec) {
    var secs = group.secs.filter(function (s) { return SECT[s]; });
    sec = sec || secs[0];
    curGroup = group; curSec = sec;
    var items = SECT[sec].items;
    $("#gtitle").textContent = SECT[sec].name;
    $("#gcount").textContent = num(items.length) + " صنف";
    renderChips(secs, sec);
    var cart = readCart();
    $("#ggrid").innerHTML = items.map(function (o, i) {
      var q = cart[o.key] || 0;
      var min = o.sizes[0].price;
      var many = o.sizes.length > 1;
      return '<button class="gt stagger' + (o.pin ? " hasph" : "") + (i === 0 ? " feat" : "") + '" data-key="' + esc(o.key) + '" style="background:' + o.tint + '">' +
        '<span class="gn">' + esc(o.name) + "</span>" +
        '<span class="gp" style="color:' + deep(o.tint) + '">' + (many ? "من " : "") + jm(min) + "</span>" +
        (o.pin ? '<span class="gi"><img class="' + (/^(px_|px2_)/.test(o.pin) ? "pxp" : "cut") + '" loading="lazy" decoding="async" src="' + o.pin + '" alt=""></span>' : "") +
        '<span class="gplus ' + (q ? "has" : "") + '" data-key="' + esc(o.key) + '">' + (q > 1 ? q : "+") + "</span></button>";
    }).join("");
    $("#gfoot").innerHTML = infoBlock();
    staggerIn($$("#ggrid .gt"));
  }


  function deep(hex) {
    var h = String(hex).replace("#", "");
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    var r = parseInt(h.substr(0,2),16), g = parseInt(h.substr(2,2),16), b = parseInt(h.substr(4,2),16);
    var k = 0.52;
    r = Math.round(r*k + 43*(1-k)); g = Math.round(g*k + 10*(1-k)); b = Math.round(b*k + 74*(1-k));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function staggerIn(nodes) {
    if (reduce) { nodes.forEach(function (n) { n.classList.remove("stagger"); }); return; }
    nodes.forEach(function (n, i) {
      n.style.transitionDelay = Math.min(i * 16, 260) + "ms";
      requestAnimationFrame(function () { n.classList.add("in"); });
      setTimeout(function () { n.style.transitionDelay = ""; }, 600 + Math.min(i * 16, 260));
    });
  }

  function openGroup(g, el, sec) {
    renderGrid(g, sec);
    stack = [{ v: "home" }];
    V.grid.scrollTop = 0;
    openFrom(el, V.grid, 400);
    cur = "grid";
  }

  /* ---------------- product ---------------- */
  function setProduct(o, sizeIdx) {
    curItem = o; curSize = sizeIdx || 0;
    var size = o.sizes[curSize] || o.sizes[0];
    var many = o.sizes.length > 1;
    V.prod.style.setProperty("--tint", o.tint);
    var pimg = $("#pimg");
    pimg.style.display = "";
    pimg.onerror = function () { this.style.display = "none"; };
    pimg.onload = function () { this.style.display = ""; this.classList.toggle("lowres", this.naturalWidth > 0 && this.naturalWidth < 380); };
    V.prod.classList.toggle("nophoto", !o.pin);
    if (o.pin) { pimg.style.display = ""; pimg.src = o.pin; }
    else { pimg.removeAttribute("src"); pimg.style.display = "none"; }

    $("#pimg").className = (o.pin && /^(px_|px2_)/.test(o.pin)) ? "pxp" : "";
    if ($("#pcat")) { $("#pcat").textContent = o.pin ? "" : "من قسم " + (o.secName || ""); $("#pcat").style.display = o.pin ? "none" : "block"; }
    $("#pname").textContent = o.name;
    $("#pdesc").textContent = o.desc;
    $("#pprice").innerHTML = (many ? '<small>يبدأ من</small>' : "") + "<b>" + num(size.price) + " ج.م</b>" +
      (many ? '<small style="display:inline;margin-inline-start:6px">· ' + esc(size.label) + "</small>" : "");
    $("#padd").textContent = "أضفه لطلبي";
    $("#padd").classList.remove("did");
    renderRail(o);
    renderLayers(o);
    renderChips(curGroup ? curGroup.secs.filter(function (s) { return SECT[s]; }) : [o.sec], o.sec);
    V.prod.classList.remove("comp");
  }

  function renderRail(o) {
    var list = SECT[o.sec].items.filter(function (x) { return !!x.pin; });
    $("#prail").innerHTML = list.map(function (x) {
      return '<button class="rt ' + (x.key === o.key ? "on" : "") + '" data-key="' + esc(x.key) + '"><img src="' + x.pin + '" alt=""></button>';
    }).join("");
    $("#prail").style.display = list.length ? "" : "none";
  }

  function renderLayers(o) {
    var L = layersFor(o.sec);
    var ph = o.photo;
    $("#pexpl").innerHTML = L.map(function (_, i) {
      return '<div class="lay" data-i="' + i + '"><img src="' + ph + '" alt=""></div>';
    }).join("");
    var rows = L.map(function (name, i) {
      return '<div class="crow" style="transition-delay:' + (60 + i * 70) + 'ms"><span class="dash"></span><b>' + esc(name) + "</b></div>";
    }).join("");
    var sizeBar = "";
    if (o.sizes.length > 1) {
      sizeBar = '<div class="sizebar">' + o.sizes.map(function (s, i) {
        return '<button data-size="' + i + '" class="' + (i === curSize ? "on" : "") + '">' + esc(s.label || "عادي") + " · " + num(s.price) + "</button>";
      }).join("") + "</div>";
    } else {
      sizeBar = '<div class="sizebar"><button class="on">' + esc(o.sizes[0].label || "عادي") + " · " + num(o.sizes[0].price) + "</button></div>";
    }
    $("#players").innerHTML = rows + sizeBar + '<button class="keep" id="pkeep">خليها زي ما هي</button>';
  }

  function openItem(o, el) {
    setProduct(o, 0);
    stack = [{ v: "grid" }, { v: "home" }];
    V.prod.scrollTop = 0;
    var img = $("#pimg");
    if (!reduce) {
      img.style.transition = "none";
      img.style.transform = "scale(1.14)";
      img.style.opacity = "0";
      void img.offsetWidth;
      img.style.transition = "transform .46s cubic-bezier(.22,.86,.24,1), opacity .3s linear";
      img.style.transform = "scale(1)";
      img.style.opacity = "1";
      setTimeout(function () { img.style.transition = ""; }, 500);
      var copy = $(".pcopy");
      copy.style.opacity = "0";
      copy.style.transform = "translateY(12px)";
      setTimeout(function () {
        copy.style.transition = "opacity .26s var(--ease), transform .3s var(--ease)";
        copy.style.opacity = "1";
        copy.style.transform = "none";
      }, 140);
    }
    openFrom(el, V.prod, 400);
    cur = "prod";
  }

  function reelTo(o) {
    if (o.key === (curItem && curItem.key)) return;
    var img = $("#pimg"), copy = $(".pcopy");
    if (reduce) { setProduct(o, 0); return; }
    img.style.transition = "transform .2s ease-in, opacity .18s linear";
    img.style.transform = "translateY(-9%)";
    img.style.opacity = "0";
    copy.style.transition = "opacity .16s linear";
    copy.style.opacity = "0";
    setTimeout(function () {
      setProduct(o, 0);
      img.style.transition = "none";
      img.style.transform = "translateY(9%)";
      img.style.opacity = "0";
      void img.offsetWidth;
      img.style.transition = "transform .32s cubic-bezier(.22,.86,.24,1), opacity .24s linear";
      img.style.transform = "none";
      img.style.opacity = "1";
      copy.style.transition = "opacity .24s linear";
      copy.style.opacity = "1";
    }, 190);
  }

  function addCurrent() {
    if (!curItem) return;
    var size = curItem.sizes[curSize] || curItem.sizes[0];
    var key = curItem.key + "::" + (size.label || "");
    addKey(key, 1);
    paintCount();
    var btn = $("#padd");
    btn.classList.add("did");
    showToast(curItem.name + " اتضاف للطلب");
    setTimeout(function () { btn.classList.remove("did"); }, 1200);
  }

  /* ---------------- cart ---------------- */
  function waHref() {
    var btn = document.getElementById("cartBtn");
    if (!btn) return "";
    btn.click();
    var wa = document.getElementById("waBtn");
    var href = wa ? wa.getAttribute("href") || "" : "";
    var x = document.getElementById("sheetX");
    if (x) x.click();
    return href;
  }

  function renderCart() {
    var t = cartTotals();
    $("#csub").textContent = t.count ? num(t.count) + " صنف في الطلب" : "لسه فاضي";
    if (!t.lines.length) {
      $("#clines").innerHTML = '<div class="cempty">لسه مفيش حاجة في الطلب.<br>اختار صنف ودوس «أضفه لطلبي».</div>';
      $("#cwa").classList.add("off");
      $("#ctotal").innerHTML = "0<small>ج.م</small>";
      $("#cph").src = "g12.webp";
    } else {
      $("#clines").innerHTML = t.lines.map(function (l) {
        return '<div class="cline">' + (l.item.photo ? '<span class="cth"><img src="' + l.item.photo + '" alt=""></span>' : '') + '<div class="cn">' + esc(l.item.name) +
          (l.label ? "<small>" + esc(l.label) + "</small>" : "") + "</div>" +
          '<div class="qty"><button data-dec="' + esc(l.key) + '">−</button><span>' + l.qty + "</span>" +
          '<button data-inc="' + esc(l.key) + '">+</button></div>' +
          '<div class="lp">' + num(l.price * l.qty) + "</div></div>";
      }).join("");
      $("#cwa").classList.remove("off");
      $("#ctotal").innerHTML = num(t.total) + "<small>الإجمالي · ج.م</small>";
      var ph = t.lines[0].item.photo || "g12.webp";
      var cimg = $("#cph"); cimg.onerror = function () { this.style.visibility = "hidden"; };
      cimg.onload = function () { this.style.visibility = ""; };
      cimg.src = ph;
    }
    $("#cbr").innerHTML = branchChips();
    var href = t.lines.length ? waHref() : "";
    var a = $("#cwa");
    if (href) { a.setAttribute("href", href); a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener"); }
    else a.setAttribute("href", "https://wa.me/" + (SHOP.whatsapp || ""));
    $("#cnote").textContent = "الطلب بيتبعت على واتساب المحل — " + (SHOP.delivery ? SHOP.delivery.text + " (بيانات تجريبية)." : "");
  }

  function openCart(origin) {
    app.classList.remove("haschips");
    toast.classList.remove("on");
    renderCart();
    V.cart.scrollTop = 0;
    circleOpen(origin || $("#odcart"), V.cart, 620);
    cur = "cart";
  }

  /* ---------------- search ---------------- */
  function norm(s) {
    return String(s || "").toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, "")
      .replace(/[\u0623\u0625\u0622]/g, "\u0627")
      .replace(/\u0649/g, "\u064A").replace(/\u0629/g, "\u0647")
      .replace(/\s+/g, " ").trim();
  }
  function renderSearch(q) {
    var box = $("#odsres");
    var nq = norm(q);
    var list = !nq ? ITEMS.slice(0, 12) : ITEMS.filter(function (o) {
      return norm(o.name).indexOf(nq) >= 0 || norm(o.secName).indexOf(nq) >= 0;
    });
    if (!list.length) { box.innerHTML = '<div class="sempty">مفيش حاجة بالاسم ده. جرّب كلمة تانية.</div>'; return; }
    box.innerHTML = list.slice(0, 40).map(function (o) {
      return '<button class="osr" data-key="' + esc(o.key) + '" style="background:' + o.tint + '">' +
        '<span class="si">' + ((o.pin || o.photo) ? '<img src="' + (o.pin || o.photo) + '" alt="">' : '') + '</span>' +
        "<b>" + esc(o.name) + "</b><span>" + (o.sizes.length > 1 ? "من " : "") + jm(o.sizes[0].price) + "</span></button>";
    }).join("");
  }
  function openSearch() {
    renderSearch("");
    V.search.classList.add("on");
    if (!reduce) {
      V.search.style.transition = "none";
      V.search.style.clipPath = "inset(0 0 100% 0)";
      void V.search.offsetWidth;
      V.search.style.transition = "clip-path .26s cubic-bezier(.22,.86,.24,1)";
      V.search.style.clipPath = "inset(0 0 0 0)";
      setTimeout(function () { V.search.style.transition = ""; V.search.style.clipPath = ""; }, 300);
    }
    var q = $("#odq");
    if (q) setTimeout(function () { q.focus(); }, 120);
    cur = "search";
  }
  function closeSearch() {
    if (!reduce) {
      V.search.style.transition = "clip-path .2s ease-in";
      V.search.style.clipPath = "inset(0 0 100% 0)";
      setTimeout(function () {
        V.search.classList.remove("on");
        V.search.style.transition = "";
        V.search.style.clipPath = "";
      }, 220);
    } else V.search.classList.remove("on");
    cur = "home";
    app.classList.remove("haschips");
  }

  /* ---------------- wiring ---------------- */
  document.addEventListener("click", function (e) {
    var card = e.target.closest(".ocard");
    if (card) {
      var g = null;
      for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].id === card.dataset.group) g = GROUPS[i];
      if (g) openGroup(g, card);
      return;
    }
    var plus = e.target.closest(".gplus");
    if (plus) {
      e.stopPropagation();
      addKey(plus.dataset.key, 1);
      paintCount();
      showToast("اتضاف للطلب");
      return;
    }
    var tile = e.target.closest(".gt");
    if (tile) {
      var o = byKey[tile.dataset.key];
      if (o) openItem(o, tile);
      return;
    }
    var sr = e.target.closest(".osr");
    if (sr) {
      var so = byKey[sr.dataset.key];
      if (so) { V.search.classList.remove("on"); app.classList.remove("haschips"); stack = [{ v: "home" }]; setProduct(so, 0); V.prod.classList.add("on"); cur = "prod"; }
      return;
    }
    var chip = e.target.closest(".chip");
    if (chip && chip.dataset.sec) {
      renderGrid(curGroup || { secs: [chip.dataset.sec] }, chip.dataset.sec);
      return;
    }
    var rt = e.target.closest(".rt");
    if (rt) { var ro = byKey[rt.dataset.key]; if (ro) reelTo(ro); return; }
    if (e.target.closest("#padd")) { addCurrent(); return; }
    if (e.target.closest("#pcomp")) {
      V.prod.classList.add("comp");
      return;
    }
    if (e.target.closest("#pkeep")) {
      V.prod.classList.remove("comp");
      return;
    }
    var sz = e.target.closest("[data-size]");
    if (sz) {
      curSize = +sz.dataset.size;
      $$("[data-size]", $("#players")).forEach(function (b) { b.classList.toggle("on", +b.dataset.size === curSize); });
      var s = curItem.sizes[curSize];
      $("#pprice").innerHTML = (curItem.sizes.length > 1 ? '<small>يبدأ من</small>' : "") + "<b>" + num(s.price) + " ج.م</b>" +
        (curItem.sizes.length > 1 ? '<small style="display:inline;margin-inline-start:6px">· ' + esc(s.label) + "</small>" : "");
      return;
    }
    var inc = e.target.closest("[data-inc]");
    if (inc) { addKey(inc.dataset.inc, 1); renderCart(); paintCount(); return; }
    var dec = e.target.closest("[data-dec]");
    if (dec) { addKey(dec.dataset.dec, -1); renderCart(); paintCount(); return; }
    var br = e.target.closest("[data-branch]");
    if (br) {
      bridge("data-branch", br.dataset.branch);
      var cur2 = br.dataset.branch;
      $$("[data-branch]").forEach(function (b) { b.classList.toggle("on", b.dataset.branch === cur2); });
      if (cur === "cart") renderCart();
      return;
    }
  });

  $("#odcart").addEventListener("click", function () { openCart($("#odcart")); });
  $("#odsrch").addEventListener("click", openSearch);
  $("#sqx").addEventListener("click", closeSearch);
  $("#odmenu").addEventListener("click", function () {
    openGroup(GROUPS[0], $("#odmenu"), "bomb");
  });
  $("#odq").addEventListener("input", function () { renderSearch(this.value); });
  $("#cback").addEventListener("click", function () {
    circleClose($("#odcart"), V.cart, 440);
    cur = "home";
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (V.prod.classList.contains("comp")) { V.prod.classList.remove("comp"); return; }
    if (cur === "search") closeSearch();
    else if (cur === "cart") { circleClose($("#odcart"), V.cart, 440); cur = "home"; }
  });

  renderHome();
  paintCount();

  /* ---------------- demo / capture hooks ---------------- */
  window.OD = {
    home: function () {
      V.grid.classList.remove("on"); V.prod.classList.remove("on");
      V.cart.classList.remove("on"); V.search.classList.remove("on");
      V.prod.classList.remove("comp");
      app.classList.remove("haschips");
      cur = "home";
    },
    group: function (id, sec) {
      var g = null;
      for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].id === id) g = GROUPS[i];
      if (!g) return;
      var card = $('.ocard[data-group="' + id + '"]');
      openGroup(g, card, sec);
    },
    item: function (key) {
      var o = byKey[key];
      if (!o) return;
      var tile = $('.gt[data-key="' + key.replace(/"/g, "") + '"]');
      openItem(o, tile);
    },
    comp: function () { if (curItem) { V.prod.classList.add("comp"); } },
    size: function (i) {
      var b = $('[data-size="' + i + '"]');
      if (b) b.click();
    },
    keep: function () { V.prod.classList.remove("comp"); },
    add: function () { addCurrent(); },
    cart: function () { openCart($("#odcart")); },
    back: function () { circleClose($("#odcart"), V.cart, 440); cur = "home"; },
    search: function (q) { openSearch(); if (q) { $("#odq").value = q; renderSearch(q); } },
    ready: true,
    state: function () { return { cur: cur, item: curItem && curItem.name, cart: cartTotals().count }; }
  };
})();
