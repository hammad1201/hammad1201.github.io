(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, p) { return (p || document).querySelector(s); };
  var $$ = function (s, p) { return Array.prototype.slice.call((p || document).querySelectorAll(s)); };

  /* Pop-ups */
  function openDialog(id) { var d = document.getElementById('d-' + id); if (d) d.showModal(); }
  $$('[data-open]').forEach(function (a) {
    a.addEventListener('click', function (ev) { ev.preventDefault(); openDialog(a.dataset.open); });
  });
  $$('dialog').forEach(function (d) {
    $('.x', d).addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (ev) { if (ev.target === d) d.close(); });
  });

  /* Letters that widen near the pointer (Archivo's width axis) */
  function flexType(host, letters, base, sweep) {
    if (still) return;
    var cur = letters.map(function () { return 0; }), point = null, raf = 0;
    function centres() {
      return letters.map(function (l) { var r = l.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.height]; });
    }
    function frame() {
      raf = 0;
      var c = centres(), moving = false;
      letters.forEach(function (l, i) {
        var t = 0;
        if (point) {
          var dx = (point[0] - c[i][0]) / (c[i][2] * .85), dy = (point[1] - c[i][1]) / (c[i][2] * .8);
          t = Math.exp(-(dx * dx + dy * dy));
        }
        cur[i] += (t - cur[i]) * .16;
        if (Math.abs(t - cur[i]) > .004) moving = true; else cur[i] = t;
        l.style.setProperty('--w', (100 + 25 * cur[i] - (point ? 16 * (1 - cur[i]) : 0)).toFixed(1));
        l.style.setProperty('--g', Math.round(base + 190 * cur[i]));
      });
      if (moving) kick();
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    host.addEventListener('pointermove', function (ev) { point = [ev.clientX, ev.clientY]; kick(); });
    host.addEventListener('pointerleave', function () { point = null; kick(); });
    if (sweep) {
      var t0 = 0;
      (document.fonts && document.fonts.ready || Promise.resolve()).then(function () {
        requestAnimationFrame(function step(t) {
          if (!t0) t0 = t;
          var k = (t - t0) / 1500, r = host.getBoundingClientRect(), box = letters[0].parentNode.parentNode.getBoundingClientRect();
          if (k < 1) { point = [r.left + box.width * (k * 1.2 - .1), box.top + box.height / 2]; kick(); requestAnimationFrame(step); }
          else { point = null; kick(); }
        });
      });
    }
  }
  function split(el) {
    var t = el.textContent; el.textContent = '';
    t.split('').forEach(function (c) { var i = document.createElement('i'); i.textContent = c; el.appendChild(i); });
  }
  $('.name').setAttribute('aria-hidden', 'true');
  $$('.name .wd').forEach(split);
  $$('.flex').forEach(function (f) { f.setAttribute('aria-label', f.textContent); split($('span', f)); });
  var hero = $('.hero'), me = $('.me');
  flexType(hero, $$('.name i'), 640, true);
  $$('.flex').forEach(function (f) { flexType(f, $$('i', f), 620, false); });
  if (!still) hero.addEventListener('pointermove', function (ev) {
    if (ev.pointerType === 'mouse') me.style.setProperty('--px', ((.5 - ev.clientX / innerWidth) * 22).toFixed(1) + 'px');
  });

  /* Project picker */
  var work = $('#work'), drum = $('.drum'), wheel = $('.wheel'), tilt = $('.tilt'), stage = $('.stage');
  var list = [], rows = [], sets = [], cur = 0, active = -1, raf = 0, rowH = 60, STEP = .5;
  var THETA = 19;

  function part(spec, cls, links) {
    if (!spec) return null;
    var el;
    if (spec === 'i') {
      el = document.createElement('div'); el.className = 'obj icons ' + cls;
      links.forEach(function (l) {
        if (!l.i) return;
        var a = document.createElement('a'); a.href = l.u; a.tabIndex = -1; a.title = l.t + ', ' + l.s;
        a.innerHTML = '<b></b><b></b><b></b><b></b><img alt="" src="img/' + l.i + '.webp">';
        el.appendChild(a);
      });
      return el;
    }
    var kind = spec[0], src = 'img/' + spec.slice(2) + '.webp', im = new Image();
    im.alt = ''; im.decoding = 'async'; im.src = src;
    el = document.createElement('div');
    if (kind === 's') {
      el.className = 'obj phone ' + cls;
      el.innerHTML = '<b></b><b></b><b></b><b></b><b></b><b></b><div class="glass"></div>';
      el.lastChild.appendChild(im);
    } else {
      el.className = 'obj ' + (kind === 'w' ? 'win ' : 'shot ') + cls;
      el.appendChild(im);
      if (kind === 'p') im.addEventListener('load', function () { if (im.naturalHeight > im.naturalWidth) el.classList.add('tall'); });
    }
    return el;
  }
  function makeSet(p) {
    var s = document.createElement('div'); s.className = 'set';
    s.style.setProperty('--s', p.shape);
    if (p.fit) { s.classList.add('fit'); s.style.setProperty('--fill', p.fit); }
    if (p.back) s.classList.add(p.front[0] === 'p' ? 'photos' : p.back[0] === 's' ? 'duo' : 'pair');
    [part(p.back, 'back', p.links), part(p.front, 'front', p.links)].forEach(function (x) { if (x) s.appendChild(x); });
    tilt.appendChild(s);
    return s;
  }
  function measure() {
    var h = wheel.clientHeight || 400, small = innerWidth <= 820;
    rowH = Math.max(small ? 44 : 54, Math.min(h / (small ? 4 : 6), innerWidth * .064));
    work.style.setProperty('--rh', rowH + 'px');
    if (!work.classList.contains('as-list')) work.style.height = (1 + STEP * (list.length - 1)) * innerHeight + 'px';
    else work.style.height = '';
  }
  function fill(f) {
    list = PROJECTS.filter(function (p) { return f === 'all' || p.tags.indexOf(f) >= 0; });
    drum.textContent = ''; tilt.textContent = ''; sets = [];
    rows = list.map(function (p, i) {
      var li = document.createElement('li'); li.textContent = p.t;
      li.addEventListener('click', function () { if (dragged) return; if (i === active) details(p); else go(i); });
      drum.appendChild(li);
      sets.push(null);
      return li;
    });
    $$('.list li').forEach(function (li) { li.hidden = f !== 'all' && li.dataset.tags.split(' ').indexOf(f) < 0; });
    active = -1; measure();
  }
  function details(p) {
    if (p.id === 'bayut') $('#bayut').scrollIntoView(); else openDialog(p.id);
  }
  function go(i) {
    i = Math.max(0, Math.min(list.length - 1, i));
    scrollTo({ top: work.offsetTop + i * STEP * innerHeight, behavior: still ? 'auto' : 'smooth' });
  }
  function target() {
    var raw = (scrollY - work.offsetTop) / (STEP * innerHeight);
    raw = Math.max(0, Math.min(list.length - 1, raw));
    var b = Math.floor(raw), f = (raw - b - .28) / .44;
    f = Math.max(0, Math.min(1, f));
    return b + f * f * (3 - 2 * f);
  }
  function setActive(i) {
    active = i;
    var p = list[i];
    work.style.setProperty('--c', p.bg);
    work.style.setProperty('--t', p.tone === 'light' ? '#fff' : '#101214');
    $('.place').textContent = p.place; $('.role2').textContent = p.role; $('.tech').textContent = p.tech;
    var ln = $('.info .ln'); ln.textContent = '';
    var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Details';
    b.addEventListener('click', function () { details(p); }); ln.appendChild(b);
    p.links.forEach(function (l) {
      var a = document.createElement('a'); a.href = l.u;
      if (l.i) {
        a.className = 'store';
        var im = new Image(); im.src = 'img/' + l.i + '.webp'; im.alt = ''; a.appendChild(im);
        var sp = document.createElement('span'), b2 = document.createElement('b'); b2.textContent = l.t; sp.appendChild(b2); sp.appendChild(document.createTextNode(l.s)); a.appendChild(sp);
      } else a.textContent = l.t;
      ln.appendChild(a);
    });
  }
  function draw() {
    raf = 0;
    if (!list.length || work.classList.contains('as-list')) return;
    var t = target();
    cur = still ? t : cur + (t - cur) * .2;
    if (Math.abs(t - cur) < .0008) cur = t;
    var R = rowH / (2 * Math.tan(THETA * Math.PI / 360));
    rows.forEach(function (li, i) {
      var d = i - cur, a = Math.abs(d);
      if (a > 4.2) { li.style.visibility = 'hidden'; return; }
      li.style.visibility = 'visible';
      li.style.transform = 'translateZ(' + -R + 'px) rotateX(' + (-d * THETA) + 'deg) translateZ(' + R + 'px)';
      li.style.opacity = a < 1 ? 1 - .62 * a : Math.max(.06, .38 - (a - 1) * .11);
      var k = Math.max(0, 1 - a);
      li.style.fontVariationSettings = '"wdth" ' + (88 + 20 * k).toFixed(1) + ',"wght" ' + Math.round(440 + 200 * k);
      if (a < 1.6 && !sets[i]) sets[i] = makeSet(list[i]);
      var s = sets[i];
      if (s) {
        s.style.visibility = a < 1 ? 'visible' : 'hidden';
        if (a < 1) {
          s.style.transform = 'translate3d(0,' + (d * 82) + '%,' + (-a * 260) + 'px) rotateX(' + (-d * 52) + 'deg)';
          s.style.opacity = Math.max(0, 1 - a * a * 1.3);
        }
      }
    });
    sets.forEach(function (s, i) { if (s && Math.abs(i - cur) >= 1) s.style.visibility = 'hidden'; });
    var n = Math.round(cur);
    if (n !== active) setActive(n);
    sets.forEach(function (s, i) { if (s) s.classList.toggle('on', Math.abs(i - cur) < .25); });
    if (cur !== t) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(draw); }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', function () { measure(); kick(); });

  var down = null, dragged = false;
  wheel.addEventListener('pointerdown', function (ev) { if (ev.pointerType === 'mouse') { down = ev.clientY; dragged = false; } });
  addEventListener('pointermove', function (ev) {
    if (down === null) return;
    var dy = ev.clientY - down;
    if (!dragged && Math.abs(dy) < 5) return;
    dragged = true; down = ev.clientY;
    scrollBy({ top: -dy * STEP * innerHeight / rowH, behavior: 'instant' });
  });
  addEventListener('pointerup', function () { down = null; setTimeout(function () { if (dragged) { dragged = false; go(active); } }, 0); });
  wheel.addEventListener('keydown', function (ev) {
    var k = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
    if (k) { ev.preventDefault(); go(active + k); } else if (ev.key === 'Enter') details(list[active]);
  });
  if (!still && matchMedia('(hover:hover)').matches) work.addEventListener('pointermove', function (ev) {
    tilt.style.setProperty('--ry', ((ev.clientX / innerWidth - .5) * 16).toFixed(2) + 'deg');
    tilt.style.setProperty('--rx', ((.5 - ev.clientY / innerHeight) * 11).toFixed(2) + 'deg');
  });

  var filters = $$('.filter button');
  filters.forEach(function (b) {
    b.addEventListener('click', function () {
      filters.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      fill(b.dataset.f); cur = 0;
      if (!work.classList.contains('as-list')) scrollTo({ top: work.offsetTop, behavior: 'instant' });
      kick();
    });
  });
  var mode = $('.mode');
  mode.addEventListener('click', function () {
    var l = work.classList.toggle('as-list');
    mode.textContent = l ? 'View as picker' : 'View as list';
    measure();
    scrollTo({ top: work.offsetTop, behavior: 'instant' });
    kick();
  });
  fill('all'); draw();
  if (document.fonts) document.fonts.ready.then(function () { measure(); kick(); });
})();
