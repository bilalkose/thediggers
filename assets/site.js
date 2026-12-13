(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* Mobile menu */
  var burger = $('#burger'), links = $('#navLinks');
  if (burger && links) {
    burger.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { links.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* Hero film: plays muted on a loop, with a pause button */
  var film = $('#film'), filmBtn = $('#filmBtn');
  if (film && filmBtn) {
    film.removeAttribute('controls');
    var label = function () { filmBtn.textContent = film.paused ? 'Play film' : 'Pause film'; };
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { film.pause(); }
    filmBtn.addEventListener('click', function () {
      if (film.paused) { film.play(); } else { film.pause(); }
    });
    film.addEventListener('play', label);
    film.addEventListener('pause', label);
    label();
  }

  /* Booking form (home page only) */
  var form = $('#bookingForm');
  if (form) {
    var pick = function (sel, text) {
      if (!sel || !text) { return; }
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].text === text) { sel.selectedIndex = i; break; }
      }
    };
    var pkgSel = $('#f-pkg'), evSel = $('#f-event');
    $$('[data-pkg]').forEach(function (a) {
      a.addEventListener('click', function () { pick(pkgSel, a.getAttribute('data-pkg')); });
    });
    // Links from other pages: /?event=corporate#book or /?package=grand#book
    var pkgs = { 'compact': 'Compact Site (3 x 4 m)', 'grand': 'Grand Site (4 x 6 m)', 'challenge': 'Team Challenge (10 to 20 people)' };
    var events = {
      'birthday': 'Birthday party', 'corporate': 'Corporate event or Christmas party',
      'wedding': 'Wedding', 'festival': 'School fair, festival or community event'
    };
    var q = location.search, m;
    m = /[?&]package=([a-z-]+)/.exec(q);
    if (m) { pick(pkgSel, pkgs[m[1]]); pick(evSel, events[m[1]]); }
    m = /[?&]event=([a-z-]+)/.exec(q);
    if (m) { pick(evSel, events[m[1]]); }

    var dateInput = $('#f-date');
    if (dateInput) {
      var d = new Date();
      dateInput.min = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    }

    var err = $('#formErr');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('#sendBtn');
      btn.disabled = true; btn.textContent = 'Sending...';
      if (err) { err.hidden = true; }
      var data = new URLSearchParams(new FormData(form)).toString();
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: data })
        .then(function (r) {
          if (!r.ok) { throw new Error('bad status'); }
          window.location.href = '/thank-you/';
        })
        .catch(function () {
          btn.disabled = false; btn.textContent = 'Send my enquiry';
          if (err) { err.hidden = false; err.focus(); }
        });
    });
  }

  /* Fleet carousel: native swipe/scroll; arrows move one card at a time */
  var track = $('#fleetTrack');
  if (track) {
    var prev = $('#fPrev'), next = $('#fNext');
    var step = function () {
      var c = $('.fleet-card', track);
      return c ? c.getBoundingClientRect().width + 18 : 280;
    };
    var sync = function () {
      if (!prev || !next) { return; }
      prev.disabled = track.scrollLeft < 8;
      next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8;
    };
    var go = function (dir) {
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollBy({ left: dir * step(), behavior: reduce ? 'auto' : 'smooth' });
    };
    if (prev) { prev.addEventListener('click', function () { go(-1); }); }
    if (next) { next.addEventListener('click', function () { go(1); }); }
    track.addEventListener('scroll', function () { window.requestAnimationFrame(sync); }, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { go(1); }
      if (e.key === 'ArrowLeft') { go(-1); }
    });
    window.addEventListener('resize', sync);
    sync();
  }

  /* ---- crane lift scene (GSAP + ScrollTrigger) ---- */
  var lift = $('.lift');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (lift && window.gsap && window.ScrollTrigger && !reduce) {
    var G = window.gsap, ST = window.ScrollTrigger;
    G.registerPlugin(ST);
    ST.config({ ignoreMobileResize: true });
    var stage = lift.querySelector('.lift-stage'), inner = lift.querySelector('.lift-in');
    var crane = lift.querySelector('.crane'), load = lift.querySelector('.load'), board = lift.querySelector('.board');
    var head = lift.querySelector('.lift-h'), copy = lift.querySelector('.lift-copy'), hint = lift.querySelector('.lift-hint');
    var trolley = crane.querySelector('#trolley'), fall = crane.querySelector('#fall'), hook = crane.querySelector('#hookgrp');
    var ropeA = crane.querySelector('#ropeA'), ropeB = crane.querySelector('#ropeB'), drum = crane.querySelector('#drum');
    var nav = document.querySelector('.nav');
    var VBH = 1320, PIV = 340, HOOK = 86, ROPE_MIN = 40;
    var L = {}, P = { t: 120, len: 900 };
    var th = 0, om = 0, px = null, pv = 0, acc = 0;
    lift.classList.add('lift-on');

    var layout = function () {
      var navH = nav ? nav.offsetHeight : 0;
      document.documentElement.style.setProperty('--navh', navH + 'px');
      var W = inner.clientWidth, H = stage.clientHeight, desk = window.innerWidth > 900;
      lift.classList.toggle('mast-banner', desk);
      head.style.cssText = '';
      var s;
      board.classList.remove('compact', 'tiny');
      crane.style.top = ''; crane.style.bottom = ''; crane.style.right = '';
      var cb = copy.offsetTop + copy.offsetHeight;
      if (desk) { s = (H * 0.97) / VBH; }
      else { s = Math.max(0.3, Math.min(0.5, (W * 0.98) / 1000)); }
      crane.style.height = (VBH * s) + 'px';
      crane.style.width = (1000 * s) + 'px';
      if (!desk) { crane.style.top = (cb + 6 - 70 * s) + 'px'; crane.style.bottom = 'auto'; crane.style.right = ((W - 1000 * s) / 2) + 'px'; }
      var ir = inner.getBoundingClientRect(), cr = crane.getBoundingClientRect();
      L.s = s; L.ox = cr.left - ir.left; L.oy = cr.top - ir.top; L.W = W; L.H = H; L.desk = desk;
      var mastLeft = L.ox + 716 * s, bw, bh;
      var minHook = L.oy + (PIV + ROPE_MIN + HOOK) * s;
      if (desk) {
        var copyRight = copy.offsetLeft + copy.offsetWidth;
        bw = Math.max(330, Math.min(460, mastLeft - 18 - (copyRight + 28)));
        if (mastLeft - 18 - bw < 24) { bw = mastLeft - 42; }
        load.style.width = bw + 'px';
        L.t1 = Math.min(700, Math.max(150, (mastLeft - 18 - bw / 2 - L.ox) / s));
        L.t0 = 120;
        var availH = (1236 - 452) * s;
        var fs = Math.min(((1000 - 838) * s - 22) / 1.18, (availH - 64) / 6.2, 64);
        head.style.fontSize = Math.max(24, fs) + 'px';
        head.style.left = (L.ox + 842 * s) + 'px';
        head.style.top = (L.oy + 452 * s) + 'px';
        bh = load.offsetHeight;
        if (minHook + bh > H - 18) { board.classList.add('compact'); bh = load.offsetHeight; }
      } else {
        bw = Math.min(W - 6, 440);
        load.style.width = bw + 'px';
        L.t1 = L.t0 = Math.min(700, Math.max(150, (W / 2 - L.ox) / s));
        board.classList.add('compact');
        bh = load.offsetHeight;
        if (minHook + bh > H - 14) { board.classList.add('tiny'); bh = load.offsetHeight; }
      }
      L.bw = bw;
      var hookY = Math.max(minHook, Math.min(minHook + 36, H - 22 - bh));
      L.len1 = (hookY - L.oy) / s - PIV - HOOK;
      L.len0 = (H + 40 - L.oy) / s - PIV - HOOK;
    };

    var render = function () {
      var t = P.t, len = P.len, deg = th * 57.2958, s = L.s;
      trolley.setAttribute('transform', 'translate(' + t.toFixed(2) + ' 0)');
      fall.setAttribute('transform', 'translate(' + t.toFixed(2) + ' ' + PIV + ') rotate(' + deg.toFixed(3) + ')');
      ropeA.setAttribute('y2', len.toFixed(2)); ropeB.setAttribute('y2', len.toFixed(2));
      hook.setAttribute('transform', 'translate(0 ' + len.toFixed(2) + ')');
      drum.setAttribute('transform', 'rotate(' + (-len * 1.4).toFixed(1) + ' 872 299)');
      var d = len + HOOK;
      var hx = L.ox + (t - d * Math.sin(th)) * s, hy = L.oy + (PIV + d * Math.cos(th)) * s;
      load.style.transform = 'translate3d(' + (hx - L.bw / 2).toFixed(2) + 'px,' + hy.toFixed(2) + 'px,0) rotate(' + deg.toFixed(3) + 'deg)';
    };

    var W0 = 2 * Math.PI / 1.9, Z = 0.11;
    var tick = function (time, dtMs) {
      var dt = Math.min(0.05, Math.max(0.001, dtMs / 1000));
      if (px === null) { px = P.t; }
      var v = (P.t - px) / dt; px = P.t;
      var a = (v - pv) / dt; pv = v;
      acc += (a - acc) * 0.25;
      var alpha = -W0 * W0 * th - 2 * Z * W0 * om - acc * 0.0011;
      om += alpha * dt; th += om * dt;
      if (th > 0.17) { th = 0.17; om = 0; } if (th < -0.17) { th = -0.17; om = 0; }
      render();
    };

    layout();
    P.t = L.t0; P.len = L.len0; render();

    var tl = G.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: lift, pin: stage, start: function () { return 'top ' + (nav ? nav.offsetHeight : 0); },
        end: function () { return '+=' + Math.round(L.H * (L.desk ? 1.5 : 1.25)); },
        scrub: 0.9, invalidateOnRefresh: true,
        onRefreshInit: layout
      }
    });
    tl.fromTo(P, { len: function () { return L.len0; } }, { len: function () { return L.len1 + (L.len0 - L.len1) * 0.18; }, ease: 'power1.inOut', duration: 0.5 }, 0)
      .fromTo(P, { t: function () { return L.t0; } }, { t: function () { return L.t1; }, ease: 'power2.inOut', duration: 0.5 }, 0.22)
      .to(P, { len: function () { return L.len1; }, ease: 'power2.out', duration: 0.24 }, 0.5)
      .to(hint, { autoAlpha: 0, duration: 0.05 }, 0.02)
      .to({}, { duration: 0.2 }, 0.8);

    ST.create({
      trigger: lift, start: 'top bottom', end: 'bottom top',
      onToggle: function (self) { if (self.isActive) { px = null; G.ticker.add(tick); } else { G.ticker.remove(tick); render(); } }
    });
    window.addEventListener('load', function () { ST.refresh(); });
  }
})();
