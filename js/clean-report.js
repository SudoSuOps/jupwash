/* Jupiter Power Wash: Clean Report renderer.
 * One renderer for the sample page and for real reports, so the sample IS the product.
 * Every crew-entered value is written with textContent (never innerHTML).
 * Metered fields are optional: a reading only shows when the crew entered one. */
(function () {
  'use strict';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }
  function isNum(v) { return typeof v === 'number' && isFinite(v) && v >= 0; }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? MONTHS[Number(m[2]) - 1] + ' ' + Number(m[3]) + ', ' + m[1] : '';
  }
  function fmtMonth(iso) {
    var m = /^(\d{4})-(\d{2})/.exec(iso || '');
    return m ? MONTHS[Number(m[2]) - 1] + ' ' + m[1] : '';
  }
  function fmtTime(hhmm) {
    var m = /^(\d{2}):(\d{2})$/.exec(hhmm || '');
    if (!m) return '';
    var h = Number(m[1]), ap = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return h + ':' + m[2] + ' ' + ap;
  }
  function minutesBetween(a, b) {
    var x = /^(\d{2}):(\d{2})$/.exec(a || ''), y = /^(\d{2}):(\d{2})$/.exec(b || '');
    if (!x || !y) return null;
    var d = (Number(y[1]) * 60 + Number(y[2])) - (Number(x[1]) * 60 + Number(x[2]));
    return d > 0 ? d : null;
  }
  function fmtDuration(min) { return Math.floor(min / 60) + 'h ' + String(min % 60).padStart(2, '0') + 'm'; }
  function svgIcon(path) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '2'); s.setAttribute('aria-hidden', 'true');
    path.split('|').forEach(function (d) { var p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); s.appendChild(p); });
    return s;
  }
  var ICON = {
    check: 'M20 6L9 17l-5-5',
    water: 'M12 2.7C9 7 6 10.3 6 14a6 6 0 0 0 12 0c0-3.7-3-7-6-11.3z',
    bolt: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
    clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z|M12 6v6l4 2',
    plug: 'M9 2v6|M15 2v6|M6 8h12v4a6 6 0 0 1-12 0z|M12 18v4',
    battery: 'M17 7H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1z|M22 11v2|M6 10v4|M10 10v4',
    cal: 'M3 6h18v15H3z|M16 3v6|M8 3v6|M3 10h18',
    shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    thermo: 'M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z',
    wind: 'M3 8h11a3 3 0 1 0-3-3|M3 16h15a3 3 0 1 1-3 3|M3 12h8',
    air: 'M4 12h10|M4 8h14|M4 16h7|M18 16a2 2 0 1 0 2-2'
  };

  function metric(icon, value, unit, label, source) {
    var c = el('div', 'cr-metric');
    var i = el('div', 'cr-metric-icon'); i.appendChild(svgIcon(ICON[icon]));
    var v = el('div', 'cr-metric-value' + (/^\d/.test(value) ? '' : ' cr-metric-text')); v.appendChild(document.createTextNode(value));
    if (unit) v.appendChild(el('span', 'cr-unit', unit));
    return add(c, i, v, el('div', 'cr-metric-label', label), source ? el('div', 'cr-metric-source', source) : null);
  }

  function section(title, sub) {
    var s = el('section', 'cr-section');
    var h = el('div', 'cr-section-head');
    add(h, el('h2', null, title), sub ? el('p', null, sub) : null);
    s.appendChild(h);
    return s;
  }

  window.renderCleanReport = function (data, root) {
    root.textContent = '';
    var doc = el('article', 'cr');
    doc.setAttribute('aria-label', 'Clean Report');

    // Header
    var head = el('header', 'cr-head');
    var brand = el('div', 'cr-brand');
    var logo = el('img'); logo.src = '/images/brand/jpw-roundel.svg'; logo.alt = ''; logo.width = 64; logo.height = 64;
    var bt = el('div');
    add(bt, el('div', 'cr-kicker', 'Jupiter Power Wash'), el('h1', 'cr-title', 'Clean Report'));
    add(brand, logo, bt);
    var meta = el('div', 'cr-head-meta');
    if (data.sample) meta.appendChild(el('span', 'cr-badge', 'Sample report'));
    add(meta, el('div', 'cr-id', data.id || ''), el('div', 'cr-date', fmtDate(data.date)));
    add(head, brand, meta);
    doc.appendChild(head);

    // Summary strip
    var mins = minutesBetween(data.start, data.end);
    var strip = el('div', 'cr-strip');
    function stripItem(k, v) { if (!v) return null; var d = el('div'); add(d, el('span', null, k), el('strong', null, v)); return d; }
    add(strip,
      stripItem('Home', data.home),
      stripItem('Visit', data.visit),
      stripItem('On site', mins ? fmtTime(data.start) + ' to ' + fmtTime(data.end) : ''),
      stripItem('Crew', data.crew));
    doc.appendChild(strip);

    // Measured
    var metrics = el('div', 'cr-metrics');
    if (mins) metrics.appendChild(metric('clock', fmtDuration(mins), '', 'Time on site', 'Crew clock-in and clock-out'));
    if (isNum(data.water_gal)) metrics.appendChild(metric('water', String(Math.round(data.water_gal)), 'gal', 'Water used', 'Measured by our inline flow meter'));
    if (isNum(data.energy_kwh)) metrics.appendChild(metric('bolt', data.energy_kwh.toFixed(1), 'kWh', 'Electricity used', 'Measured at the washer'));
    if (data.power === 'outlet' || data.power === 'battery') {
      metrics.appendChild(metric(data.power === 'outlet' ? 'plug' : 'battery',
        data.power === 'outlet' ? 'Your outlet' : 'Our batteries', '', 'Power source',
        data.power === 'outlet' ? 'Electric washers, no gas engine at your home' : 'Charged battery stations, no gas engine at your home'));
    }
    if (metrics.childNodes.length) {
      var ms = section('By the numbers', 'What this clean took, measured on site.');
      ms.appendChild(metrics);
      doc.appendChild(ms);
    }

    // Surfaces
    if (data.surfaces && data.surfaces.length) {
      var ss = section('What we cleaned');
      var ul = el('ul', 'cr-surfaces');
      data.surfaces.forEach(function (s) {
        var li = el('li');
        var ic = el('span', 'cr-check'); ic.appendChild(svgIcon(ICON.check));
        var tx = el('div');
        add(tx, el('strong', null, s.name), s.note ? el('p', null, s.note) : null);
        add(li, ic, tx);
        ul.appendChild(li);
      });
      ss.appendChild(ul);
      doc.appendChild(ss);
    }

    // Before / after
    if (data.photos && data.photos.length) {
      var ps = section('Before and after', data.photos_are_illustrations ? 'Illustrations shown in this sample. Real reports carry the crew’s own photos.' : '');
      data.photos.forEach(function (p) {
        var pair = el('figure', 'cr-pair');
        ['before', 'after'].forEach(function (k) {
          if (!p[k]) return;
          var f = el('div', 'cr-shot');
          var img = el('img', p[k].cls === 'grime' ? 'cr-grime' : null); img.src = p[k].src; img.alt = p[k].alt || ''; img.loading = 'lazy'; img.decoding = 'async';
          add(f, img, el('span', 'cr-shot-tag', k === 'before' ? 'Before' : 'After'));
          pair.appendChild(f);
        });
        if (p.caption) pair.appendChild(el('figcaption', null, p.caption));
        ps.appendChild(pair);
      });
      doc.appendChild(ps);
    }

    // Products + equipment
    if ((data.cleaners && data.cleaners.length) || (data.equipment && data.equipment.length)) {
      var cs = section('How we cleaned it');
      var grid = el('div', 'cr-two');
      if (data.equipment && data.equipment.length) {
        var e = el('div', 'cr-card'); e.appendChild(el('h3', null, 'Equipment'));
        var eu = el('ul'); data.equipment.forEach(function (x) { eu.appendChild(el('li', null, x)); });
        add(e, eu); grid.appendChild(e);
      }
      if (data.cleaners && data.cleaners.length) {
        var c = el('div', 'cr-card'); c.appendChild(el('h3', null, 'Cleaners'));
        var cu = el('ul'); data.cleaners.forEach(function (x) { cu.appendChild(el('li', null, x)); });
        add(c, cu); grid.appendChild(c);
      }
      cs.appendChild(grid);
      doc.appendChild(cs);
    }

    // Smart Home Care readings (pilot homes only)
    var sn = data.sensors;
    if (sn) {
      var hs = section('Smart Home Care', 'Readings from the sensors in this home' + (sn.period ? ' (' + sn.period + ')' : '') + '.');
      var hg = el('div', 'cr-sensors');
      if (sn.leaks && sn.leaks.length) {
        var lc = el('div', 'cr-card cr-sensor');
        var lh = el('h3'); lh.appendChild(svgIcon(ICON.water)); lh.appendChild(document.createTextNode('Leak sensors'));
        lc.appendChild(lh);
        var lu = el('ul', 'cr-status');
        sn.leaks.forEach(function (l) {
          var li = el('li');
          add(li, el('span', null, l.place), el('strong', l.ok ? 'ok' : 'alert', l.ok ? 'Dry' : 'Water found'));
          lu.appendChild(li);
        });
        lc.appendChild(lu); hg.appendChild(lc);
      }
      if (sn.indoor) {
        var ic2 = el('div', 'cr-card cr-sensor');
        var ih = el('h3'); ih.appendChild(svgIcon(ICON.thermo)); ih.appendChild(document.createTextNode('Temperature and humidity'));
        ic2.appendChild(ih);
        var iu = el('ul', 'cr-status');
        if (isNum(sn.indoor.temp_f)) { var a = el('li'); add(a, el('span', null, 'Indoor temperature'), el('strong', null, sn.indoor.temp_f + '°F')); iu.appendChild(a); }
        if (isNum(sn.indoor.humidity_pct)) { var b = el('li'); add(b, el('span', null, 'Indoor humidity'), el('strong', sn.indoor.humidity_pct <= 60 ? 'ok' : 'alert', sn.indoor.humidity_pct + '%')); iu.appendChild(b); }
        ic2.appendChild(iu);
        if (sn.indoor.note) ic2.appendChild(el('p', 'cr-note', sn.indoor.note));
        hg.appendChild(ic2);
      }
      if (sn.air) {
        var ac = el('div', 'cr-card cr-sensor');
        var ah = el('h3'); ah.appendChild(svgIcon(ICON.air)); ah.appendChild(document.createTextNode('Air quality'));
        ac.appendChild(ah);
        var au = el('ul', 'cr-status');
        var al = el('li'); add(al, el('span', null, 'Indoor air'), el('strong', 'ok', sn.air.label)); au.appendChild(al);
        ac.appendChild(au);
        if (sn.air.note) ac.appendChild(el('p', 'cr-note', sn.air.note));
        hg.appendChild(ac);
      }
      if (sn.weather) {
        var wc = el('div', 'cr-card cr-sensor');
        var wh = el('h3'); wh.appendChild(svgIcon(ICON.wind)); wh.appendChild(document.createTextNode('Weather at this home'));
        wc.appendChild(wh);
        var wu = el('ul', 'cr-status');
        if (isNum(sn.weather.rain_in)) { var r = el('li'); add(r, el('span', null, 'Rain, last 7 days'), el('strong', null, sn.weather.rain_in + ' in')); wu.appendChild(r); }
        if (isNum(sn.weather.gust_mph)) { var g = el('li'); add(g, el('span', null, 'Top gust, last 7 days'), el('strong', null, sn.weather.gust_mph + ' mph')); wu.appendChild(g); }
        wc.appendChild(wu);
        if (sn.weather.note) wc.appendChild(el('p', 'cr-note', sn.weather.note));
        hg.appendChild(wc);
      }
      hs.appendChild(hg);
      doc.appendChild(hs);
    }

    // Crew note
    if (data.notes) {
      var ns = section('Note from the crew');
      ns.appendChild(el('blockquote', 'cr-quote', data.notes));
      doc.appendChild(ns);
    }

    // Next clean
    var nx = el('section', 'cr-next');
    var nt = el('div');
    add(nt, el('span', 'cr-kicker', 'Next clean'),
      el('h2', null, data.next_clean ? 'We recommend ' + fmtMonth(data.next_clean) : 'Book your next clean'),
      el('p', null, 'Florida humidity brings mildew back in about six months. Same crew, same two prices: $495 half day, $995 full day.'));
    var btn = el('a', 'btn-primary', 'Text us to rebook'); btn.href = 'sms:+15615327120';
    add(nx, nt, btn);
    doc.appendChild(nx);

    var foot = el('div', 'cr-foot');
    add(foot,
      el('p', null, 'Questions about this report? Call or text 561.532.7120 · cleanit@jupiterpowerwash.com'),
      el('p', 'cr-fine', 'Jupiter Power Wash, operated by Caballerz Network LLC (d/b/a Swarm and Bee).'));
    doc.appendChild(foot);

    root.appendChild(doc);
  };
})();
