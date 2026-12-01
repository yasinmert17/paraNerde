/* paraNerde — paran nereye gidiyor?
 * Veriler yalnızca bu cihazda, tarayıcının localStorage alanında tutulur.
 */
(() => {
  'use strict';

  /* ================= Sabitler ================= */

  const STORE_KEY = 'paranerde.v1';

  const CATEGORIES = [
    { id: 'yeme',     name: 'Yeme-İçme',   light: '#2A4D40', dark: '#6FA58E' },
    { id: 'market',   name: 'Market',      light: '#A7844C', dark: '#D4B27A' },
    { id: 'ulasim',   name: 'Ulaşım',      light: '#3E5266', dark: '#8AA3BD' },
    { id: 'ev',       name: 'Ev & Fatura', light: '#6B6A3A', dark: '#B5B37A' },
    { id: 'kahve',    name: 'Kahve',       light: '#A8643E', dark: '#D99A72' },
    { id: 'giyim',    name: 'Giyim',       light: '#7A3B3B', dark: '#C98484' },
    { id: 'eglence',  name: 'Eğlence',     light: '#5A4560', dark: '#A891B0' },
    { id: 'saglik',   name: 'Sağlık',      light: '#4E7F86', dark: '#86BDC4' },
    { id: 'abonelik', name: 'Abonelik',    light: '#3B5B5B', dark: '#8DB3B0' },
    { id: 'hediye',   name: 'Hediye',      light: '#946B7F', dark: '#C9A1B4' },
    { id: 'diger',    name: 'Diğer',       light: '#857B6E', dark: '#B3AA9C' },
  ];
  const CAT = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));

  const SOZLER = [
    'Damlaya damlaya göl olur.',
    'Ayağını yorganına göre uzat.',
    'Sakla samanı, gelir zamanı.',
    'Ak akçe kara gün içindir.',
    'Kanaat tükenmez bir hazinedir.',
    'Evdeki hesap çarşıya uymaz.',
    'Az olsun, öz olsun.',
    'Dostlar alışverişte görsün.',
    'İşleyen demir pas tutmaz.',
    'Bugünün işini yarına bırakma.',
  ];

  const MOODS = [
    { id: 'olculu',  coins: 1, label: 'Ölçülü' },
    { id: 'dengeli', coins: 2, label: 'Dengeli' },
    { id: 'kacti',   coins: 3, label: 'Biraz kaçtı' },
  ];

  const WEEK_LETTERS = ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'];

  /* ================= Durum ================= */

  const defaultState = () => ({
    expenses: [],
    closed: {},
    settings: { name: '', budget: 0, theme: 'auto', lastCat: 'yeme' },
  });

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      return normalize(JSON.parse(raw));
    } catch {
      return defaultState();
    }
  }

  function normalize(s) {
    const d = defaultState();
    if (!s || typeof s !== 'object') return d;
    return {
      expenses: Array.isArray(s.expenses)
        ? s.expenses.filter(e => e && typeof e.amount === 'number' && /^\d{4}-\d{2}-\d{2}$/.test(e.date))
        : [],
      closed: s.closed && typeof s.closed === 'object' ? s.closed : {},
      settings: { ...d.settings, ...(s.settings || {}) },
    };
  }

  let state = load();

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      toast('Kaydedilemedi. Tarayıcı depolaması kapalı olabilir.');
    }
  }

  const ui = {
    tab: 'bugun',
    report: { mode: 'hafta', anchor: new Date() },
    history: { q: '', cat: null },
    sheet: null,
  };

  /* ================= Yardımcılar ================= */

  const $ = sel => document.querySelector(sel);
  const root = document.documentElement;
  const darkMQ = window.matchMedia('(prefers-color-scheme: dark)');

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  const pad = n => String(n).padStart(2, '0');
  const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
  const dayOnly = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const startOfWeek = d => addDays(d, -((d.getDay() + 6) % 7));
  const todayKey = () => keyOf(new Date());
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const moneyFmt = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const numFmt = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  const decFmt = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fLong = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
  const fDayMonth = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' });
  const fMonthYear = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' });
  const fTime = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });

  const moneyFmt2 = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = v => (Number.isInteger(v) ? moneyFmt : moneyFmt2).format(v);
  const cap = s => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);

  function bigMoney(v) {
    const whole = Math.trunc(v);
    const frac = Math.round((v - whole) * 100);
    const dec = frac ? `<span class="dec">,${pad(frac)}</span>` : '';
    return `<span class="cur">₺</span>${numFmt.format(whole)}${dec}`;
  }

  /** "1.250,50", "1250.5", "12.500" gibi girişleri sayıya çevirir. */
  function parseAmount(str) {
    let s = String(str).trim().replace(/[^\d.,]/g, '');
    if (!s) return NaN;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = Number(s);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
  }

  const sum = list => Math.round(list.reduce((t, e) => t + e.amount, 0) * 100) / 100;
  const byNewest = (a, b) => (b.date.localeCompare(a.date)) || ((b.createdAt || 0) - (a.createdAt || 0));

  function isDark() {
    const t = root.getAttribute('data-theme');
    return t ? t === 'dark' : darkMQ.matches;
  }

  /** Tehlikeli düğmeler ilk dokunuşta uyarır, ikinci dokunuşta çalışır. */
  function armed(el, warning) {
    if (el.dataset.armed) return true;
    el.dataset.armed = '1';
    const original = el.textContent;
    el.textContent = warning;
    setTimeout(() => { if (el.isConnected) { delete el.dataset.armed; el.textContent = original; } }, 4000);
    return false;
  }
  /** Yandan bakılan, üst üste dizilmiş altın paralar (1–3 adet). */
  let coinSeq = 0;
  function coinStack(n) {
    const id = `cg${++coinSeq}`;
    const rx = 13, ry = 4.6, t = 5, step = 6.5, base = 27;
    let coins = '';
    for (let i = 0; i < n; i++) {
      const cy = base - i * step;
      const ridges = [-9, -4.5, 0, 4.5, 9].map(dx => {
        const x = 20 + dx;
        const front = cy + ry * Math.sqrt(1 - (dx / rx) ** 2);
        return `<line x1="${x}" y1="${(front + 1).toFixed(2)}" x2="${x}" y2="${(front + t - 0.9).toFixed(2)}"/>`;
      }).join('');
      coins += `
        <g class="coin" style="--i:${i}">
          <path d="M${20 - rx} ${cy}v${t}a${rx} ${ry} 0 0 0 ${rx * 2} 0v-${t}z" fill="var(--coin-edge)"/>
          <g class="ridges">${ridges}</g>
          <ellipse cx="20" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>
          <ellipse cx="20" cy="${cy}" rx="${rx - 3.4}" ry="${ry - 1.3}" fill="none" stroke="var(--coin-rim)" stroke-width=".9"/>
          <ellipse cx="16.5" cy="${cy - 1.2}" rx="3.2" ry="1" fill="var(--coin-shine)" opacity=".75"/>
        </g>`;
    }
    return `<svg class="coin-stack" viewBox="0 0 40 38" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="var(--coin-hi)"/><stop offset="1" stop-color="var(--coin-face)"/>
      </linearGradient></defs>${coins}</svg>`;
  }

  const catColor = id => { const c = CAT[id] || CAT.diger; return isDark() ? c.dark : c.light; };
  const catName = id => (CAT[id] || CAT.diger).name;

  /* ---------- Dönemler ---------- */

  function periodRange(mode, anchor) {
    const a = dayOnly(anchor);
    if (mode === 'gun') return { start: a, end: a, days: 1 };
    if (mode === 'hafta') { const s = startOfWeek(a); return { start: s, end: addDays(s, 6), days: 7 }; }
    const s = new Date(a.getFullYear(), a.getMonth(), 1);
    const e = new Date(a.getFullYear(), a.getMonth() + 1, 0);
    return { start: s, end: e, days: e.getDate() };
  }

  function shiftAnchor(mode, anchor, n) {
    if (mode === 'gun') return addDays(anchor, n);
    if (mode === 'hafta') return addDays(anchor, 7 * n);
    return new Date(anchor.getFullYear(), anchor.getMonth() + n, 1);
  }

  const inRange = (e, r) => e.date >= keyOf(r.start) && e.date <= keyOf(r.end);
  const expensesIn = r => state.expenses.filter(e => inRange(e, r));

  function periodLabel(mode, r) {
    if (mode === 'gun') {
      const tk = todayKey(), k = keyOf(r.start);
      if (k === tk) return 'Bugün';
      if (k === keyOf(addDays(new Date(), -1))) return 'Dün';
      return cap(fLong.format(r.start));
    }
    if (mode === 'hafta') {
      const sameMonth = r.start.getMonth() === r.end.getMonth();
      const left = sameMonth ? r.start.getDate() : fDayMonth.format(r.start);
      return `${left} – ${fDayMonth.format(r.end)}`;
    }
    return cap(fMonthYear.format(r.start));
  }

  function streak() {
    let d = new Date();
    if (!state.closed[keyOf(d)]) d = addDays(d, -1);
    let n = 0;
    while (state.closed[keyOf(d)]) { n++; d = addDays(d, -1); }
    return n;
  }

  function sozOfDay() {
    const now = new Date();
    const doy = Math.floor((dayOnly(now) - new Date(now.getFullYear(), 0, 0)) / 864e5);
    return SOZLER[doy % SOZLER.length];
  }

  /* ================= Görünümler ================= */

  const views = { bugun: viewToday, rapor: viewReport, defter: viewHistory, ayarlar: viewSettings };

  function render() {
    applyTheme();
    $('#topDate').textContent = cap(fLong.format(new Date()));
    const view = $('#view');
    view.className = 'fade';
    view.innerHTML = views[ui.tab]();
    document.querySelectorAll('.tab[data-tab]').forEach(b => {
      b.classList.toggle('on', b.dataset.tab === ui.tab);
      if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (ui.tab === 'defter') renderHistoryList();
  }

  /* ---------- Bugün ---------- */

  function viewToday() {
    const now = new Date();
    const tk = keyOf(now);
    const todays = state.expenses.filter(e => e.date === tk).sort(byNewest);
    const todayTotal = sum(todays);
    const h = now.getHours();
    const greet = h < 5 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : h < 23 ? 'İyi akşamlar' : 'İyi geceler';
    const name = state.settings.name ? `, <em>${esc(state.settings.name)}</em>` : '';

    return `
      <p class="greet">${greet}${name}.</p>
      ${heroCard(now, todayTotal)}
      ${ritualCard(now, todays)}
      <div class="section-title">
        <h2>Bugünün defteri</h2>
        <span class="muted">${todays.length ? `${todays.length} kayıt` : ''}</span>
      </div>
      ${todays.length
        ? `<div class="list card">${todays.map(entryRow).join('')}</div>`
        : `<div class="card empty"><b>Sayfa henüz boş.</b>İlk harcamayı aşağıdaki düğmeyle yaz. Bugün hiç harcamadıysan, bu da güzel bir haber.</div>`}
      <p class="soz">“${esc(sozOfDay())}”<small>Günün sözü</small></p>
    `;
  }

  function heroCard(now, todayTotal) {
    const mr = periodRange('ay', now);
    const monthTotal = sum(expensesIn(mr));
    const budget = Number(state.settings.budget) || 0;
    let foot;

    if (budget > 0) {
      const pct = Math.min(100, (monthTotal / budget) * 100);
      const left = budget - monthTotal;
      const daysLeft = mr.end.getDate() - now.getDate() + 1;
      const over = left < 0;
      foot = `
        <div class="split"><span>Bu ay <strong>${money(monthTotal)}</strong></span><span>${money(budget)} bütçe</span></div>
        <div class="meter ${over ? 'over' : ''}"><span style="width:${pct.toFixed(1)}%"></span></div>
        <div>${over
          ? `Bütçeyi <strong>${money(-left)}</strong> aştın. Ay sonuna ${daysLeft} gün var; biraz yavaşlayalım.`
          : `Ay sonuna kadar günde <strong>${money(Math.floor(left / daysLeft))}</strong> harcayabilirsin.`}</div>`;
    } else {
      foot = `<div class="split"><span>Bu ay <strong>${money(monthTotal)}</strong></span>
        <button class="link" data-action="go" data-to="ayarlar">Aylık bütçe belirle</button></div>`;
    }

    return `
      <section class="hero">
        <p class="eyebrow">Bugün harcadığın</p>
        <div class="big">${bigMoney(todayTotal)}</div>
        <div class="hero-foot">${foot}</div>
      </section>`;
  }

  function ritualCard(now, todays) {
    const tk = keyOf(now);
    const closed = state.closed[tk];
    const s = streak();
    const ws = startOfWeek(now);

    const week = WEEK_LETTERS.map((l, i) => {
      const d = addDays(ws, i), k = keyOf(d);
      const cls = ['d', k === tk ? 'today' : '', k > tk ? 'future' : ''].join(' ');
      return `<div class="${cls}"><span class="dot ${state.closed[k] ? 'on' : ''}"></span>${l}</div>`;
    }).join('');

    let head;
    if (closed) {
      const mood = MOODS.find(m => m.id === closed.mood);
      head = `
        <div class="done-line">
          <span class="seal"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
          <div><b style="color:var(--ink)">Bugünün defteri kapandı.</b><br>${mood ? `<span class="mood-inline">${coinStack(mood.coins)}Gün ${mood.label.toLocaleLowerCase('tr-TR')} geçti.</span>` : ''} Yarın akşam görüşürüz.</div>
        </div>`;
    } else {
      const evening = now.getHours() >= 19;
      head = `
        <div>
          <h3>${evening ? 'Gün bitiyor. Defteri kapatalım mı?' : 'Defter açık'}</h3>
          <p>${evening
            ? 'Bugünü bir dakikada gözden geçir, kapat ve serini büyüt.'
            : 'Gün boyunca yaz, akşam olunca bugünü kapat.'}</p>
        </div>`;
    }

    return `
      <section class="card ritual">
        <div class="ritual-head">
          ${head}
          <div class="streak" title="Art arda kapatılan gün sayısı"><b>${s}</b><small>gün seri</small></div>
        </div>
        <div class="week">${week}</div>
        ${closed ? '' : `<button class="btn ${now.getHours() >= 19 ? 'gold' : 'primary'} block" data-action="close-day">Bugünü kapat</button>`}
      </section>`;
  }

  function entryRow(e, showDate = false) {
    const when = showDate ? '' : (e.createdAt ? fTime.format(new Date(e.createdAt)) : '');
    const sub = [catName(e.cat), when].filter(Boolean).join(' · ');
    return `
      <button class="entry" data-action="edit" data-id="${esc(e.id)}">
        <span class="cdot" style="background:${catColor(e.cat)}"></span>
        <span class="t"><b>${esc(e.note || catName(e.cat))}</b><span>${esc(sub)}</span></span>
        <span class="a">${money(e.amount)}</span>
      </button>`;
  }

  /* ---------- Rapor ---------- */

  function viewReport() {
    const { mode, anchor } = ui.report;
    const r = periodRange(mode, anchor);
    const items = expensesIn(r);
    const total = sum(items);
    const tk = todayKey();
    const isCurrent = keyOf(r.start) <= tk && tk <= keyOf(r.end);
    const isFuture = keyOf(r.start) > tk;

    const prev = comparison(mode, anchor, r, isCurrent, total);

    const byCat = {};
    items.forEach(e => { (byCat[e.cat] ||= { total: 0, count: 0 }); byCat[e.cat].total += e.amount; byCat[e.cat].count++; });
    const rows = Object.entries(byCat)
      .map(([cat, v]) => ({ cat, total: v.total, count: v.count, pct: total ? (v.total / total) * 100 : 0 }))
      .sort((a, b) => b.total - a.total);

    const chevL = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
    const chevR = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';

    return `
      <div class="seg" role="tablist">
        ${[['gun', 'Günlük'], ['hafta', 'Haftalık'], ['ay', 'Aylık']].map(([m, l]) =>
          `<button class="${m === mode ? 'on' : ''}" data-action="mode" data-mode="${m}" role="tab" aria-selected="${m === mode}">${l}</button>`).join('')}
      </div>

      <div class="period">
        <button data-action="shift" data-n="-1" aria-label="Önceki">${chevL}</button>
        <h2>${periodLabel(mode, r)}</h2>
        <button data-action="shift" data-n="1" aria-label="Sonraki" ${isCurrent || isFuture ? 'disabled' : ''}>${chevR}</button>
      </div>

      <div class="report-total">
        <div class="big">${bigMoney(total)}</div>
        <div class="delta">${prev}</div>
      </div>

      ${total ? `
        <section class="card">
          <p class="eyebrow">Paran nereye gitti?</p>
          <div class="breakdown">
            ${donut(rows)}
            <div class="legend">
              ${rows.slice(0, 5).map(x => `
                <div class="row"><span class="sw" style="background:${catColor(x.cat)}"></span><span>${esc(catName(x.cat))}</span><span>%${Math.round(x.pct)}</span></div>`).join('')}
              ${rows.length > 5 ? `<div class="row"><span class="sw" style="background:var(--line)"></span><span>Diğer ${rows.length - 5} kategori</span><span>%${Math.round(rows.slice(5).reduce((t, x) => t + x.pct, 0))}</span></div>` : ''}
            </div>
          </div>
        </section>

        ${mode !== 'gun' ? timeline(mode, r) : ''}

        <div class="section-title"><h2>Kategoriler</h2><span class="muted">${items.length} işlem</span></div>
        <section class="card cats">
          ${rows.map(x => `
            <div class="cat-row">
              <div class="head"><span><b>${esc(catName(x.cat))}</b><small>${x.count} işlem</small></span><span class="num">${money(x.total)}</span></div>
              <div class="bar"><span style="width:${Math.max(2, x.pct).toFixed(1)}%;background:${catColor(x.cat)}"></span></div>
            </div>`).join('')}
        </section>

        ${mode === 'gun'
          ? `<div class="section-title"><h2>Harcamalar</h2></div><div class="list card">${items.sort(byNewest).map(e => entryRow(e)).join('')}</div>`
          : insights(mode, r, items, total, rows, isCurrent)}
      ` : `
        <div class="card empty"><b>Bu dönemde kayıt yok.</b>${isCurrent ? 'Harcadıkça burası dolacak.' : 'Başka bir döneme göz at.'}</div>
      `}
    `;
  }

  function comparison(mode, anchor, r, isCurrent, total) {
    const pr = periodRange(mode, shiftAnchor(mode, anchor, -1));
    let range = pr;
    let label = { gun: 'önceki güne', hafta: 'önceki haftaya', ay: 'önceki aya' }[mode];

    // Süren dönemi, geçen dönemin aynı uzunluktaki kısmıyla kıyasla.
    if (isCurrent && mode !== 'gun') {
      const elapsed = Math.round((dayOnly(new Date()) - r.start) / 864e5) + 1;
      const end = addDays(pr.start, elapsed - 1);
      range = { start: pr.start, end: end > pr.end ? pr.end : end };
      label = mode === 'hafta' ? 'geçen haftanın aynı günlerine' : 'geçen ayın aynı günlerine';
    }

    const prevTotal = sum(expensesIn(range));
    if (!prevTotal) return total ? '<span class="muted">Kıyaslayacak önceki kayıt yok.</span>' : '&nbsp;';
    const diff = ((total - prevTotal) / prevTotal) * 100;
    if (Math.abs(diff) < 1) return `${cap(label)} göre <b>aynı seviyede</b>.`;
    const up = diff > 0;
    return `${cap(label)} göre <b class="${up ? 'up' : 'down'}">%${Math.round(Math.abs(diff))} ${up ? 'daha fazla' : 'daha az'}</b>`;
  }

  function donut(rows) {
    const total = rows.reduce((t, x) => t + x.total, 0);
    const gap = rows.length > 1 ? 0.9 : 0;
    let offset = 0;
    const segs = rows.map(x => {
      const len = (x.total / total) * 100;
      const dash = Math.max(0.01, len - gap);
      const seg = `<circle cx="50" cy="50" r="42" fill="none" stroke="${catColor(x.cat)}" stroke-width="9"
        pathLength="100" stroke-dasharray="${dash} ${100 - dash}" stroke-dashoffset="${-offset}"
        transform="rotate(-90 50 50)"><title>${esc(catName(x.cat))}: ${money(x.total)}</title></circle>`;
      offset += len;
      return seg;
    }).join('');
    const top = rows[0];
    return `
      <div class="donut">
        <svg viewBox="0 0 100 100" role="img" aria-label="Kategori dağılımı">
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--surface-2)" stroke-width="9"/>
          ${segs}
        </svg>
        <div class="center"><b>%${Math.round(top.pct)}</b><span>${esc(catName(top.cat))}</span></div>
      </div>`;
  }

  function timeline(mode, r) {
    const tk = todayKey();
    const days = [];
    for (let i = 0; i < r.days; i++) {
      const d = addDays(r.start, i), k = keyOf(d);
      days.push({ d, k, total: sum(state.expenses.filter(e => e.date === k)) });
    }
    const max = Math.max(...days.map(x => x.total), 1);
    const maxIdx = days.findIndex(x => x.total === max);

    const bars = days.map((x, i) => {
      const h = x.total ? Math.max(3, (x.total / max) * 100) : 2;
      const cls = ['b', x.k === tk ? 'today' : '', x.total ? '' : 'zero'].join(' ');
      const val = i === maxIdx && x.total ? `<span class="val">${money(Math.round(x.total))}</span>` : '';
      return `<button class="${cls}" data-action="open-day" data-key="${x.k}" title="${esc(fDayMonth.format(x.d))}: ${money(x.total)}">
        ${val}<span class="fill" style="height:${h.toFixed(1)}%"></span></button>`;
    }).join('');

    const labels = days.map((x, i) => {
      let l = '';
      if (mode === 'hafta') l = WEEK_LETTERS[i];
      else if (i === 0 || (i + 1) % 5 === 0) l = String(i + 1);
      return `<span>${l}</span>`;
    }).join('');

    return `
      <div class="section-title"><h2>Günlere göre</h2><span class="muted">Bir güne dokun</span></div>
      <section class="card">
        <div class="bars">${bars}</div>
        <div class="bar-labels">${labels}</div>
      </section>`;
  }

  function insights(mode, r, items, total, rows, isCurrent) {
    const tk = todayKey();
    const lastKey = isCurrent ? tk : keyOf(r.end);
    const elapsed = Math.round((fromKey(lastKey) - r.start) / 864e5) + 1;

    const perDay = {};
    items.forEach(e => { perDay[e.date] = (perDay[e.date] || 0) + e.amount; });
    const topDay = Object.entries(perDay).sort((a, b) => b[1] - a[1])[0];
    const biggest = items.slice().sort((a, b) => b.amount - a.amount)[0];

    let quiet = 0;
    for (let i = 0; i < elapsed; i++) if (!perDay[keyOf(addDays(r.start, i))]) quiet++;

    const lines = [
      ['En büyük pay', `${esc(catName(rows[0].cat))} · %${Math.round(rows[0].pct)}`],
      ['Günlük ortalama', money(Math.round(total / elapsed))],
      ['En yoğun gün', topDay ? `${fDayMonth.format(fromKey(topDay[0]))} · ${money(Math.round(topDay[1]))}` : '—'],
      ['En büyük tek harcama', biggest ? `${money(biggest.amount)} · ${esc(biggest.note || catName(biggest.cat))}` : '—'],
      ['Harcamasız gün', `${quiet} gün`],
    ];

    return `
      <div class="section-title"><h2>Kısaca</h2></div>
      <section class="card insights">
        ${lines.map(([k, v]) => `<div class="insight"><span>${k}</span><b>${v}</b></div>`).join('')}
      </section>`;
  }

  /* ---------- Defter ---------- */

  function viewHistory() {
    const { q, cat } = ui.history;
    return `
      <input class="search" id="histSearch" type="search" placeholder="Notlarda ara…" value="${esc(q)}" autocomplete="off">
      <div class="chips">
        <button class="chip ${!cat ? 'on' : ''}" data-action="filter" data-cat="">Hepsi</button>
        ${CATEGORIES.map(c => `<button class="chip ${cat === c.id ? 'on' : ''}" data-action="filter" data-cat="${c.id}"><i style="background:${catColor(c.id)}"></i>${esc(c.name)}</button>`).join('')}
      </div>
      <div id="histList"></div>`;
  }

  function renderHistoryList() {
    const box = $('#histList');
    if (!box) return;
    const q = ui.history.q.trim().toLocaleLowerCase('tr-TR');
    const cat = ui.history.cat;
    const list = state.expenses
      .filter(e => (!cat || e.cat === cat) && (!q || (e.note || '').toLocaleLowerCase('tr-TR').includes(q) || catName(e.cat).toLocaleLowerCase('tr-TR').includes(q)))
      .sort(byNewest);

    if (!list.length) {
      box.innerHTML = `<div class="card empty" style="margin-top:22px"><b>${state.expenses.length ? 'Eşleşen kayıt yok.' : 'Defterin boş.'}</b>${state.expenses.length ? 'Aramayı ya da filtreyi değiştir.' : 'İlk harcamanı yazınca burada birikmeye başlar.'}</div>`;
      return;
    }

    const groups = [];
    list.slice(0, 400).forEach(e => {
      const g = groups[groups.length - 1];
      if (g && g.k === e.date) g.items.push(e); else groups.push({ k: e.date, items: [e] });
    });

    const tk = todayKey(), yk = keyOf(addDays(new Date(), -1));
    box.innerHTML = groups.map(g => `
      <div class="day-group">
        <div class="day-head">
          <b>${g.k === tk ? 'Bugün' : g.k === yk ? 'Dün' : cap(fLong.format(fromKey(g.k)))}</b>
          <span>${money(sum(g.items))}</span>
        </div>
        <div class="list card">${g.items.map(e => entryRow(e)).join('')}</div>
      </div>`).join('');
  }

  /* ---------- Ayarlar ---------- */

  function viewSettings() {
    const s = state.settings;
    return `
      <div class="section-title" style="margin-top:4px"><h2>Sen</h2></div>
      <section class="card form">
        <div class="field">
          <label for="setName">Adın</label>
          <input class="input" id="setName" data-setting="name" value="${esc(s.name)}" placeholder="Seni nasıl selamlayalım?" maxlength="30" autocomplete="given-name">
        </div>
        <div class="field">
          <label for="setBudget">Aylık bütçe</label>
          <input class="input" id="setBudget" data-setting="budget" inputmode="decimal" value="${s.budget ? decFmt.format(s.budget).replace(/,00$/, '') : ''}" placeholder="ör. 25.000">
          <small>Günlük ne kadar harcayabileceğini buna göre hesaplarız.</small>
        </div>
        <div class="field">
          <label for="setTheme">Görünüm</label>
          <select class="input" id="setTheme" data-setting="theme">
            <option value="auto" ${s.theme === 'auto' ? 'selected' : ''}>Cihaza göre</option>
            <option value="light" ${s.theme === 'light' ? 'selected' : ''}>Fildişi (açık)</option>
            <option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Gece yeşili (koyu)</option>
          </select>
        </div>
      </section>

      <div class="section-title"><h2>Veriler</h2></div>
      <section class="card">
        <p class="muted" style="margin:0 0 14px;font-size:13.5px">Tüm kayıtların yalnızca bu cihazda durur. Ara sıra yedek almak iyi fikir.</p>
        <div class="stack">
          <button class="btn ghost block" data-action="export">Yedeği indir</button>
          <button class="btn ghost block" data-action="import">Yedekten geri yükle</button>
          <input type="file" id="importFile" accept="application/json,.json" hidden>
          <button class="btn ghost block" data-action="demo">Örnek verilerle dene</button>
          <button class="btn danger block" data-action="wipe">Tüm verileri sil</button>
        </div>
      </section>

      <div class="about">
        <div class="brand">para<span>N</span>erde</div>
        Taslak sürüm 0.1 · Paran nereye gidiyor, sakin sakin bak.
      </div>`;
  }

  /* ================= Alt sayfalar ================= */

  function openSheet(html, ctx) {
    ui.sheet = ctx;
    const sheet = $('#sheet'), bd = $('#backdrop');
    sheet.innerHTML = `<div class="grip"></div>${html}`;
    sheet.hidden = false; bd.hidden = false;
    requestAnimationFrame(() => { sheet.classList.add('open'); bd.classList.add('open'); });
  }

  function closeSheet() {
    const sheet = $('#sheet'), bd = $('#backdrop');
    sheet.classList.remove('open'); bd.classList.remove('open');
    ui.sheet = null;
    setTimeout(() => { if (!ui.sheet) { sheet.hidden = true; bd.hidden = true; sheet.innerHTML = ''; } }, 320);
  }

  function openExpenseSheet(id, presetDate) {
    const ex = id ? state.expenses.find(e => e.id === id) : null;
    const cat = ex ? ex.cat : (CAT[state.settings.lastCat] ? state.settings.lastCat : 'yeme');
    const date = ex ? ex.date : (presetDate || todayKey());

    openSheet(`
      <h3>${ex ? 'Harcamayı düzenle' : 'Yeni harcama'}</h3>
      <p class="sub">${ex ? 'Değiştir ya da sil.' : 'Ne kadar, nereye?'}</p>
      <div class="amount-field">
        <span>₺</span>
        <input id="fAmount" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="Tutar"
          value="${ex ? decFmt.format(ex.amount).replace(/,00$/, '') : ''}">
      </div>
      <div class="cat-grid" role="radiogroup" aria-label="Kategori">
        ${CATEGORIES.map(c => `<button class="chip ${c.id === cat ? 'on' : ''}" data-action="pick-cat" data-cat="${c.id}" role="radio" aria-checked="${c.id === cat}"><i style="background:${catColor(c.id)}"></i>${esc(c.name)}</button>`).join('')}
      </div>
      <div class="row2">
        <input class="input" id="fNote" placeholder="Not (ör. Öğle yemeği)" maxlength="60" value="${esc(ex ? ex.note : '')}">
        <input class="input" id="fDate" type="date" value="${date}" max="${todayKey()}" aria-label="Tarih">
      </div>
      <div class="sheet-actions ${ex ? '' : 'single'}">
        ${ex ? '<button class="btn danger" data-action="delete">Sil</button>' : ''}
        <button class="btn primary" data-action="save-expense">${ex ? 'Güncelle' : 'Deftere yaz'}</button>
      </div>
    `, { type: 'expense', id: ex ? ex.id : null, cat });

    if (!ex) setTimeout(() => $('#fAmount')?.focus(), 340);
  }

  function saveExpense() {
    const ctx = ui.sheet;
    const amount = parseAmount($('#fAmount').value);
    const note = $('#fNote').value.trim();
    const date = $('#fDate').value;

    if (!(amount > 0)) { toast('Tutarı yazmayı unutma.'); $('#fAmount').focus(); return; }
    if (amount > 10_000_000) { toast('Bu tutar biraz fazla büyük görünüyor.'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { toast('Geçerli bir tarih seç.'); return; }

    if (ctx.id) {
      const ex = state.expenses.find(e => e.id === ctx.id);
      Object.assign(ex, { amount, note, date, cat: ctx.cat });
      toast('Güncellendi.');
    } else {
      state.expenses.push({ id: uid(), amount, note, date, cat: ctx.cat, createdAt: Date.now() });
      toast(`${money(amount)} deftere yazıldı.`);
    }
    state.settings.lastCat = ctx.cat;
    save();
    closeSheet();
    render();
  }

  function openCloseDaySheet() {
    const tk = todayKey();
    const todays = state.expenses.filter(e => e.date === tk);
    const total = sum(todays);
    const top = Object.entries(todays.reduce((m, e) => (m[e.cat] = (m[e.cat] || 0) + e.amount, m), {}))
      .sort((a, b) => b[1] - a[1])[0];

    openSheet(`
      <h3>Bugünü kapat</h3>
      <p class="sub">${todays.length ? 'Unuttuğun bir harcama kalmadıysa, defteri kapatalım.' : 'Bugün hiç harcama yazmadın. Gerçekten harcamasız bir gün müydü?'}</p>
      <div class="recap">
        <div><small>Toplam</small><b>${money(total)}</b></div>
        <div><small>${top ? 'En çok' : 'Kayıt'}</small><b>${top ? esc(catName(top[0])) : '0'}</b></div>
      </div>
      <p class="eyebrow">Bugün nasıl geçti?</p>
      <div class="moods" role="radiogroup">
        ${MOODS.map(m => `<button class="mood" data-action="pick-mood" data-mood="${m.id}" role="radio" aria-checked="false">${coinStack(m.coins)}${m.label}</button>`).join('')}
      </div>
      <textarea class="input" id="fDayNote" placeholder="Kendine kısa bir not (isteğe bağlı)" maxlength="200" style="margin-bottom:16px"></textarea>
      <div class="sheet-actions">
        <button class="btn ghost" data-action="add-from-close">Bir şey ekle</button>
        <button class="btn primary" data-action="confirm-close">Defteri kapat</button>
      </div>
    `, { type: 'close', mood: null });
  }

  function confirmClose() {
    const tk = todayKey();
    state.closed[tk] = { mood: ui.sheet.mood, note: ($('#fDayNote').value || '').trim(), at: Date.now() };
    save();
    closeSheet();
    const s = streak();
    toast(s > 1 ? `Defter kapandı. ${s} gündür buradasın.` : 'Defter kapandı. Yarın görüşürüz.');
    render();
  }

  /* ================= Veri işlemleri ================= */

  function exportData() {
    const blob = new Blob([JSON.stringify({ app: 'paraNerde', version: 1, exportedAt: new Date().toISOString(), ...state }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `paranerde-yedek-${todayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = normalize(JSON.parse(reader.result));
        state = data;
        save();
        toast(`Yedek geri yüklendi: ${data.expenses.length} kayıt.`);
        render();
      } catch {
        toast('Bu dosya okunamadı.');
      }
    };
    reader.readAsText(file);
  }

  /** Uygulamayı denemek için son 75 güne yayılmış gerçekçi örnek veri üretir. */
  function seedDemo() {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = arr => arr[Math.floor(rnd() * arr.length)];
    const between = (a, b) => Math.round((a + rnd() * (b - a)) / 5) * 5;

    const plan = [
      ['yeme', 0.75, 180, 650, ['Öğle yemeği', 'Akşam yemeği', 'Döner', 'Pide', 'Mantı', 'İş çıkışı yemek']],
      ['kahve', 0.6, 60, 190, ['Kahve', 'Simit & çay', 'Tatlı', 'Filtre kahve']],
      ['ulasim', 0.55, 40, 420, ['Toplu taşıma', 'Taksi', 'Benzin', 'Otopark']],
      ['market', 0.35, 250, 1900, ['Market', 'Manav', 'Fırın', 'Haftalık alışveriş']],
      ['eglence', 0.12, 200, 1200, ['Sinema', 'Konser bileti', 'Kitap', 'Bowling']],
      ['giyim', 0.05, 600, 2800, ['Kazak', 'Ayakkabı', 'Gömlek']],
      ['saglik', 0.05, 120, 900, ['Eczane', 'Vitamin']],
      ['hediye', 0.03, 300, 1500, ['Doğum günü hediyesi', 'Çiçek']],
      ['diger', 0.06, 80, 600, ['Kuru temizleme', 'Kırtasiye', 'Berber']],
    ];

    const today = dayOnly(new Date());
    const out = [];
    const closed = {};
    for (let i = 75; i >= 0; i--) {
      const d = addDays(today, -i), k = keyOf(d);
      const weekend = d.getDay() === 0 || d.getDay() === 6;
      plan.forEach(([cat, p, lo, hi, notes]) => {
        if (rnd() < p * (weekend && cat === 'eglence' ? 2.5 : 1)) {
          const t = new Date(d); t.setHours(8 + Math.floor(rnd() * 13), Math.floor(rnd() * 60));
          out.push({ id: uid() + i + cat, cat, amount: between(lo, hi), note: pick(notes), date: k, createdAt: t.getTime() });
        }
      });
      if (d.getDate() === 3) out.push({ id: uid() + 'el' + i, cat: 'ev', amount: between(700, 1100), note: 'Elektrik faturası', date: k, createdAt: d.getTime() + 36e6 });
      if (d.getDate() === 8) out.push({ id: uid() + 'in' + i, cat: 'ev', amount: 549, note: 'İnternet', date: k, createdAt: d.getTime() + 36e6 });
      if (d.getDate() === 12) out.push({ id: uid() + 'mz' + i, cat: 'abonelik', amount: 99, note: 'Müzik aboneliği', date: k, createdAt: d.getTime() + 36e6 });
      if (d.getDate() === 20) out.push({ id: uid() + 'dz' + i, cat: 'abonelik', amount: 229, note: 'Dizi platformu', date: k, createdAt: d.getTime() + 36e6 });
      if (i > 0 && (i < 12 || rnd() < 0.8)) closed[k] = { mood: pick(MOODS).id, note: '', at: d.getTime() };
    }

    state.expenses = out;
    state.closed = closed;
    if (!state.settings.budget) state.settings.budget = 25000;
    save();
  }

  /* ================= Olaylar ================= */

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-tab], [data-action]');
    if (!el) return;

    if (el.dataset.tab) {
      ui.tab = el.dataset.tab;
      if (ui.tab === 'rapor') ui.report.anchor = ui.report.anchor || new Date();
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    const a = el.dataset.action;
    switch (a) {
      case 'add': openExpenseSheet(); break;
      case 'edit': openExpenseSheet(el.dataset.id); break;
      case 'go': ui.tab = el.dataset.to; render(); break;
      case 'close-day': openCloseDaySheet(); break;

      case 'pick-cat':
        ui.sheet.cat = el.dataset.cat;
        el.parentElement.querySelectorAll('.chip').forEach(c => {
          const on = c === el; c.classList.toggle('on', on); c.setAttribute('aria-checked', on);
        });
        break;
      case 'save-expense': saveExpense(); break;
      case 'delete':
        if (el.dataset.armed) {
          state.expenses = state.expenses.filter(x => x.id !== ui.sheet.id);
          save(); closeSheet(); toast('Silindi.'); render();
        } else {
          el.dataset.armed = '1'; el.textContent = 'Emin misin?';
        }
        break;

      case 'pick-mood':
        ui.sheet.mood = el.dataset.mood;
        el.parentElement.querySelectorAll('.mood').forEach(m => {
          const on = m === el; m.classList.toggle('on', on); m.setAttribute('aria-checked', on);
        });
        break;
      case 'confirm-close': confirmClose(); break;
      case 'add-from-close': closeSheet(); setTimeout(() => openExpenseSheet(), 330); break;

      case 'mode': ui.report.mode = el.dataset.mode; ui.report.anchor = new Date(); render(); break;
      case 'shift': ui.report.anchor = shiftAnchor(ui.report.mode, ui.report.anchor, Number(el.dataset.n)); render(); break;
      case 'open-day': ui.report.mode = 'gun'; ui.report.anchor = fromKey(el.dataset.key); render(); break;

      case 'filter': ui.history.cat = el.dataset.cat || null; render(); break;

      case 'export': exportData(); break;
      case 'import':
        if (!state.expenses.length || armed(el, 'Mevcut kayıtların değişecek. Dosya seçmek için tekrar dokun')) $('#importFile').click();
        break;
      case 'demo':
        if (state.expenses.length && !armed(el, 'Kayıtların örneklerle değişecek. Tekrar dokun')) break;
        seedDemo(); ui.tab = 'bugun'; render(); toast('Örnek veriler yüklendi.');
        break;
      case 'wipe':
        if (armed(el, 'Her şey kalıcı olarak silinecek. Emin misin? Tekrar dokun')) {
          state = defaultState(); save(); render(); toast('Her şey silindi. Temiz bir sayfa.');
        }
        break;
    }
  });

  document.addEventListener('input', e => {
    if (e.target.id === 'histSearch') { ui.history.q = e.target.value; renderHistoryList(); }
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'importFile' && t.files[0]) { importData(t.files[0]); t.value = ''; return; }
    const key = t.dataset.setting;
    if (!key) return;
    if (key === 'budget') {
      const v = t.value.trim() ? parseAmount(t.value) : 0;
      if (Number.isNaN(v) || v < 0) { toast('Bütçe için geçerli bir tutar yaz.'); return; }
      state.settings.budget = v;
    } else {
      state.settings[key] = t.value.trim();
    }
    save();
    if (key === 'theme') render();
    else toast('Kaydedildi.');
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && ui.sheet) closeSheet();
    if (e.key === 'Enter' && ui.sheet?.type === 'expense' && e.target.tagName === 'INPUT') { e.preventDefault(); saveExpense(); }
  });

  $('#backdrop').addEventListener('click', closeSheet);

  // Uygulamaya geri dönüldüğünde (ör. ertesi gün) ekranı tazele.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !ui.sheet) render(); });
  darkMQ.addEventListener?.('change', render);

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  // Kullanıcı tema seçtiyse uygula; "Cihaza göre"de yalnızca kendi koyduğumuzu kaldır.
  function applyTheme() {
    const t = state.settings.theme;
    if (t === 'light' || t === 'dark') {
      root.setAttribute('data-theme', t);
      root.dataset.appTheme = '1';
    } else if (root.dataset.appTheme) {
      root.removeAttribute('data-theme');
      delete root.dataset.appTheme;
    }
  }

  /* ================= Başlat ================= */

  const hash = location.hash.replace('#', '');
  if (views[hash]) ui.tab = hash;
  // Önizleme sürümü boş açılmasın diye örnek verilerle başlar.
  if (window.PARANERDE_DEMO && !state.expenses.length && !Object.keys(state.closed).length) seedDemo();
  render();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
