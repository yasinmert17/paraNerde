/* paraNerde — paran nereye gidiyor?
 * Veriler yalnızca bu cihazda, tarayıcının localStorage alanında tutulur.
 */
(() => {
  'use strict';

  /* ================= Sabitler ================= */

  const STORE_KEY = 'paranerde.v1';
  const GRACE_HOUR = 12; // Dün kapatılmadıysa bu saate kadar kapatılabilir.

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

  const INCOME_KINDS = [
    { id: 'maas',  name: 'Maaş' },
    { id: 'ek',    name: 'Ek gelir' },
    { id: 'kira',  name: 'Kira geliri' },
    { id: 'diger', name: 'Diğer' },
  ];
  const INC = Object.fromEntries(INCOME_KINDS.map(k => [k.id, k]));

  const SAVING_KINDS = [
    { id: 'altin', name: 'Altın',         units: ['gram', 'çeyrek', 'yarım', 'tam', 'cumhuriyet'], light: '#A7844C', dark: '#D4B27A' },
    { id: 'gumus', name: 'Gümüş',         units: ['gram'],                     light: '#7D8790', dark: '#B5BEC6' },
    { id: 'doviz', name: 'Döviz',         units: ['dolar', 'euro', 'sterlin'], light: '#3E5266', dark: '#8AA3BD' },
    { id: 'nakit', name: 'Nakit / Hesap', units: ['₺'],                        light: '#2A4D40', dark: '#6FA58E' },
    { id: 'fon',   name: 'Fon & Hisse',   units: ['adet'],                     light: '#5A4560', dark: '#A891B0' },
    { id: 'diger', name: 'Diğer',         units: ['adet'],                     light: '#857B6E', dark: '#B3AA9C' },
  ];
  const SAV = Object.fromEntries(SAVING_KINDS.map(k => [k.id, k]));
  const UNIT_SHORT = { gram: 'gr', dolar: '$', euro: '€', sterlin: '£' };

  // Canlı kur: Altınkaynak'ın açık JSON servisleri. Altında nokta binlik ("6.040"), dövizde virgül ondalık ("50,780").
  const RATES_KEY = 'paranerde.rates';
  const RATE_URLS = ['https://static.altinkaynak.com/public/Gold', 'https://static.altinkaynak.com/public/Currency'];
  const RATE_CODES = {
    'altin|gram': ['GA'], 'altin|çeyrek': ['C', 'EC', 'PC'], 'altin|yarım': ['Y', 'EY', 'PY'],
    'altin|tam': ['T', 'ET', 'PT'], 'altin|cumhuriyet': ['A_T', 'EA', 'PA'],
    'gumus|gram': ['AG_T'], 'doviz|dolar': ['USD'], 'doviz|euro': ['EUR'], 'doviz|sterlin': ['GBP'],
  };
  const MARKET = [
    ['altin|gram', 'Gram altın'], ['altin|çeyrek', 'Çeyrek'], ['altin|cumhuriyet', 'Cumhuriyet'],
    ['gumus|gram', 'Gümüş (gr)'], ['doviz|dolar', 'Dolar'], ['doviz|euro', 'Euro'], ['doviz|sterlin', 'Sterlin'],
  ];
  // Önizleme sürümünde (tarayıcı kurları çekemez) arayüzü göstermek için 1 Aralık 2026 kurları.
  const SAMPLE_RATES = {
    GA: [6040, 6151], C: [9846, 10129], Y: [19595, 20243], T: [39245, 40242], A_T: [40194, 41039],
    AG_T: [69.99, 81.42], USD: [50.78, 50.96], EUR: [55.171, 55.494], GBP: [65.843, 66.635],
  };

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

  const REMINDER_LINES = [
    'Gün bitiyor. Defterini kapatmaya ne dersin?',
    'Bugün paran nereye gitti? Bir dakikada kapat, serin büyüsün.',
    'Defterin seni bekliyor. Unuttuğun bir harcama var mı?',
    'Akşam oldu. Günü kapatıp rahatla.',
  ];

  const MOODS = [
    { id: 'olculu',  coins: 1, label: 'Ölçülü' },
    { id: 'dengeli', coins: 2, label: 'Dengeli' },
    { id: 'kacti',   coins: 3, label: 'Biraz kaçtı' },
  ];

  const WEEK_LETTERS = ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'];

  // Kasa seviyeleri: çarşının ustalık basamakları.
  const LEVELS = [
    { min: 0, name: 'Çırak' },
    { min: 50, name: 'Kalfa' },
    { min: 150, name: 'Usta' },
    { min: 400, name: 'Sarraf' },
    { min: 1000, name: 'Hazinedar' },
  ];

  /* ================= Telefon (Capacitor) ================= */

  const Cap = window.Capacitor;
  const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  const Notifs = isNative ? Cap.Plugins && Cap.Plugins.LocalNotifications : null;
  const NativeHttp = isNative ? Cap.Plugins && Cap.Plugins.CapacitorHttp : null;
  const ShareP = isNative ? Cap.Plugins && Cap.Plugins.Share : null;
  const FS = isNative ? Cap.Plugins && Cap.Plugins.Filesystem : null;

  /* ================= Durum ================= */

  const defaultState = () => ({
    expenses: [],
    incomes: [],
    savings: [],
    recurring: [],
    closed: {},
    catBudgets: {},
    seenSummary: '',
    settings: { name: '', budget: 0, theme: 'auto', lastCat: 'yeme', reminder: { on: false, time: '21:00' }, rent: { on: null, ruleId: null } },
  });

  const isDayKey = k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
  const okEntry = e => e && typeof e.amount === 'number' && Number.isFinite(e.amount) && isDayKey(e.date);

  function normalize(s) {
    const d = defaultState();
    if (!s || typeof s !== 'object') return d;
    const list = (x, ok) => (Array.isArray(x) ? x.filter(ok) : []);
    const settings = { ...d.settings, ...(s.settings || {}) };
    settings.reminder = { ...d.settings.reminder, ...((s.settings && s.settings.reminder) || {}) };
    settings.rent = { ...d.settings.rent, ...((s.settings && s.settings.rent) || {}) };
    return {
      expenses: list(s.expenses, okEntry),
      incomes: list(s.incomes, okEntry),
      savings: list(s.savings, e => okEntry(e) && SAV[e.kind] && (e.dir === 'in' || e.dir === 'out') && typeof e.qty === 'number'),
      recurring: list(s.recurring, r => r && typeof r.amount === 'number' && r.day >= 1 && r.day <= 31 && isDayKey(r.from)),
      closed: s.closed && typeof s.closed === 'object' ? s.closed : {},
      catBudgets: Object.fromEntries(Object.entries(s.catBudgets || {}).filter(([k, v]) => CAT[k] && typeof v === 'number' && v > 0)),
      seenSummary: typeof s.seenSummary === 'string' ? s.seenSummary : '',
      settings,
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? normalize(JSON.parse(raw)) : defaultState();
    } catch {
      return defaultState();
    }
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
    history: { view: 'harcama', q: '', cat: null },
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
  const round2 = n => Math.round(n * 100) / 100;
  const round3 = n => Math.round(n * 1000) / 1000;

  // Ay anahtarları: "2026-12"
  const ymOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  const shiftYm = (ym, n) => { const [y, m] = ym.split('-').map(Number); return ymOf(new Date(y, m - 1 + n, 1)); };

  const moneyFmt = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const moneyFmt2 = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const numFmt = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  const qtyFmt = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 3 });
  const fLong = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
  const fDayMonth = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' });
  const fMonthYear = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' });
  const fTime = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });

  const money = v => (Number.isInteger(v) ? moneyFmt : moneyFmt2).format(v);
  const cap = s => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
  const lower = s => s.toLocaleLowerCase('tr-TR');
  const inputNum = v => (v || v === 0 ? qtyFmt.format(v) : '');

  function bigMoney(v) {
    const neg = v < 0;
    const a = Math.abs(v);
    const whole = Math.trunc(a);
    const frac = Math.round((a - whole) * 100);
    const dec = frac ? `<span class="dec">,${pad(frac)}</span>` : '';
    return `${neg ? '−' : ''}<span class="cur">₺</span>${numFmt.format(whole)}${dec}`;
  }

  /** "1.250,50", "1250.5", "12.500" gibi girişleri sayıya çevirir. */
  function parseAmount(str) {
    let s = String(str ?? '').trim().replace(/[^\d.,]/g, '');
    if (!s) return NaN;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = Number(s);
    return Number.isFinite(n) ? round3(n) : NaN;
  }

  const sum = list => round2(list.reduce((t, e) => t + e.amount, 0));
  const byNewest = (a, b) => (b.date.localeCompare(a.date)) || ((b.createdAt || 0) - (a.createdAt || 0));

  /** Türkçe gün eki: 1'i, 2'si, 6'sı, 9'u, 20'si … */
  function dayWithSuffix(n) {
    const last = n % 10;
    const suf = last === 0
      ? ({ 10: 'u', 20: 'si', 30: 'u' }[n] || 'ı')
      : { 1: 'i', 2: 'si', 3: 'ü', 4: 'ü', 5: 'i', 6: 'sı', 7: 'si', 8: 'i', 9: 'u' }[last];
    return `${n}'${suf}`;
  }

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
  const savColor = id => { const c = SAV[id] || SAV.diger; return isDark() ? c.dark : c.light; };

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
      const k = keyOf(r.start);
      if (k === todayKey()) return 'Bugün';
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

  /* ---------- Seri ve unutulan gün ---------- */

  /** Art arda kapatılan gün sayısı. Dün açık kaldıysa öğlene kadar seri "risk altında" sayılır, sıfırlanmaz. */
  function streakInfo(now = new Date()) {
    const tk = keyOf(now), yk = keyOf(addDays(now, -1));
    let d = state.closed[tk] ? dayOnly(now) : addDays(now, -1);
    let atRisk = false;
    if (!state.closed[tk] && !state.closed[yk] && now.getHours() < GRACE_HOUR) {
      d = addDays(now, -2);
      atRisk = true;
    }
    let n = 0;
    while (state.closed[keyOf(d)]) { n++; d = addDays(d, -1); }
    return { n, atRisk: atRisk && n > 0 };
  }

  function canCloseYesterday(now = new Date()) {
    const yk = keyOf(addDays(now, -1));
    if (state.closed[yk] || now.getHours() >= GRACE_HOUR) return false;
    return !!state.closed[keyOf(addDays(now, -2))] || state.expenses.some(e => e.date === yk);
  }

  function sozOfDay() {
    const now = new Date();
    const doy = Math.floor((dayOnly(now) - new Date(now.getFullYear(), 0, 0)) / 864e5);
    return SOZLER[doy % SOZLER.length];
  }

  /* ---------- Sabit giderler ---------- */

  function dueDate(rule, ym) {
    const [y, m] = ym.split('-').map(Number);
    const last = new Date(y, m, 0).getDate();
    return new Date(y, m - 1, Math.min(rule.day, last));
  }

  /** Vadesi gelen sabit giderleri deftere yazar. Uygulama her açıldığında çalışır. */
  function applyRecurring({ silent = false } = {}) {
    const today = dayOnly(new Date());
    const nowYm = ymOf(today);
    const added = [];
    for (const r of state.recurring) {
      if (!r.active) continue;
      let ym = r.last ? shiftYm(r.last, 1) : r.from.slice(0, 7);
      while (ym <= nowYm) {
        const due = dueDate(r, ym);
        if (due > today) break;
        if (keyOf(due) >= r.from) {
          state.expenses.push({
            id: uid(), amount: r.amount, cat: r.cat, note: r.name, date: keyOf(due),
            createdAt: due.getTime() + 9 * 36e5, recurringId: r.id,
          });
          added.push(r);
        }
        r.last = ym;
        ym = shiftYm(ym, 1);
      }
    }
    if (added.length) {
      save();
      if (!silent) {
        toast(added.length === 1
          ? `${added[0].name} (${money(added[0].amount)}) deftere eklendi.`
          : `${added.length} sabit gider deftere eklendi.`);
      }
    }
  }

  /** Önümüzdeki `days` gün içinde vadesi gelecek sabit giderler. */
  function upcomingFixed(days) {
    const today = dayOnly(new Date());
    const nowYm = ymOf(today);
    const out = [];
    for (const r of state.recurring) {
      if (!r.active) continue;
      for (const ym of [nowYm, shiftYm(nowYm, 1)]) {
        if (r.last && ym <= r.last) continue;
        const due = dueDate(r, ym);
        const diff = Math.round((due - today) / 864e5);
        if (diff > 0 && diff <= days) out.push({ r, due, diff });
      }
    }
    return out.sort((a, b) => a.due - b.due);
  }

  function pendingFixedThisMonth() {
    const today = dayOnly(new Date());
    const nowYm = ymOf(today);
    return round2(state.recurring
      .filter(r => r.active && (!r.last || r.last < nowYm) && dueDate(r, nowYm) > today)
      .reduce((t, r) => t + r.amount, 0));
  }

  /* ---------- Gelir ve birikim ---------- */

  const unitShort = u => UNIT_SHORT[u] || u;
  // Küçük birim fiyatlarında kuruşu göster (dolar 46,50), büyüklerde yuvarla (altın 6.150).
  const unitPrice = v => money(v < 1000 ? round2(v) : Math.round(v));

  function qtyText(q, unit) {
    if (unit === '₺') return money(round2(q));
    const n = qtyFmt.format(q);
    if (unit === 'gram') return `${n} gr`;
    if (unit === 'dolar') return `$${n}`;
    if (unit === 'euro') return `€${n}`;
    if (unit === 'sterlin') return `£${n}`;
    return `${n} ${unit}`;
  }

  function holdingName(kind, unit) {
    if (kind === 'altin') {
      return { gram: 'Gram altın', 'çeyrek': 'Çeyrek altın', 'yarım': 'Yarım altın', tam: 'Tam altın', cumhuriyet: 'Cumhuriyet altını' }[unit] || 'Altın';
    }
    if (kind === 'doviz') return cap(unit);
    return SAV[kind].name;
  }

  function holdingShort(h) {
    if (h.kind === 'altin' && h.unit === 'gram') return `${qtyFmt.format(h.qty)} gr altın`;
    if (h.kind === 'altin') return `${qtyFmt.format(h.qty)} ${h.unit}`;
    if (h.kind === 'gumus') return `${qtyFmt.format(h.qty)} gr gümüş`;
    return qtyText(h.qty, h.unit);
  }

  /** Birikimleri tür ve birime göre toplar: elde kalan miktar, maliyet, ortalama fiyat. */
  function holdings(exceptId) {
    const map = new Map();
    for (const s of state.savings) {
      if (s.id === exceptId) continue;
      const key = `${s.kind}|${s.unit}`;
      const h = map.get(key) || { key, kind: s.kind, unit: s.unit, qty: 0, cost: 0, items: [] };
      const sign = s.dir === 'out' ? -1 : 1;
      h.qty += sign * s.qty;
      h.cost += sign * s.amount;
      h.items.push(s);
      map.set(key, h);
    }
    return [...map.values()]
      .map(h => ({ ...h, qty: round3(h.qty), cost: round2(h.cost), avg: h.qty > 0 ? h.cost / h.qty : 0 }))
      .sort((a, b) => b.cost - a.cost);
  }

  const savingsTotal = () => round2(state.savings.reduce((t, s) => t + (s.dir === 'out' ? -s.amount : s.amount), 0));

  function monthSummary(date) {
    const r = periodRange('ay', date);
    const income = sum(state.incomes.filter(e => inRange(e, r)));
    const expense = sum(expensesIn(r));
    const saved = round2(state.savings.filter(e => inRange(e, r)).reduce((t, s) => t + (s.dir === 'out' ? -s.amount : s.amount), 0));
    return { income, expense, saved, left: round2(income - expense - saved) };
  }

  /* ---------- Canlı kur ---------- */

  function loadRates() {
    try {
      const r = JSON.parse(localStorage.getItem(RATES_KEY));
      return r && r.items && r.at ? r : null;
    } catch { return null; }
  }

  let rates = loadRates();
  let rateStatus = NativeHttp ? 'idle' : 'web'; // idle | loading | ok | offline | error | web
  if (!NativeHttp && !rates && window.PARANERDE_DEMO) {
    rates = { at: Date.now(), sample: true, items: Object.fromEntries(Object.entries(SAMPLE_RATES).map(([k, [alis, satis]]) => [k, { alis, satis }])) };
  }

  const parseTR = v => { const n = Number(String(v).replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };

  async function getJSON(url) {
    const res = await NativeHttp.get({ url, headers: { Accept: 'application/json' }, connectTimeout: 8000, readTimeout: 8000 });
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    return typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
  }

  /** İnternet varsa kurları çeker. Yoksa ya da hata olursa uygulama hiç etkilenmez. */
  async function refreshRates({ force = false } = {}) {
    if (!NativeHttp) return;
    if (!navigator.onLine) { rateStatus = 'offline'; softRender(); return; }
    if (!force && rates && !rates.sample && Date.now() - rates.at < 5 * 60e3) { rateStatus = 'ok'; return; }
    if (rateStatus === 'loading') return;
    rateStatus = 'loading';
    softRender();
    try {
      const lists = await Promise.all(RATE_URLS.map(getJSON));
      const items = {};
      for (const x of lists.flat()) {
        const alis = parseTR(x.Alis), satis = parseTR(x.Satis);
        if (x.Kod && alis > 0) items[x.Kod] = { alis, satis: satis > 0 ? satis : alis };
      }
      if (!items.GA && !items.USD) throw new Error('Kur listesi boş');
      rates = { at: Date.now(), items };
      try { localStorage.setItem(RATES_KEY, JSON.stringify(rates)); } catch { /* önemli değil */ }
      rateStatus = 'ok';
    } catch {
      rateStatus = navigator.onLine ? 'error' : 'offline';
    }
    softRender();
  }

  /** Kur ekranda görünüyorsa, kullanıcıyı rahatsız etmeden tazele. */
  function softRender() {
    if (ui.sheet) return;
    if (ui.tab === 'bugun' || (ui.tab === 'defter' && ui.history.view === 'birikim')) render({ animate: false });
  }

  function rateFor(kind, unit) {
    if (!rates) return null;
    for (const code of RATE_CODES[`${kind}|${unit}`] || []) if (rates.items[code]) return rates.items[code];
    return null;
  }

  function whenText2(at) {
    const d = new Date(at);
    return keyOf(d) === todayKey() ? fTime.format(d) : `${fDayMonth.format(d)} ${fTime.format(d)}`;
  }

  function rateStatusText() {
    if (rates && rates.sample) return 'Örnek kurlar · canlı kur telefon uygulamasında';
    if (!NativeHttp) return rates ? `Son bilinen kur · ${whenText2(rates.at)}` : 'Canlı kur telefon uygulamasında çalışır.';
    if (rateStatus === 'loading') return 'Kurlar güncelleniyor…';
    if (rateStatus === 'offline') return rates ? `İnternet yok · son bilinen kur ${whenText2(rates.at)}` : 'İnternet yok · kur alınamadı';
    if (rateStatus === 'error') return rates ? `Güncellenemedi · son bilinen kur ${whenText2(rates.at)}` : 'Kurlar şu an alınamadı.';
    return rates ? `Altınkaynak · ${whenText2(rates.at)}` : '';
  }

  /** Varlığın bugünkü değeri (Altınkaynak alış fiyatıyla). Kuru olmayanlar maliyetle sayılır. */
  function holdingValue(h) {
    if (h.kind === 'nakit') return { value: h.cost, live: false };
    const r = rateFor(h.kind, h.unit);
    return r ? { value: round2(h.qty * r.alis), live: true, rate: r } : { value: h.cost, live: false };
  }

  function portfolio() {
    const hs = holdings().filter(h => h.qty > 0.0005);
    let value = 0, liveCost = 0, liveValue = 0;
    for (const h of hs) {
      const v = holdingValue(h);
      value += v.value;
      if (v.live) { liveCost += h.cost; liveValue += v.value; }
    }
    return { hs, cost: savingsTotal(), value: round2(value), live: liveCost > 0, pl: round2(liveValue - liveCost), plPct: liveCost ? ((liveValue - liveCost) / liveCost) * 100 : 0 };
  }

  const plText = pl => `${pl >= 0 ? '+' : '−'}${money(Math.abs(Math.round(pl)))}`;

  /* ---------- Kira ---------- */

  const rentRule = () => state.recurring.find(r => r.id === state.settings.rent.ruleId) || null;

  /** Duraklatılmış bir sabit gider yeniden açılınca, aradaki aylar sonradan eklenmesin. */
  function resumeRule(r) {
    const today = dayOnly(new Date());
    const nowYm = ymOf(today);
    r.active = true;
    r.last = dueDate(r, nowYm) <= today ? nowYm : shiftYm(nowYm, -1);
  }

  function setRenting(on) {
    const rent = state.settings.rent;
    rent.on = on;
    let r = rentRule();
    if (on && !r) {
      // Sabit giderlerde zaten "Kira" varsa onu sahiplen, ikinci kez ekleme.
      r = state.recurring.find(x => lower(x.name) === 'kira');
      if (r) { r.isRent = true; rent.ruleId = r.id; }
    }
    if (r) {
      if (on && !r.active) resumeRule(r);
      if (!on) r.active = false;
    }
    save();
    render({ animate: false });
    if (!on) toast(r ? 'Kira aylık bütçeden çıkarıldı. Geçmiş kayıtlar defterde kalır.' : 'Kaydedildi.');
    else if (!r) setTimeout(() => $('#setRentAmount')?.focus(), 50);
  }

  function saveRent() {
    const amount = round2(parseAmount($('#setRentAmount').value));
    const day = Number($('#setRentDay').value);
    if (!(amount > 0)) { toast('Aylık kira tutarını yaz.'); return; }
    if (!(Number.isInteger(day) && day >= 1 && day <= 31)) { toast('Ödeme günü 1 ile 31 arasında olmalı.'); return; }

    let r = rentRule();
    if (r && r.active && r.amount === amount && r.day === day) return; // değişiklik yok
    const before = state.expenses.length;
    if (r) {
      Object.assign(r, { amount, day });
      if (!r.active) resumeRule(r);
    } else {
      const today = dayOnly(new Date());
      r = {
        id: uid(), name: 'Kira', amount, cat: 'ev', day, active: true, isRent: true,
        from: keyOf(new Date(today.getFullYear(), today.getMonth(), 1)), last: null, createdAt: Date.now(),
      };
      state.recurring.push(r);
      state.settings.rent.ruleId = r.id;
    }
    applyRecurring({ silent: true });
    save();
    toast(state.expenses.length > before
      ? `Kira her ayın ${dayWithSuffix(day)} bütçenden düşülecek. Bu ayınki de deftere yazıldı.`
      : `Kira her ayın ${dayWithSuffix(day)} bütçenden düşülecek.`);
  }

  /* ---------- Coin ve kasa ---------- */

  /** Kazanılan coinler kayıtlardan hesaplanır; dünü sonradan kapatmak da sayılır. */
  function coinLedger() {
    const days = Object.keys(state.closed).filter(isDayKey).sort();
    const spent = new Set(state.expenses.filter(e => !e.recurringId).map(e => e.date));
    const out = [];
    let prev = null, run = 0;
    for (const k of days) {
      run = prev && keyOf(addDays(fromKey(prev), 1)) === k ? run + 1 : 1;
      prev = k;
      out.push({ date: k, amount: 1, reason: 'Defter kapandı' });
      if (!spent.has(k)) out.push({ date: k, amount: 2, reason: 'Harcamasız gün' });
      if (run % 30 === 0) out.push({ date: k, amount: 15, reason: `${run} günlük seri` });
      else if (run % 7 === 0) out.push({ date: k, amount: 5, reason: `${run} günlük seri` });
    }
    return out;
  }

  function coinInfo() {
    const ledger = coinLedger();
    const total = ledger.reduce((t, e) => t + e.amount, 0);
    let i = 0;
    LEVELS.forEach((l, j) => { if (total >= l.min) i = j; });
    const level = LEVELS[i], next = LEVELS[i + 1];
    const pct = next ? ((total - level.min) / (next.min - level.min)) * 100 : 100;
    return { ledger, total, level, next, pct };
  }

  /* ---------- Kategori bütçeleri ---------- */

  const catBudget = id => Number(state.catBudgets[id]) || 0;

  function budgetStatus(cat, date = new Date()) {
    const budget = catBudget(cat);
    if (!budget) return null;
    const spent = sum(expensesIn(periodRange('ay', date)).filter(e => e.cat === cat));
    return { cat, budget, spent, pct: (spent / budget) * 100, left: round2(budget - spent) };
  }

  /** Harcama yazıldıktan sonra o kategorinin bütçesi dolmak üzereyse haber ver. */
  function budgetNudge(cat, date) {
    if (date.slice(0, 7) !== ymOf(new Date())) return;
    const st = budgetStatus(cat);
    if (!st) return;
    if (st.left < 0) toast(`${catName(cat)} bütçesi ${money(-st.left)} aşıldı.`);
    else if (st.pct >= 85) toast(`${catName(cat)} bütçesinde ${money(st.left)} kaldı.`);
  }

  const cbTotalText = () => {
    const t = round2(Object.values(state.catBudgets).reduce((a, b) => a + b, 0));
    const b = Number(state.settings.budget) || 0;
    return t ? `Kategori sınırları toplamı ${money(t)}${b ? ` · aylık bütçen ${money(b)}` : ''}` : 'Henüz sınır yok.';
  };

  /* ---------- Aylık özet ---------- */

  function monthReport(ym) {
    const start = fromKey(`${ym}-01`);
    const r = periodRange('ay', start);
    const today = dayOnly(new Date());
    const isCurrent = r.end >= today;
    const lastDay = isCurrent ? today : r.end;
    const elapsed = Math.max(0, Math.round((lastDay - r.start) / 864e5) + 1);

    const items = expensesIn(r);
    const total = sum(items);
    const prevStart = new Date(start.getFullYear(), start.getMonth() - 1, 1);
    let prevRange = periodRange('ay', prevStart);
    if (isCurrent) {
      const end = addDays(prevStart, elapsed - 1);
      prevRange = { start: prevStart, end: end > prevRange.end ? prevRange.end : end };
    }
    const prevTotal = sum(expensesIn(prevRange));

    const byCat = {};
    items.forEach(e => { byCat[e.cat] = (byCat[e.cat] || 0) + e.amount; });
    const cats = Object.entries(byCat)
      .map(([cat, v]) => ({ cat, total: round2(v), pct: total ? (v / total) * 100 : 0 }))
      .sort((a, b) => b.total - a.total);

    const spentDays = new Set(items.filter(e => !e.recurringId).map(e => e.date));
    let closedDays = 0, quiet = 0;
    const moods = { olculu: 0, dengeli: 0, kacti: 0 };
    for (let i = 0; i < elapsed; i++) {
      const k = keyOf(addDays(r.start, i));
      const c = state.closed[k];
      if (c) { closedDays++; if (c.mood in moods) moods[c.mood]++; }
      if (!spentDays.has(k)) quiet++;
    }
    const coins = coinLedger().filter(e => e.date.startsWith(ym)).reduce((t, e) => t + e.amount, 0);

    return {
      ym, start, total, prevTotal, cats, elapsed, closedDays, quiet, moods, coins, isCurrent,
      m: monthSummary(start),
      delta: prevTotal ? ((total - prevTotal) / prevTotal) * 100 : null,
      cmpLabel: isCurrent ? 'Geçen ayın aynı günlerine göre' : 'Geçen aya göre',
      title: cap(fMonthYear.format(start)),
    };
  }

  function verdict(rep) {
    if (!rep.total) return 'Bu ay deftere harcama yazılmamış.';
    if (rep.delta === null) return 'İlk ayın tamam. Defterin artık seni tanıyor.';
    const p = Math.round(Math.abs(rep.delta));
    if (rep.delta <= -1) return `${rep.cmpLabel} %${p} daha az harcadın. Böyle devam.`;
    if (rep.delta < 1) return 'Geçen ayla neredeyse aynı harcadın. İstikrar da bir başarı.';
    return `${rep.cmpLabel} %${p} daha fazla harcadın. Gelecek ay ${catName(rep.cats[0].cat)} tarafına göz kulak ol.`;
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /** Paylaşılacak özet görseli (1080×1350). Tutarlar isteğe bağlı. */
  async function summaryCanvas(rep, showAmounts) {
    try {
      await Promise.all(['600 90px "Cormorant Garamond"', '500 120px Manrope', '600 30px Manrope', '400 30px Manrope']
        .map(f => document.fonts.load(f)));
    } catch { /* yedek yazı tipiyle devam */ }

    const W = 1080, H = 1350;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const ivory = '#F3EDE0', muted = '#B9C2B4', gold = '#CDB07C';
    const serif = '"Cormorant Garamond", Georgia, serif', sans = 'Manrope, system-ui, sans-serif';
    const text = (str, x, y, font, color, align = 'left') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(str, x, y); };

    g.fillStyle = '#1D382E'; g.fillRect(0, 0, W, H);
    const glow = g.createRadialGradient(W, 0, 0, W, 0, 900);
    glow.addColorStop(0, 'rgba(205,176,124,.22)'); glow.addColorStop(1, 'rgba(205,176,124,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(205,176,124,.38)'; g.lineWidth = 3; roundRect(g, 40, 40, W - 80, H - 80, 44); g.stroke();

    g.font = `600 52px ${serif}`; g.textAlign = 'left';
    let x = 100;
    for (const [part, col] of [['para', ivory], ['N', gold], ['erde', ivory]]) { g.fillStyle = col; g.fillText(part, x, 150); x += g.measureText(part).width; }
    text('AYIN ÖZETİ', W - 100, 148, `600 24px ${sans}`, muted, 'right');
    text(rep.title, 100, 300, `600 92px ${serif}`, ivory);

    if (showAmounts) {
      text(money(Math.round(rep.total)), 96, 460, `500 120px ${sans}`, ivory);
      text('harcandı', 100, 520, `400 32px ${sans}`, muted);
    } else if (rep.cats[0]) {
      text(`%${Math.round(rep.cats[0].pct)}`, 96, 460, `500 120px ${sans}`, ivory);
      text(`en büyük pay: ${catName(rep.cats[0].cat)}`, 100, 520, `400 32px ${sans}`, muted);
    }
    if (rep.delta !== null) {
      text(`${rep.cmpLabel} %${Math.round(Math.abs(rep.delta))} ${rep.delta > 0 ? 'daha fazla' : 'daha az'}`, 100, 580, `600 30px ${sans}`, gold);
    }

    let y = 690;
    text('PARA EN ÇOK BURAYA GİTTİ', 100, y, `600 22px ${sans}`, muted);
    y += 62;
    for (const cat of rep.cats.slice(0, 3)) {
      text(catName(cat.cat), 100, y, `600 32px ${sans}`, ivory);
      text(showAmounts ? `${money(Math.round(cat.total))} · %${Math.round(cat.pct)}` : `%${Math.round(cat.pct)}`, W - 100, y, `600 30px ${sans}`, ivory, 'right');
      y += 24;
      g.fillStyle = 'rgba(243,237,224,.12)'; roundRect(g, 100, y, W - 200, 12, 6); g.fill();
      const grad = g.createLinearGradient(100, 0, W - 100, 0);
      grad.addColorStop(0, '#A7844C'); grad.addColorStop(1, '#E2C690');
      g.fillStyle = grad; roundRect(g, 100, y, Math.max(12, (W - 200) * cat.pct / 100), 12, 6); g.fill();
      y += 70;
    }

    const sy = 1120;
    g.strokeStyle = 'rgba(243,237,224,.14)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(100, sy - 92); g.lineTo(W - 100, sy - 92); g.stroke();
    [[`${rep.closedDays}/${rep.elapsed}`, 'gün defter kapandı'], [`${rep.quiet}`, 'harcamasız gün'], [`+${rep.coins}`, 'coin']]
      .forEach(([v, l], i) => {
        const cx = 100 + i * ((W - 200) / 3);
        text(v, cx, sy, `600 54px ${sans}`, ivory);
        text(l, cx, sy + 42, `400 24px ${sans}`, muted);
      });
    text('paran nerede? · paraNerde', W / 2, H - 92, `500 24px ${sans}`, 'rgba(243,237,224,.5)', 'center');
    return c;
  }

  async function shareSummary(ym) {
    const rep = monthReport(ym);
    const show = !!$('#fShowAmounts')?.checked;
    let canvas;
    try { canvas = await summaryCanvas(rep, show); } catch { toast('Görsel hazırlanamadı.'); return; }
    const dataUrl = canvas.toDataURL('image/png');
    const name = `paranerde-${ym}.png`;
    const text = `${rep.title} özetim · paraNerde`;
    try {
      if (FS && ShareP) {
        const { uri } = await FS.writeFile({ path: name, data: dataUrl.split(',')[1], directory: 'CACHE' });
        await ShareP.share({ title: text, text, files: [uri], dialogTitle: 'Özeti paylaş' });
        return;
      }
      const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
      const file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: text });
        return;
      }
    } catch (err) {
      if (err && (err.name === 'AbortError' || /cancel/i.test(err.message || ''))) return; // kullanıcı vazgeçti
    }
    openImageSheet(dataUrl, name);
  }

  /* ================= Görünümler ================= */

  const views = { bugun: viewToday, rapor: viewReport, defter: viewHistory, ayarlar: viewSettings };

  function render({ animate = true } = {}) {
    applyTheme();
    $('#topDate').textContent = cap(fLong.format(new Date()));
    const view = $('#view');
    view.className = animate ? 'fade' : '';
    view.innerHTML = views[ui.tab]();
    document.querySelectorAll('.tab[data-tab]').forEach(b => {
      b.classList.toggle('on', b.dataset.tab === ui.tab);
      if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (ui.tab === 'defter' && ui.history.view === 'harcama') renderHistoryList();
  }

  /* ---------- Bugün ---------- */

  function viewToday() {
    const now = new Date();
    const tk = keyOf(now);
    const todays = state.expenses.filter(e => e.date === tk).sort(byNewest);
    const h = now.getHours();
    const greet = h < 5 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : h < 23 ? 'İyi akşamlar' : 'İyi geceler';
    const name = state.settings.name ? `, <em>${esc(state.settings.name)}</em>` : '';

    return `
      <p class="greet">${greet}${name}.</p>
      ${heroCard(now, sum(todays))}
      ${ritualCard(now)}
      ${summaryCta(now)}
      ${alertsCard(now)}
      ${moneyTiles(now)}
      ${upcomingCard()}
      <div class="section-title">
        <h2>Bugünün defteri</h2>
        <span class="muted">${todays.length ? `${todays.length} kayıt` : ''}</span>
      </div>
      ${todays.length
        ? `<div class="list card">${todays.map(e => entryRow(e)).join('')}</div>`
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
      const pending = pendingFixedThisMonth();
      const pct = Math.min(100, (monthTotal / budget) * 100);
      const left = budget - monthTotal - pending;
      const daysLeft = mr.end.getDate() - now.getDate() + 1;
      const over = budget - monthTotal < 0;
      let line;
      if (over) line = `Bütçeyi <strong>${money(round2(monthTotal - budget))}</strong> aştın. Ay sonuna ${daysLeft} gün var, biraz yavaşlayalım.`;
      else if (left <= 0) line = `Yaklaşan sabit giderlerle bütçe doluyor. Bu ay ekstra harcamaya yer kalmadı.`;
      else line = `Ay sonuna kadar günde <strong>${money(Math.floor(left / daysLeft))}</strong> harcayabilirsin.${pending ? ` <span class="fine">Yaklaşan ${money(pending)} sabit gider hesaba katıldı.</span>` : ''}`;
      foot = `
        <div class="split"><span>Bu ay <strong>${money(monthTotal)}</strong></span><span>${money(budget)} bütçe</span></div>
        <div class="meter ${over ? 'over' : ''}"><span style="width:${pct.toFixed(1)}%"></span></div>
        <div>${line}</div>`;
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

  function ritualCard(now) {
    const tk = keyOf(now);
    const yk = keyOf(addDays(now, -1));
    const closed = state.closed[tk];
    const { n, atRisk } = streakInfo(now);
    const ws = startOfWeek(now);
    const grace = canCloseYesterday(now);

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
          <div><b style="color:var(--ink)">Bugünün defteri kapandı.</b><br>${mood ? `<span class="mood-inline">${coinStack(mood.coins)}Gün ${lower(mood.label)} geçti.</span>` : ''} Yarın akşam görüşürüz.</div>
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

    const graceBox = grace ? `
      <div class="grace">
        ${coinStack(1)}
        <div><b>Dünü kapatmayı unuttun.</b><span>${atRisk
          ? `Öğlene kadar kapatırsan ${n} günlük serin devam eder.`
          : 'Öğlene kadar kapatabilirsin.'}</span></div>
        <button class="btn gold sm" data-action="close-day" data-day="${yk}">Dünü kapat</button>
      </div>` : '';

    return `
      <section class="card ritual">
        <div class="ritual-head">
          ${head}
          <div class="streak ${atRisk ? 'risk' : ''}" title="Art arda kapatılan gün sayısı"><b>${n}</b><small>gün seri</small></div>
        </div>
        ${graceBox}
        <div class="week">${week}</div>
        ${closed ? '' : `<button class="btn ${now.getHours() >= 19 ? 'gold' : 'primary'} block" data-action="close-day" data-day="${tk}">Bugünü kapat</button>`}
        ${kasaStrip()}
      </section>`;
  }

  function kasaStrip() {
    const c = coinInfo();
    return `
      <button class="kasa" data-action="kasa" aria-label="Kasanı aç">
        ${coinStack(3)}
        <span class="k-t"><b>${c.total} coin · ${c.level.name}</b>
          <small>${c.next ? `${c.next.name} olmana ${c.next.min - c.total} coin kaldı` : 'En üst seviyedesin'}</small></span>
        <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
        <span class="k-bar"><span style="width:${c.pct.toFixed(1)}%"></span></span>
      </button>`;
  }

  function summaryCta(now) {
    if (now.getDate() > 7) return '';
    const ym = shiftYm(ymOf(now), -1);
    if (state.seenSummary === ym || !state.expenses.some(e => e.date.startsWith(ym))) return '';
    const month = cap(new Intl.DateTimeFormat('tr-TR', { month: 'long' }).format(fromKey(`${ym}-01`)));
    return `
      <button class="card summary-cta" data-action="summary" data-ym="${ym}">
        ${coinStack(2)}
        <span><small>Ayın özeti hazır</small><b>${month} nasıl geçti?</b></span>
        <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
      </button>`;
  }

  function budgetLine(x) {
    const over = x.left < 0;
    return `
      <div class="al-row">
        <div class="head">
          <span><i style="background:${catColor(x.cat)}"></i><b>${esc(catName(x.cat))}</b></span>
          <span class="${over ? 'loss' : ''}">${over ? `${money(-x.left)} aşıldı` : `${money(x.left)} kaldı`}</span>
        </div>
        <div class="bar-line ${over ? 'over' : 'warn'}"><span style="width:${Math.min(100, x.pct).toFixed(1)}%"></span></div>
        <small>${money(Math.round(x.spent))} / ${money(x.budget)}</small>
      </div>`;
  }

  function alertsCard(now) {
    const list = CATEGORIES.map(c => budgetStatus(c.id, now)).filter(x => x && x.pct >= 85)
      .sort((a, b) => b.pct - a.pct).slice(0, 3);
    if (!list.length) return '';
    return `
      <div class="section-title"><h2>Bütçe uyarıları</h2><button class="link" data-action="cat-budgets">Düzenle</button></div>
      <section class="card alerts">${list.map(budgetLine).join('')}</section>`;
  }

  function moneyTiles(now) {
    const m = monthSummary(now);
    const pf = portfolio();
    const total = pf.cost;
    const hs = pf.hs;

    const kasa = m.income
      ? `<b class="num ${m.left < 0 ? 'neg' : ''}">${money(Math.round(m.left))}</b>
         <span>${money(m.income)} gelirden</span>`
      : `<b class="faint">—</b><span>Gelirini ekle, ne kaldığını görelim</span>`;

    const birikim = total > 0
      ? `<b class="num">${money(Math.round(pf.value))}</b>
         <span>${esc(hs.slice(0, 2).map(holdingShort).join(' · '))}</span>
         ${pf.live ? `<em class="pl ${pf.pl >= 0 ? 'gain' : 'loss'}">${plText(pf.pl)} · bugünkü kurla</em>` : ''}`
      : `<b class="faint">—</b><span>İlk birikimini ekle</span>`;

    return `
      <div class="tiles">
        <button class="card tile" data-action="${m.income ? 'open-defter' : 'add'}" data-view="gelir" data-type="gelir">
          <small>Bu ay elinde kalan</small>${kasa}
        </button>
        <button class="card tile" data-action="${total > 0 ? 'open-defter' : 'add'}" data-view="birikim" data-type="birikim">
          <small>Birikimin</small>${birikim}
        </button>
      </div>`;
  }

  function whenText(diff, due) {
    if (diff === 1) return `Yarın · ${fDayMonth.format(due)}`;
    return `${diff} gün sonra · ${fDayMonth.format(due)}`;
  }

  function upcomingCard() {
    const list = upcomingFixed(10).slice(0, 3);
    if (!list.length) return '';
    return `
      <div class="section-title"><h2>Yaklaşan ödemeler</h2>
        <button class="link" data-action="open-defter" data-view="sabit">Tümü</button></div>
      <div class="list card">${list.map(({ r, due, diff }) => `
        <button class="entry" data-action="edit-rule" data-id="${esc(r.id)}">
          <span class="cdot" style="background:${catColor(r.cat)}"></span>
          <span class="t"><b>${esc(r.name)}</b><span>${whenText(diff, due)}</span></span>
          <span class="a">${money(r.amount)}</span>
        </button>`).join('')}
      </div>`;
  }

  function entryRow(e) {
    const when = e.recurringId ? '' : (e.createdAt ? fTime.format(new Date(e.createdAt)) : '');
    const sub = [esc(catName(e.cat)), when].filter(Boolean).join(' · ');
    return `
      <button class="entry" data-action="edit" data-id="${esc(e.id)}">
        <span class="cdot" style="background:${catColor(e.cat)}"></span>
        <span class="t"><b>${esc(e.note || catName(e.cat))}</b><span>${sub}${e.recurringId ? '<i class="tag">Sabit</i>' : ''}</span></span>
        <span class="a">${money(e.amount)}</span>
      </button>`;
  }

  function incomeRow(e) {
    const kind = (INC[e.kind] || INC.diger).name;
    return `
      <button class="entry" data-action="edit-income" data-id="${esc(e.id)}">
        <span class="cdot" style="background:var(--down)"></span>
        <span class="t"><b>${esc(e.note || kind)}</b><span>${esc(kind)} · ${fDayMonth.format(fromKey(e.date))}</span></span>
        <span class="a plus">+${money(e.amount)}</span>
      </button>`;
  }

  function savingRow(s) {
    const out = s.dir === 'out';
    const name = holdingName(s.kind, s.unit);
    let sub;
    if (out) {
      sub = `Kullanıldı · ${qtyText(s.qty, s.unit)}${s.value ? ` · bozdurma ${money(s.value)}` : ''}`;
    } else if (s.kind === 'nakit') {
      sub = 'Nakit / Hesap';
    } else {
      sub = `${qtyText(s.qty, s.unit)} · ${unitPrice(s.price)}/${unitShort(s.unit)}`;
    }
    return `
      <button class="entry" data-action="edit-saving" data-id="${esc(s.id)}">
        <span class="cdot" style="background:${savColor(s.kind)}"></span>
        <span class="t"><b>${esc(s.note || name)}</b><span>${esc(sub)} · ${fDayMonth.format(fromKey(s.date))}</span></span>
        <span class="a ${out ? 'minus' : 'gold'}">${out ? '−' : ''}${money(s.amount)}</span>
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
      ${mode === 'ay' && total ? `<button class="btn ghost block sum-open" data-action="summary" data-ym="${ymOf(r.start)}">${coinStack(2)}Ayın özetini gör</button>` : ''}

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

        <div class="section-title"><h2>Kategoriler</h2>${mode === 'ay'
          ? '<button class="link" data-action="cat-budgets">Bütçeler</button>'
          : `<span class="muted">${items.length} işlem</span>`}</div>
        <section class="card cats">
          ${rows.map(x => {
            const st = mode === 'ay' ? budgetStatus(x.cat, r.start) : null;
            const width = st ? Math.min(100, st.pct) : Math.max(2, x.pct);
            const level = st ? (st.pct > 100 ? 'over' : st.pct >= 85 ? 'warn' : '') : '';
            return `
            <div class="cat-row">
              <div class="head"><span><b>${esc(catName(x.cat))}</b><small>${x.count} işlem</small></span>
                <span class="num">${money(round2(x.total))}${st ? `<small class="of"> / ${money(st.budget)}</small>` : ''}</span></div>
              <div class="bar"><span class="${level}" style="width:${width.toFixed(1)}%;background:${catColor(x.cat)}"></span></div>
            </div>`;
          }).join('')}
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
        transform="rotate(-90 50 50)"><title>${esc(catName(x.cat))}: ${money(round2(x.total))}</title></circle>`;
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
    const lastKey = isCurrent ? todayKey() : keyOf(r.end);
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

    if (mode === 'ay') {
      const fixed = sum(items.filter(e => e.recurringId));
      if (fixed) lines.push(['Sabit giderler', `${money(Math.round(fixed))} · %${Math.round((fixed / total) * 100)}`]);
      const m = monthSummary(r.start);
      if (m.income) {
        lines.push(['Gelir', money(m.income)], ['Birikime ayrılan', money(m.saved)],
          ['Elde kalan', `<span class="${m.left < 0 ? 'neg' : ''}">${money(Math.round(m.left))}</span>`]);
      }
    }

    return `
      <div class="section-title"><h2>Kısaca</h2></div>
      <section class="card insights">
        ${lines.map(([k, v]) => `<div class="insight"><span>${k}</span><b>${v}</b></div>`).join('')}
      </section>`;
  }

  /* ---------- Defter ---------- */

  function viewHistory() {
    const v = ui.history.view;
    const seg = `
      <div class="seg four" role="tablist">
        ${[['harcama', 'Harcama'], ['gelir', 'Gelir'], ['birikim', 'Birikim'], ['sabit', 'Sabit']].map(([id, l]) =>
          `<button class="${id === v ? 'on' : ''}" data-action="hist-view" data-view="${id}" role="tab" aria-selected="${id === v}">${l}</button>`).join('')}
      </div>`;

    if (v === 'gelir') return seg + incomeView();
    if (v === 'birikim') return seg + savingsView();
    if (v === 'sabit') return seg + fixedView();

    const { q, cat } = ui.history;
    return `${seg}
      <input class="search gap" id="histSearch" type="search" placeholder="Notlarda ara…" value="${esc(q)}" autocomplete="off">
      <div class="chips">
        <button class="chip ${!cat ? 'on' : ''}" data-action="filter" data-cat="">Hepsi</button>
        ${CATEGORIES.map(c => `<button class="chip ${cat === c.id ? 'on' : ''}" data-action="filter" data-cat="${c.id}"><i style="background:${catColor(c.id)}"></i>${esc(c.name)}</button>`).join('')}
      </div>
      <div id="histList"></div>`;
  }

  function renderHistoryList() {
    const box = $('#histList');
    if (!box) return;
    const q = lower(ui.history.q.trim());
    const cat = ui.history.cat;
    const list = state.expenses
      .filter(e => (!cat || e.cat === cat) && (!q || lower(e.note || '').includes(q) || lower(catName(e.cat)).includes(q)))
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

  function incomeView() {
    const m = monthSummary(new Date());
    const list = state.incomes.slice().sort(byNewest);
    const groups = [];
    list.forEach(e => {
      const k = e.date.slice(0, 7);
      const g = groups[groups.length - 1];
      if (g && g.k === k) g.items.push(e); else groups.push({ k, items: [e] });
    });

    return `
      <section class="card summary">
        <p class="eyebrow">Bu ay elinde kalan</p>
        <div class="sum-big num ${m.left < 0 ? 'neg' : ''}">${bigMoney(Math.round(m.left))}</div>
        <div class="flow">
          <span><small>Gelir</small><b class="plus">+${money(m.income)}</b></span>
          <span><small>Harcama</small><b>−${money(m.expense)}</b></span>
          <span><small>Birikim</small><b>−${money(m.saved)}</b></span>
        </div>
        <button class="btn primary block" data-action="add" data-type="gelir">Gelir ekle</button>
      </section>
      ${groups.length ? groups.map(g => `
        <div class="day-group">
          <div class="day-head"><b>${cap(fMonthYear.format(fromKey(g.k + '-01')))}</b><span>+${money(sum(g.items))}</span></div>
          <div class="list card">${g.items.map(incomeRow).join('')}</div>
        </div>`).join('')
      : `<div class="card empty" style="margin-top:22px"><b>Henüz gelir yok.</b>Maaşını ya da ek gelirini yaz, ay sonunda elinde ne kaldığını birlikte görelim.</div>`}`;
  }

  function savingsView() {
    const pf = portfolio();
    const hs = pf.hs;
    const moves = state.savings.slice().sort(byNewest);
    const status = rateStatusText();

    return `
      <section class="card summary">
        <p class="eyebrow">${pf.live ? 'Birikimin bugün' : 'Bugüne kadar biriktirdiğin'}</p>
        <div class="sum-big num">${bigMoney(Math.round(pf.live ? pf.value : pf.cost))}</div>
        ${pf.live
          ? `<div class="flow two">
              <span><small>Alış maliyeti</small><b>${money(Math.round(pf.cost))}</b></span>
              <span><small>Kâr / zarar</small><b class="${pf.pl >= 0 ? 'gain' : 'loss'}">${plText(pf.pl)} · %${qtyFmt.format(Math.abs(Math.round(pf.plPct * 10) / 10))}</b></span>
            </div>`
          : `<p class="fine-line">Alış fiyatlarıyla hesaplanır.</p>`}
        <div class="btn-row">
          <button class="btn primary" data-action="add" data-type="birikim">Birikim ekle</button>
          <button class="btn ghost" data-action="use-saving" ${hs.length ? '' : 'disabled'}>Kullan</button>
        </div>
      </section>

      ${hs.length ? `
        <div class="section-title"><h2>Varlıkların</h2><span class="muted">Düzenlemek için dokun</span></div>
        <div class="list card">${hs.map(h => `
          <button class="entry" data-action="holding" data-key="${esc(h.key)}">
            <span class="cdot" style="background:${savColor(h.kind)}"></span>
            <span class="t"><b>${esc(holdingName(h.kind, h.unit))}</b><span>${h.kind === 'nakit'
              ? 'Nakit / Hesap'
              : `${esc(qtyText(h.qty, h.unit))} · ort. ${unitPrice(h.avg)}/${esc(unitShort(h.unit))}`}</span></span>
            ${holdingAmount(h)}
          </button>`).join('')}
        </div>` : ''}

      ${marketCard(status)}

      ${moves.length ? `
        <div class="section-title"><h2>Hareketler</h2></div>
        <div class="list card">${moves.slice(0, 200).map(savingRow).join('')}</div>`
      : `<div class="card empty" style="margin-top:22px"><b>Kumbaran boş.</b>Altın, döviz ya da kenara koyduğun parayı yaz. Kaçtan aldığını, ne kadar aldığını hep burada görürsün.</div>`}`;
  }

  function holdingAmount(h) {
    const v = holdingValue(h);
    if (!v.live) return `<span class="a">${money(Math.round(h.cost))}</span>`;
    const pl = v.value - h.cost;
    return `<span class="a two">${money(Math.round(v.value))}<small class="${pl >= 0 ? 'gain' : 'loss'}">${plText(pl)}</small></span>`;
  }

  function marketCard(status) {
    const rows = MARKET.map(([key, label]) => {
      const [kind, unit] = key.split('|');
      const r = rateFor(kind, unit);
      return r ? `<div class="mrow"><span>${label}</span><b>${unitPrice(r.alis)}</b><b>${unitPrice(r.satis)}</b></div>` : '';
    }).join('');
    return `
      <div class="section-title"><h2>Piyasa</h2>
        ${NativeHttp ? `<button class="link" data-action="refresh-rates" ${rateStatus === 'loading' ? 'disabled' : ''}>Yenile</button>` : ''}</div>
      <section class="card market">
        ${rows ? `<div class="mrow head"><span></span><span>Alış</span><span>Satış</span></div>${rows}` : ''}
        <p class="rate-status ${rateStatus}">${esc(status)}</p>
      </section>`;
  }

  function fixedView() {
    const rules = state.recurring.slice().sort((a, b) => (b.active - a.active) || (a.day - b.day));
    const active = rules.filter(r => r.active);
    const monthly = sum(active);

    return `
      <section class="card summary">
        <p class="eyebrow">Her ay giden</p>
        <div class="sum-big num">${bigMoney(monthly)}</div>
        <p class="fine-line">${active.length ? `${active.length} sabit gider, her ay ödeme gününde deftere kendiliğinden yazılır.` : 'Kira, fatura, abonelik… Bir kere ekle, her ay kendiliğinden deftere yazılsın.'}</p>
        <button class="btn primary block" data-action="add-rule">Sabit gider ekle</button>
      </section>
      ${rules.length ? `
        <div class="list card" style="margin-top:22px">${rules.map(r => `
          <button class="entry ${r.active ? '' : 'paused'}" data-action="edit-rule" data-id="${esc(r.id)}">
            <span class="cdot" style="background:${catColor(r.cat)}"></span>
            <span class="t"><b>${esc(r.name)}</b><span>Her ayın ${dayWithSuffix(r.day)} · ${esc(catName(r.cat))}${r.active ? '' : '<i class="tag">Duraklatıldı</i>'}</span></span>
            <span class="a">${money(r.amount)}</span>
          </button>`).join('')}
        </div>` : ''}`;
  }

  /* ---------- Ayarlar ---------- */

  function viewSettings() {
    const s = state.settings;
    const rem = s.reminder;
    return `
      <div class="section-title" style="margin-top:4px"><h2>Sen</h2></div>
      <section class="card form">
        <div class="field">
          <label for="setName">Adın</label>
          <input class="input" id="setName" data-setting="name" value="${esc(s.name)}" placeholder="Seni nasıl selamlayalım?" maxlength="30" autocomplete="given-name">
        </div>
        ${rentField()}
        <div class="field">
          <label for="setBudget">Aylık bütçe</label>
          <input class="input" id="setBudget" data-setting="budget" inputmode="decimal" value="${s.budget ? inputNum(s.budget) : ''}" placeholder="ör. 25.000">
          <small>Günlük ne kadar harcayabileceğini buna göre hesaplarız.</small>
        </div>
        <div class="field">
          <label>Kategori bütçeleri</label>
          <button class="btn ghost" data-action="cat-budgets">${Object.keys(state.catBudgets).length
            ? `${Object.keys(state.catBudgets).length} kategoride sınır var · düzenle`
            : 'Kategorilere aylık sınır koy'}</button>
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

      <div class="section-title"><h2>Hatırlatma</h2></div>
      <section class="card form">
        <div class="field switch-field">
          <label for="setReminder">Akşam hatırlatması<small>Günü kapatmadıysan seçtiğin saatte haber veririz. Kapattıysan rahatsız etmeyiz.</small></label>
          <input type="checkbox" class="switch" id="setReminder" ${rem.on ? 'checked' : ''} ${Notifs ? '' : 'disabled'}>
        </div>
        <div class="field">
          <label for="setReminderTime">Saat</label>
          <input class="input" type="time" id="setReminderTime" value="${esc(rem.time)}" ${Notifs ? '' : 'disabled'}>
          ${Notifs ? '' : '<small>Bildirimler telefon uygulamasında çalışır.</small>'}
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
        Sürüm 0.5 · Paran nereye gidiyor, sakin sakin bak.
      </div>`;
  }

  function rentField() {
    const on = state.settings.rent.on;
    const r = rentRule();
    return `
      <div class="field">
        <label>Kirada mı oturuyorsun?</label>
        <div class="yn" role="radiogroup" aria-label="Kirada mı oturuyorsun?">
          <button class="pill ${on === true ? 'on' : ''}" data-action="rent" data-val="1" role="radio" aria-checked="${on === true}">Evet</button>
          <button class="pill ${on === false ? 'on' : ''}" data-action="rent" data-val="0" role="radio" aria-checked="${on === false}">Hayır</button>
        </div>
        ${on ? `
          <div class="row2 even rent-row">
            <label class="mini"><span>Aylık kira</span><input class="input" id="setRentAmount" inputmode="decimal" placeholder="ör. 17.500" value="${r ? inputNum(r.amount) : ''}"></label>
            <label class="mini"><span>Ödeme günü</span><input class="input" id="setRentDay" type="number" inputmode="numeric" min="1" max="31" value="${r ? r.day : 1}"></label>
          </div>
          <small>${r && r.active
            ? `Her ayın ${dayWithSuffix(r.day)} deftere yazılır ve aylık bütçenden düşülür.`
            : 'Kirayı yaz; her ay ödeme gününde deftere yazılsın ve aylık bütçenden düşülsün.'}</small>` : ''}
      </div>`;
  }

  /* ================= Alt sayfalar ================= */

  function openSheet(html, ctx) {
    const sameType = ui.sheet && ui.sheet.type === ctx.type;
    ui.sheet = ctx;
    const sheet = $('#sheet'), bd = $('#backdrop');
    sheet.innerHTML = `<div class="grip"></div>${html}`;
    if (!sameType) sheet.scrollTop = 0;
    sheet.hidden = false; bd.hidden = false;
    requestAnimationFrame(() => { sheet.classList.add('open'); bd.classList.add('open'); });
  }

  function closeSheet() {
    const ctx = ui.sheet;
    const sheet = $('#sheet'), bd = $('#backdrop');
    sheet.classList.remove('open'); bd.classList.remove('open');
    ui.sheet = null;
    if (ctx && ctx.renderOnClose) render({ animate: false });
    setTimeout(() => { if (!ui.sheet) { sheet.hidden = true; bd.hidden = true; sheet.innerHTML = ''; } }, 320);
  }

  /** Form yeniden çizilirken yazılanlar kaybolmasın. */
  function readDraft() {
    const v = id => { const el = document.getElementById(id); return el ? el.value : undefined; };
    return { amount: v('fAmount'), qty: v('fQty'), price: v('fPrice'), value: v('fValue'), note: v('fNote'), date: v('fDate') };
  }

  const typeSeg = active => `
    <div class="seg sheet-seg" role="tablist" aria-label="Kayıt türü">
      ${[['harcama', 'Harcama'], ['gelir', 'Gelir'], ['birikim', 'Birikim']].map(([t, l]) =>
        `<button class="${t === active ? 'on' : ''}" data-action="add-type" data-type="${t}" role="tab" aria-selected="${t === active}">${l}</button>`).join('')}
    </div>`;

  const pickChips = (field, items, current, colorOf) => items.map(it => `
    <button class="chip ${it.id === current ? 'on' : ''}" data-action="pick" data-field="${field}" data-val="${esc(it.id)}" role="radio" aria-checked="${it.id === current}">
      ${colorOf ? `<i style="background:${colorOf(it.id)}"></i>` : ''}${esc(it.name)}</button>`).join('');

  const amountField = (value, id = 'fAmount') => `
    <div class="amount-field">
      <span>₺</span>
      <input id="${id}" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="Tutar" value="${esc(value ?? '')}">
    </div>`;

  const dateInput = value => `<input class="input" id="fDate" type="date" value="${esc(value)}" max="${todayKey()}" aria-label="Tarih">`;

  const actions = (exists, saveAction, saveLabel) => `
    <div class="sheet-actions ${exists ? '' : 'single'}">
      ${exists ? '<button class="btn danger" data-action="delete">Sil</button>' : ''}
      <button class="btn primary" data-action="${saveAction}">${saveLabel}</button>
    </div>`;

  function openAddSheet(type = 'harcama', presetDate) {
    if (type === 'gelir') return openIncomeSheet(null, presetDate);
    if (type === 'birikim') return openSavingSheet(null, { date: presetDate });
    return openExpenseSheet(null, presetDate);
  }

  function focusAmount() { setTimeout(() => $('#fAmount')?.focus(), 340); }

  /* ---------- Harcama ---------- */

  function openExpenseSheet(id, presetDate) {
    const ex = id ? state.expenses.find(e => e.id === id) : null;
    const cat = ex ? ex.cat : (CAT[state.settings.lastCat] ? state.settings.lastCat : 'yeme');
    const date = ex ? ex.date : (presetDate || todayKey());

    openSheet(`
      ${ex
        ? `<h3>Harcamayı düzenle</h3><p class="sub">${ex.recurringId ? 'Sabit giderden kendiliğinden eklendi. ' : ''}Değiştir ya da sil.</p>`
        : typeSeg('harcama')}
      ${amountField(ex ? inputNum(ex.amount) : '')}
      <div class="cat-grid" role="radiogroup" aria-label="Kategori">${pickChips('cat', CATEGORIES, cat, catColor)}</div>
      <div class="row2">
        <input class="input" id="fNote" placeholder="Not (ör. Öğle yemeği)" maxlength="60" value="${esc(ex ? ex.note : '')}">
        ${dateInput(date)}
      </div>
      ${actions(!!ex, 'save-expense', ex ? 'Güncelle' : 'Deftere yaz')}
    `, { type: 'expense', id: ex ? ex.id : null, cat, presetDate });

    if (!ex) focusAmount();
  }

  function saveExpense() {
    const ctx = ui.sheet;
    const amount = round2(parseAmount($('#fAmount').value));
    const note = $('#fNote').value.trim();
    const date = $('#fDate').value;

    if (!(amount > 0)) { toast('Tutarı yazmayı unutma.'); $('#fAmount').focus(); return; }
    if (amount > 10_000_000) { toast('Bu tutar biraz fazla büyük görünüyor.'); return; }
    if (!isDayKey(date)) { toast('Geçerli bir tarih seç.'); return; }

    if (ctx.id) {
      Object.assign(state.expenses.find(e => e.id === ctx.id), { amount, note, date, cat: ctx.cat });
      toast('Güncellendi.');
    } else {
      state.expenses.push({ id: uid(), amount, note, date, cat: ctx.cat, createdAt: Date.now() });
      toast(`${money(amount)} deftere yazıldı.`);
    }
    state.settings.lastCat = ctx.cat;
    save(); closeSheet(); render();
    budgetNudge(ctx.cat, date);
  }

  /* ---------- Gelir ---------- */

  function openIncomeSheet(id, presetDate) {
    const ex = id ? state.incomes.find(e => e.id === id) : null;
    const kind = ex ? ex.kind : 'maas';
    openSheet(`
      ${ex ? '<h3>Geliri düzenle</h3><p class="sub">Değiştir ya da sil.</p>' : typeSeg('gelir')}
      ${amountField(ex ? inputNum(ex.amount) : '')}
      <div class="cat-grid" role="radiogroup" aria-label="Gelir türü">${pickChips('kind', INCOME_KINDS, kind)}</div>
      <div class="row2">
        <input class="input" id="fNote" placeholder="Not (ör. Aralık maaşı)" maxlength="60" value="${esc(ex ? ex.note : '')}">
        ${dateInput(ex ? ex.date : (presetDate || todayKey()))}
      </div>
      ${actions(!!ex, 'save-income', ex ? 'Güncelle' : 'Geliri yaz')}
    `, { type: 'income', id: ex ? ex.id : null, kind, presetDate });
    if (!ex) focusAmount();
  }

  function saveIncome() {
    const ctx = ui.sheet;
    const amount = round2(parseAmount($('#fAmount').value));
    const note = $('#fNote').value.trim();
    const date = $('#fDate').value;
    if (!(amount > 0)) { toast('Tutarı yazmayı unutma.'); $('#fAmount').focus(); return; }
    if (!isDayKey(date)) { toast('Geçerli bir tarih seç.'); return; }

    if (ctx.id) {
      Object.assign(state.incomes.find(e => e.id === ctx.id), { amount, note, date, kind: ctx.kind });
      toast('Güncellendi.');
    } else {
      state.incomes.push({ id: uid(), amount, note, date, kind: ctx.kind, createdAt: Date.now() });
      toast(`${money(amount)} gelir yazıldı.`);
    }
    save(); closeSheet(); render();
  }

  /* ---------- Birikim ekle / düzenle ---------- */

  function openSavingSheet(id, opts = {}) {
    const ex = id ? state.savings.find(s => s.id === id) : null;
    if (ex && ex.dir === 'out') return openUseSheet(ex.id);

    const kind = opts.kind || (ex ? ex.kind : 'altin');
    const unit = opts.unit && SAV[kind].units.includes(opts.unit) ? opts.unit : (ex && ex.kind === kind ? ex.unit : SAV[kind].units[0]);
    const d = opts.draft || (ex
      ? { amount: inputNum(ex.amount), qty: inputNum(ex.qty), price: inputNum(ex.price), note: ex.note, date: ex.date }
      : { date: opts.date || todayKey() });
    const cash = kind === 'nakit';
    const us = unitShort(unit);

    openSheet(`
      ${ex ? '<h3>Birikimi düzenle</h3><p class="sub">Miktarı, fiyatı ya da tarihi değiştir.</p>' : typeSeg('birikim')}
      ${cash
        ? amountField(d.amount)
        : `<div class="amount-field static"><span>₺</span><output id="fTotal" aria-live="polite">${numFmt.format(Math.round((parseAmount(d.qty) || 0) * (parseAmount(d.price) || 0)))}</output><em>toplam</em></div>`}
      <div class="cat-grid" role="radiogroup" aria-label="Birikim türü">${pickChips('skind', SAVING_KINDS, kind, savColor)}</div>
      ${SAV[kind].units.length > 1 ? `
        <div class="unit-row" role="radiogroup" aria-label="Birim">
          ${SAV[kind].units.map(u => `<button class="pill ${u === unit ? 'on' : ''}" data-action="pick" data-field="sunit" data-val="${esc(u)}" role="radio" aria-checked="${u === unit}">${esc(cap(u))}</button>`).join('')}
        </div>` : ''}
      ${cash ? '' : `
        <div class="row2 even">
          <label class="mini"><span>Miktar (${esc(us)})</span><input class="input" id="fQty" inputmode="decimal" placeholder="ör. 5" value="${esc(d.qty ?? '')}" autocomplete="off"></label>
          <label class="mini"><span>Birim fiyat (₺/${esc(us)})</span><input class="input" id="fPrice" inputmode="decimal" placeholder="ör. 6.150" value="${esc(d.price ?? '')}" autocomplete="off"></label>
        </div>
        ${rateFor(kind, unit) ? `<button class="rate-hint" data-action="use-rate" data-price="${rateFor(kind, unit).satis}">Altınkaynak satış fiyatı: <b>${unitPrice(rateFor(kind, unit).satis)}</b> · kullan</button>` : ''}`}
      <div class="row2">
        <input class="input" id="fNote" placeholder="Not (ör. Kuyumcu, ay başı)" maxlength="60" value="${esc(d.note ?? '')}">
        ${dateInput(d.date || todayKey())}
      </div>
      ${actions(!!ex, 'save-saving', ex ? 'Güncelle' : 'Kumbaraya ekle')}
    `, { type: 'saving', id: ex ? ex.id : null, kind, unit, presetDate: opts.date });

    if (!ex && !opts.draft) setTimeout(() => (cash ? $('#fAmount') : $('#fQty'))?.focus(), 340);
  }

  function updateSavingTotal() {
    const out = $('#fTotal');
    if (!out) return;
    const t = (parseAmount($('#fQty').value) || 0) * (parseAmount($('#fPrice').value) || 0);
    out.textContent = numFmt.format(Math.round(t));
  }

  function saveSaving() {
    const ctx = ui.sheet;
    const note = $('#fNote').value.trim();
    const date = $('#fDate').value;
    let qty, price, amount;

    if (ctx.kind === 'nakit') {
      amount = round2(parseAmount($('#fAmount').value));
      qty = amount; price = 1;
      if (!(amount > 0)) { toast('Tutarı yazmayı unutma.'); $('#fAmount').focus(); return; }
    } else {
      qty = parseAmount($('#fQty').value);
      price = parseAmount($('#fPrice').value);
      if (!(qty > 0)) { toast('Ne kadar aldığını yaz.'); $('#fQty').focus(); return; }
      if (!(price > 0)) { toast('Birim fiyatı yaz.'); $('#fPrice').focus(); return; }
      amount = round2(qty * price);
    }
    if (!isDayKey(date)) { toast('Geçerli bir tarih seç.'); return; }

    const rec = { kind: ctx.kind, unit: ctx.unit, qty, price, amount, note, date, dir: 'in' };
    if (ctx.id) {
      const ex = state.savings.find(s => s.id === ctx.id);
      // Düzenleme sonrası eldeki miktar eksiye düşmesin.
      const prev = { ...ex };
      Object.assign(ex, rec);
      const broken = holdings().some(h => h.qty < -0.0005);
      if (broken) { Object.assign(ex, prev); toast('Bu birikimden kullandığın miktar, yeni miktardan fazla.'); return; }
      toast('Birikim güncellendi.');
    } else {
      state.savings.push({ id: uid(), ...rec, createdAt: Date.now() });
      const what = ctx.kind === 'nakit' ? money(amount) : holdingShort({ kind: ctx.kind, unit: ctx.unit, qty });
      toast(`${what} kumbaraya eklendi.`);
    }
    save(); closeSheet(); render();
  }

  /* ---------- Birikimden kullan ---------- */

  function openUseSheet(id, presetKey, draft) {
    const ex = id ? state.savings.find(s => s.id === id) : null;
    const hs = holdings(ex ? ex.id : undefined).filter(h => h.qty > 0.0005);
    if (!hs.length) { toast('Kullanılacak birikim yok.'); return; }
    const exKey = ex ? `${ex.kind}|${ex.unit}` : null;
    const key = [presetKey, exKey, hs[0].key].find(k => k && hs.some(h => h.key === k)) || hs[0].key;
    const h = hs.find(x => x.key === key);
    const cash = h.kind === 'nakit';
    const d = draft || (ex
      ? { qty: inputNum(ex.qty), amount: inputNum(ex.qty), value: ex.value ? inputNum(ex.value) : '', note: ex.note, date: ex.date }
      : { date: todayKey() });

    openSheet(`
      <h3>${ex ? 'Kullanımı düzenle' : 'Birikimden kullan'}</h3>
      <p class="sub">Bozdurduğun ya da harcadığın birikimi düş.</p>
      <div class="cat-grid" role="radiogroup" aria-label="Hangi birikim?">
        ${hs.map(x => `<button class="chip ${x.key === key ? 'on' : ''}" data-action="pick" data-field="hkey" data-val="${esc(x.key)}" role="radio" aria-checked="${x.key === key}">
          <i style="background:${savColor(x.kind)}"></i>${esc(holdingName(x.kind, x.unit))}</button>`).join('')}
      </div>
      <p class="have">Elinde <b>${esc(qtyText(h.qty, h.unit))}</b>${cash ? '' : ` · ortalama alış ${unitPrice(h.avg)}/${esc(unitShort(h.unit))}`}</p>
      ${cash
        ? amountField(d.amount)
        : `<div class="row2 even">
            <label class="mini"><span>Ne kadar? (${esc(unitShort(h.unit))})</span><input class="input" id="fQty" inputmode="decimal" placeholder="ör. 2" value="${esc(d.qty ?? '')}" autocomplete="off"></label>
            <label class="mini"><span>Kaça bozdurdun? (₺)</span><input class="input" id="fValue" inputmode="decimal" placeholder="İsteğe bağlı" value="${esc(d.value ?? '')}" autocomplete="off"></label>
          </div>`}
      <div class="row2">
        <input class="input" id="fNote" placeholder="Not (ör. Araba bakımı)" maxlength="60" value="${esc(d.note ?? '')}">
        ${dateInput(d.date || todayKey())}
      </div>
      ${actions(!!ex, 'save-use', ex ? 'Güncelle' : 'Birikimden düş')}
    `, { type: 'use', id: ex ? ex.id : null, key });
  }

  function saveUse() {
    const ctx = ui.sheet;
    const h = holdings(ctx.id || undefined).find(x => x.key === ctx.key);
    if (!h) return;
    const cash = h.kind === 'nakit';
    const qty = cash ? round2(parseAmount($('#fAmount').value)) : parseAmount($('#fQty').value);
    const valueRaw = cash ? '' : $('#fValue').value.trim();
    const value = valueRaw ? round2(parseAmount(valueRaw)) : 0;
    const note = $('#fNote').value.trim();
    const date = $('#fDate').value;

    if (!(qty > 0)) { toast(cash ? 'Tutarı yaz.' : 'Ne kadar kullandığını yaz.'); return; }
    if (qty > h.qty + 0.0005) { toast(`Elinde ${qtyText(h.qty, h.unit)} var, daha fazlasını düşemezsin.`); return; }
    if (!isDayKey(date)) { toast('Geçerli bir tarih seç.'); return; }

    const amount = round2(cash ? qty : h.avg * qty); // maliyet üzerinden düşülür
    const rec = { kind: h.kind, unit: h.unit, qty, price: cash ? 1 : round2(h.avg), amount, value: value > 0 ? value : 0, note, date, dir: 'out' };
    if (ctx.id) Object.assign(state.savings.find(s => s.id === ctx.id), rec);
    else state.savings.push({ id: uid(), ...rec, createdAt: Date.now() });
    save(); closeSheet(); render();
    toast(`${qtyText(qty, h.unit)} birikimden düşüldü.`);
  }

  function openHoldingSheet(key) {
    const h = holdings().find(x => x.key === key);
    if (!h) return;
    const items = h.items.slice().sort(byNewest);
    openSheet(`
      <h3>${esc(holdingName(h.kind, h.unit))}</h3>
      <p class="sub">Elinde ${esc(qtyText(h.qty, h.unit))} · maliyeti ${money(Math.round(h.cost))}${h.kind === 'nakit' ? '' : ` · ortalama ${unitPrice(h.avg)}/${esc(unitShort(h.unit))}`}</p>
      <div class="list card flat">${items.map(savingRow).join('')}</div>
      <p class="fine-line">Bir kayda dokunup düzenleyebilir ya da silebilirsin.</p>
      <div class="sheet-actions">
        <button class="btn ghost" data-action="use-saving" data-key="${esc(h.key)}" ${h.qty > 0.0005 ? '' : 'disabled'}>Kullan</button>
        <button class="btn primary" data-action="add-saving" data-kind="${esc(h.kind)}" data-unit="${esc(h.unit)}">Üstüne ekle</button>
      </div>
    `, { type: 'holding', key });
  }

  /* ---------- Sabit gider ---------- */

  function openRuleSheet(id) {
    const r = id ? state.recurring.find(x => x.id === id) : null;
    const cat = r ? r.cat : 'ev';
    openSheet(`
      <h3>${r ? 'Sabit gideri düzenle' : 'Yeni sabit gider'}</h3>
      <p class="sub">Her ay ödeme gününde deftere kendiliğinden yazılır.</p>
      ${amountField(r ? inputNum(r.amount) : '')}
      <input class="input" id="fName" placeholder="Ad (ör. Kira, İnternet, Spor salonu)" maxlength="40" value="${esc(r ? r.name : '')}" style="margin-bottom:14px">
      <div class="cat-grid" role="radiogroup" aria-label="Kategori">${pickChips('cat', CATEGORIES, cat, catColor)}</div>
      <div class="row2 even">
        <label class="mini"><span>Ayın kaçında?</span><input class="input" id="fDay" type="number" inputmode="numeric" min="1" max="31" value="${r ? r.day : new Date().getDate()}"></label>
        ${r ? `<label class="mini"><span>Durum</span><button class="btn ghost" data-action="toggle-rule">${r.active ? 'Duraklat' : 'Devam ettir'}</button></label>` : '<span></span>'}
      </div>
      ${r ? '' : `
        <label class="check"><input type="checkbox" id="fNow" checked>
          <span>Ödeme günü bu ay geçtiyse, bu ayınkini de şimdi deftere yaz</span></label>`}
      <p class="fine-line">31 seçersen kısa aylarda ayın son günü yazılır. Silsen de geçmiş kayıtlar defterde kalır.</p>
      ${actions(!!r, 'save-rule', r ? 'Güncelle' : 'Sabit gideri kaydet')}
    `, { type: 'rule', id: r ? r.id : null, cat });
    if (!r) focusAmount();
  }

  function saveRule() {
    const ctx = ui.sheet;
    const amount = round2(parseAmount($('#fAmount').value));
    const name = $('#fName').value.trim() || catName(ctx.cat);
    const day = Number($('#fDay').value);
    if (!(amount > 0)) { toast('Tutarı yazmayı unutma.'); $('#fAmount').focus(); return; }
    if (!(day >= 1 && day <= 31 && Number.isInteger(day))) { toast('Ödeme günü 1 ile 31 arasında olmalı.'); return; }

    const today = dayOnly(new Date());
    if (ctx.id) {
      Object.assign(state.recurring.find(r => r.id === ctx.id), { amount, name, day, cat: ctx.cat });
      toast('Sabit gider güncellendi.');
    } else {
      const r = {
        id: uid(), name, amount, cat: ctx.cat, day, active: true,
        from: keyOf(new Date(today.getFullYear(), today.getMonth(), 1)), last: null, createdAt: Date.now(),
      };
      if (!$('#fNow').checked && dueDate(r, ymOf(today)) <= today) r.last = ymOf(today);
      state.recurring.push(r);
      toast(`${name} her ayın ${dayWithSuffix(day)} deftere yazılacak.`);
    }
    applyRecurring({ silent: true });
    save(); closeSheet(); render();
  }

  function toggleRule(el) {
    const r = state.recurring.find(x => x.id === ui.sheet.id);
    if (!r) return;
    if (r.active) r.active = false;
    else resumeRule(r);
    if (r.isRent) state.settings.rent.on = r.active;
    save();
    el.textContent = r.active ? 'Duraklat' : 'Devam ettir';
    toast(r.active ? 'Sabit gider yeniden açıldı.' : 'Duraklatıldı. Devam ettirene kadar eklenmeyecek.');
    render();
  }

  /* ---------- Silme ---------- */

  function deleteCurrent() {
    const ctx = ui.sheet;
    if (!ctx || !ctx.id) return;
    if (ctx.type === 'expense') state.expenses = state.expenses.filter(x => x.id !== ctx.id);
    if (ctx.type === 'income') state.incomes = state.incomes.filter(x => x.id !== ctx.id);
    if (ctx.type === 'rule') {
      state.recurring = state.recurring.filter(x => x.id !== ctx.id);
      if (state.settings.rent.ruleId === ctx.id) state.settings.rent = { on: false, ruleId: null };
    }
    if (ctx.type === 'saving' || ctx.type === 'use') {
      const keep = state.savings.filter(x => x.id !== ctx.id);
      const before = state.savings;
      state.savings = keep;
      if (holdings().some(h => h.qty < -0.0005)) {
        state.savings = before;
        toast('Önce bu birikimden yapılan kullanımları sil.');
        return;
      }
    }
    save(); closeSheet(); render();
    toast(ctx.type === 'rule' ? 'Sabit gider silindi. Geçmiş kayıtlar defterde kalır.' : 'Silindi.');
  }

  /* ---------- Günü kapat ---------- */

  function openCloseDaySheet(day = todayKey()) {
    const isToday = day === todayKey();
    const items = state.expenses.filter(e => e.date === day);
    const total = sum(items);
    const top = Object.entries(items.reduce((m, e) => (m[e.cat] = (m[e.cat] || 0) + e.amount, m), {}))
      .sort((a, b) => b[1] - a[1])[0];
    const word = isToday ? 'Bugün' : 'Dün';

    openSheet(`
      <h3>${isToday ? 'Bugünü kapat' : 'Dünü kapat'}</h3>
      <p class="sub">${items.length
        ? 'Unuttuğun bir harcama kalmadıysa, defteri kapatalım.'
        : `${word} hiç harcama yazmadın. Gerçekten harcamasız bir gün müydü?`}</p>
      <div class="recap">
        <div><small>Toplam</small><b>${money(total)}</b></div>
        <div><small>${top ? 'En çok' : 'Kayıt'}</small><b>${top ? esc(catName(top[0])) : '0'}</b></div>
      </div>
      <p class="eyebrow">${word} nasıl geçti?</p>
      <div class="moods" role="radiogroup">
        ${MOODS.map(m => `<button class="mood" data-action="pick-mood" data-mood="${m.id}" role="radio" aria-checked="false">${coinStack(m.coins)}${m.label}</button>`).join('')}
      </div>
      <textarea class="input" id="fDayNote" placeholder="Kendine kısa bir not (isteğe bağlı)" maxlength="200" style="margin-bottom:16px"></textarea>
      <div class="sheet-actions">
        <button class="btn ghost" data-action="add-from-close">Bir şey ekle</button>
        <button class="btn primary" data-action="confirm-close">Defteri kapat</button>
      </div>
    `, { type: 'close', mood: null, day });
  }

  function confirmClose() {
    const day = ui.sheet.day;
    const before = coinInfo();
    state.closed[day] = { mood: ui.sheet.mood, note: ($('#fDayNote').value || '').trim(), at: Date.now() };
    save();
    const after = coinInfo();
    const { n } = streakInfo();
    render();
    syncReminders();
    openRewardSheet(day, after.ledger.filter(e => e.date === day), n, after.level !== before.level ? after.level : null);
  }

  function openRewardSheet(day, events, n, newLevel) {
    const total = events.reduce((t, e) => t + e.amount, 0);
    const isToday = day === todayKey();
    openSheet(`
      <div class="reward">
        ${coinStack(Math.min(3, Math.max(1, events.length)))}
        <h3>+${total} coin</h3>
        <p class="sub">${isToday ? 'Defter kapandı.' : 'Dün kapandı, serin kurtuldu.'} ${n > 1 ? `${n} gündür buradasın.` : 'Yarın akşam görüşürüz.'}</p>
        <div class="earn">${events.map(e => `<div><span>${esc(e.reason)}</span><b>+${e.amount}</b></div>`).join('')}</div>
        ${newLevel ? `<p class="level-up">Yeni seviye: <b>${newLevel.name}</b></p>` : ''}
        <button class="btn primary block" data-action="close-sheet">Harika</button>
      </div>`, { type: 'reward' });
  }

  function openKasaSheet() {
    const c = coinInfo();
    const recent = c.ledger.slice(-8).reverse();
    openSheet(`
      <div class="kasa-head">
        ${coinStack(3)}
        <div><p class="eyebrow">Kasan</p><h3>${c.total} coin</h3>
          <p class="sub">${c.level.name}${c.next ? ` · ${c.next.name} olmana ${c.next.min - c.total} coin kaldı` : ' · en üst seviye'}</p></div>
      </div>
      <div class="ladder">${LEVELS.map(l => `
        <div class="rung ${c.total >= l.min ? 'on' : ''} ${l === c.level ? 'now' : ''}"><span class="pin"></span><b>${l.name}</b><small>${l.min} coin</small></div>`).join('')}
      </div>
      <p class="eyebrow">Nasıl kazanılır?</p>
      <div class="earn">
        <div><span>Günü kapat</span><b>+1</b></div>
        <div><span>Harcamasız gün (sabit giderler sayılmaz)</span><b>+2</b></div>
        <div><span>Her 7 günlük seri</span><b>+5</b></div>
        <div><span>Her 30 günlük seri</span><b>+15</b></div>
      </div>
      ${recent.length ? `
        <p class="eyebrow">Son kazandıkların</p>
        <div class="earn">${recent.map(e => `<div><span>${esc(e.reason)} · ${fDayMonth.format(fromKey(e.date))}</span><b>+${e.amount}</b></div>`).join('')}</div>` : ''}
      <div class="sheet-actions single"><button class="btn primary" data-action="close-sheet">Tamam</button></div>
    `, { type: 'kasa' });
  }

  function openCatBudgetSheet() {
    const spent = {};
    expensesIn(periodRange('ay', new Date())).forEach(e => { spent[e.cat] = (spent[e.cat] || 0) + e.amount; });
    openSheet(`
      <h3>Kategori bütçeleri</h3>
      <p class="sub">Her kategori için aylık sınır koy. Boş bıraktığın kategoride sınır olmaz.</p>
      <div class="cb-list">${CATEGORIES.map(c => `
        <label class="cb-row">
          <i style="background:${catColor(c.id)}"></i>
          <span><b>${esc(c.name)}</b><small>Bu ay ${money(Math.round(spent[c.id] || 0))}</small></span>
          <input class="input" data-cb="${c.id}" inputmode="decimal" placeholder="Sınır yok" aria-label="${esc(c.name)} aylık sınırı"
            value="${catBudget(c.id) ? inputNum(catBudget(c.id)) : ''}">
        </label>`).join('')}
      </div>
      <p class="fine-line" id="cbTotal">${cbTotalText()}</p>
      <div class="sheet-actions single"><button class="btn primary" data-action="close-sheet">Tamam</button></div>
    `, { type: 'catbudget', renderOnClose: true });
  }

  function openSummarySheet(ym) {
    const rep = monthReport(ym);
    if (ym === shiftYm(ymOf(new Date()), -1) && state.seenSummary !== ym) { state.seenSummary = ym; save(); }
    const nextYm = shiftYm(ym, 1);
    const canNext = nextYm <= ymOf(new Date());
    const moodsTotal = Object.values(rep.moods).reduce((a, b) => a + b, 0);
    const cmp = rep.delta === null ? '' :
      ` · ${lower(rep.cmpLabel)} <b class="${rep.delta > 0 ? 'loss' : 'gain'}">%${Math.round(Math.abs(rep.delta))} ${rep.delta > 0 ? 'daha fazla' : 'daha az'}</b>`;
    const chevL = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
    const chevR = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';

    openSheet(`
      <div class="period sum-nav">
        <button data-action="summary" data-ym="${shiftYm(ym, -1)}" aria-label="Önceki ay">${chevL}</button>
        <div><p class="eyebrow">Ayın özeti${rep.isCurrent ? ' · sürüyor' : ''}</p><h2>${rep.title}</h2></div>
        <button data-action="summary" data-ym="${nextYm}" aria-label="Sonraki ay" ${canNext ? '' : 'disabled'}>${chevR}</button>
      </div>
      <div class="sum-total">
        <div class="big">${bigMoney(Math.round(rep.total))}</div>
        <p>harcadın${cmp}</p>
      </div>
      ${rep.m.income ? `
        <div class="flow">
          <span><small>Gelir</small><b class="plus">+${money(Math.round(rep.m.income))}</b></span>
          <span><small>Birikim</small><b>${money(Math.round(rep.m.saved))}</b></span>
          <span><small>Elde kalan</small><b class="${rep.m.left < 0 ? 'loss' : ''}">${money(Math.round(rep.m.left))}</b></span>
        </div>` : ''}
      ${rep.cats.length ? `
        <p class="eyebrow">Paran en çok buraya gitti</p>
        <div class="cats sum-cats">${rep.cats.slice(0, 3).map(x => `
          <div class="cat-row">
            <div class="head"><span><b>${esc(catName(x.cat))}</b></span><span class="num">${money(Math.round(x.total))} · %${Math.round(x.pct)}</span></div>
            <div class="bar"><span style="width:${Math.max(2, x.pct).toFixed(1)}%;background:${catColor(x.cat)}"></span></div>
          </div>`).join('')}
        </div>` : ''}
      <div class="sum-stats">
        <div><b>${rep.closedDays}/${rep.elapsed}</b><small>gün defter kapandı</small></div>
        <div><b>${rep.quiet}</b><small>harcamasız gün</small></div>
        <div><b>+${rep.coins}</b><small>coin</small></div>
      </div>
      ${moodsTotal ? `<div class="sum-moods">${MOODS.map(m => `<span>${coinStack(m.coins)}<b>${rep.moods[m.id]}</b>${m.label}</span>`).join('')}</div>` : ''}
      <p class="verdict">${verdict(rep)}</p>
      <label class="check"><input type="checkbox" id="fShowAmounts"><span>Paylaşırken tutarları da göster</span></label>
      <div class="sheet-actions">
        <button class="btn ghost" data-action="close-sheet">Kapat</button>
        <button class="btn primary" data-action="share-summary" data-ym="${ym}" ${rep.total ? '' : 'disabled'}>Paylaş</button>
      </div>
    `, { type: 'summary', ym, renderOnClose: true });
  }

  function openImageSheet(dataUrl, name) {
    openSheet(`
      <h3>Özet görseli</h3>
      <p class="sub">Görsele basılı tutup kaydedebilir ya da paylaşabilirsin.</p>
      <img class="share-img" src="${dataUrl}" alt="Ayın özeti görseli">
      <div class="sheet-actions">
        <a class="btn ghost" href="${dataUrl}" download="${esc(name)}">İndir</a>
        <button class="btn primary" data-action="close-sheet">Tamam</button>
      </div>
    `, { type: 'image', renderOnClose: true });
  }

  /* ================= Akşam hatırlatması ================= */

  /** Önümüzdeki 7 akşam için bildirim kurar; kapatılmış günleri atlar. */
  async function syncReminders() {
    if (!Notifs) return;
    try {
      const pending = await Notifs.getPending();
      const ours = (pending.notifications || []).filter(n => (n.id >= 100 && n.id < 120) || n.id === 200);
      if (ours.length) await Notifs.cancel({ notifications: ours.map(n => ({ id: n.id })) });

      const rem = state.settings.reminder;
      if (!rem.on) return;
      const [hh, mm] = String(rem.time || '21:00').split(':').map(Number);
      const now = new Date();
      const { n } = streakInfo(now);
      const list = [];
      for (let i = 0; i < 7; i++) {
        const at = addDays(now, i);
        at.setHours(hh, mm, 0, 0);
        if (at <= now || state.closed[keyOf(at)]) continue;
        const body = i === 0 && n > 1
          ? `${n} günlük serin seni bekliyor. Bugünü kapatmayı unutma.`
          : REMINDER_LINES[at.getDate() % REMINDER_LINES.length];
        list.push({ id: 100 + i, title: 'paraNerde', body, schedule: { at, allowWhileIdle: true } });
      }
      const firstOfNext = new Date(now.getFullYear(), now.getMonth() + 1, 1, 10, 0, 0);
      list.push({ id: 200, title: 'paraNerde', body: 'Ay bitti, özetin hazır. Paranın nereye gittiğine bir bak.', schedule: { at: firstOfNext, allowWhileIdle: true } });
      await Notifs.schedule({ notifications: list });
    } catch (err) {
      console.warn('Hatırlatma kurulamadı', err);
    }
  }

  async function setReminder(on) {
    if (on && Notifs) {
      try {
        let p = await Notifs.checkPermissions();
        if (p.display !== 'granted') p = await Notifs.requestPermissions();
        if (p.display !== 'granted') {
          toast('Bildirim izni verilmedi. Telefon ayarlarından açabilirsin.');
          const box = $('#setReminder'); if (box) box.checked = false;
          return;
        }
      } catch {
        toast('Bildirim izni alınamadı.');
        return;
      }
    }
    state.settings.reminder.on = on;
    save();
    await syncReminders();
    toast(on ? `Hatırlatma açık · her akşam saat ${state.settings.reminder.time}` : 'Hatırlatma kapatıldı.');
  }

  /* ================= Veri işlemleri ================= */

  function exportData() {
    const blob = new Blob([JSON.stringify({ app: 'paraNerde', version: 2, exportedAt: new Date().toISOString(), ...state }, null, 2)], { type: 'application/json' });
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
        state = normalize(JSON.parse(reader.result));
        applyRecurring({ silent: true });
        save();
        toast(`Yedek geri yüklendi: ${state.expenses.length} harcama.`);
        render();
        syncReminders();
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
    const start = addDays(today, -75);
    const at = (i, h = 10) => { const d = addDays(today, -i); d.setHours(h); return d.getTime(); };
    const expenses = [], incomes = [], savings = [], closed = {};

    for (let i = 75; i >= 0; i--) {
      const d = addDays(today, -i), k = keyOf(d);
      const weekend = d.getDay() === 0 || d.getDay() === 6;
      plan.forEach(([cat, p, lo, hi, notes]) => {
        if (rnd() < p * (weekend && cat === 'eglence' ? 2.5 : 1)) {
          const t = new Date(d); t.setHours(8 + Math.floor(rnd() * 13), Math.floor(rnd() * 60));
          expenses.push({ id: uid() + i + cat, cat, amount: between(lo, hi), note: pick(notes), date: k, createdAt: t.getTime() });
        }
      });
      if (d.getDate() === 3) expenses.push({ id: uid() + 'el' + i, cat: 'ev', amount: between(700, 1100), note: 'Elektrik faturası', date: k, createdAt: at(i, 11) });
      if (d.getDate() === 1) incomes.push({ id: uid() + 'ms' + i, kind: 'maas', amount: 75000, note: `${cap(new Intl.DateTimeFormat('tr-TR', { month: 'long' }).format(d))} maaşı`, date: k, createdAt: at(i, 9) });
      if (i > 0 && (i < 12 || rnd() < 0.8)) closed[k] = { mood: pick(MOODS).id, note: '', at: d.getTime() };
    }

    incomes.push({ id: uid() + 'fr', kind: 'ek', amount: 7500, note: 'Serbest iş', date: keyOf(addDays(today, -40)), createdAt: at(40, 18) });
    incomes.push({ id: uid() + 'sl', kind: 'ek', amount: 2400, note: 'İkinci el satış', date: keyOf(addDays(today, -10)), createdAt: at(10, 18) });

    const sv = (i, kind, unit, qty, price, note, dir = 'in', value = 0) => savings.push({
      id: uid() + 's' + i + kind, kind, unit, qty, price, amount: round2(qty * price), note, date: keyOf(addDays(today, -i)), dir, value, createdAt: at(i, 13),
    });
    sv(70, 'altin', 'gram', 5, 5950, 'Ay başı altını');
    sv(55, 'doviz', 'dolar', 300, 46.2, 'Kenara dolar');
    sv(40, 'altin', 'gram', 3, 6080, 'Serbest işten');
    sv(25, 'nakit', '₺', 10000, 1, 'Acil durum fonu');
    sv(12, 'nakit', '₺', 2000, 1, 'Araba bakımı', 'out');
    sv(6, 'altin', 'çeyrek', 1, 10150, '');
    sv(0, 'altin', 'gram', 2, 6240, 'Maaştan altın');

    const from = keyOf(new Date(start.getFullYear(), start.getMonth(), 1));
    const rule = (name, amount, cat, day) => ({ id: uid() + name, name, amount, cat, day, active: true, from, last: null, createdAt: Date.now() });

    state.expenses = expenses;
    state.incomes = incomes;
    state.savings = savings;
    state.recurring = [
      rule('Kira', 17500, 'ev', 5),
      rule('İnternet', 549, 'ev', 8),
      rule('Müzik aboneliği', 99, 'abonelik', 12),
      rule('Spor salonu', 1400, 'saglik', 15),
      rule('Dizi platformu', 229, 'abonelik', 20),
    ];
    state.catBudgets = { yeme: 9000, kahve: 2500, market: 9000, eglence: 3000 };
    state.seenSummary = '';
    state.recurring[0].isRent = true;
    state.settings.rent = { on: true, ruleId: state.recurring[0].id };
    state.closed = closed;
    if (!state.settings.budget) state.settings.budget = 55000;
    applyRecurring({ silent: true });
    save();
  }

  /* ================= Olaylar ================= */

  const SAVE_BY_TYPE = { expense: saveExpense, income: saveIncome, saving: saveSaving, use: saveUse, rule: saveRule };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-tab], [data-action]');
    if (!el || el.disabled) return;

    if (el.dataset.tab) {
      ui.tab = el.dataset.tab;
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    const d = el.dataset;
    switch (d.action) {
      case 'add': openAddSheet(d.type); break;
      case 'add-type': openAddSheet(d.type, ui.sheet && ui.sheet.presetDate); break;
      case 'edit': openExpenseSheet(d.id); break;
      case 'edit-income': openIncomeSheet(d.id); break;
      case 'edit-saving': openSavingSheet(d.id); break;
      case 'edit-rule': openRuleSheet(d.id); break;
      case 'add-rule': openRuleSheet(); break;
      case 'add-saving': openSavingSheet(null, { kind: d.kind, unit: d.unit }); break;
      case 'use-saving': openUseSheet(null, d.key); break;
      case 'holding': openHoldingSheet(d.key); break;
      case 'toggle-rule': toggleRule(el); break;
      case 'kasa': openKasaSheet(); break;
      case 'close-sheet': closeSheet(); break;
      case 'summary': openSummarySheet(d.ym); break;
      case 'share-summary': shareSummary(d.ym); break;
      case 'cat-budgets': openCatBudgetSheet(); break;
      case 'refresh-rates': refreshRates({ force: true }); break;
      case 'use-rate': {
        const price = Number(d.price);
        $('#fPrice').value = inputNum(price < 1000 ? round2(price) : Math.round(price));
        updateSavingTotal();
        break;
      }
      case 'rent': setRenting(d.val === '1'); break;
      case 'go': ui.tab = d.to; render(); break;
      case 'open-defter':
        ui.tab = 'defter'; ui.history.view = d.view; render();
        window.scrollTo({ top: 0, behavior: 'instant' });
        break;
      case 'hist-view': ui.history.view = d.view; render(); break;
      case 'close-day': openCloseDaySheet(d.day); break;

      case 'pick': {
        const f = d.field, v = d.val;
        if (f === 'skind') { openSavingSheet(ui.sheet.id, { kind: v, draft: readDraft() }); break; }
        if (f === 'sunit') { openSavingSheet(ui.sheet.id, { kind: ui.sheet.kind, unit: v, draft: readDraft() }); break; }
        if (f === 'hkey') { openUseSheet(ui.sheet.id, v, readDraft()); break; }
        ui.sheet[f] = v;
        el.parentElement.querySelectorAll('[data-action="pick"]').forEach(c => {
          const on = c === el; c.classList.toggle('on', on); c.setAttribute('aria-checked', on);
        });
        break;
      }
      case 'save-expense': saveExpense(); break;
      case 'save-income': saveIncome(); break;
      case 'save-saving': saveSaving(); break;
      case 'save-use': saveUse(); break;
      case 'save-rule': saveRule(); break;
      case 'delete': if (armed(el, 'Emin misin?')) deleteCurrent(); break;

      case 'pick-mood':
        ui.sheet.mood = d.mood;
        el.parentElement.querySelectorAll('.mood').forEach(m => {
          const on = m === el; m.classList.toggle('on', on); m.setAttribute('aria-checked', on);
        });
        break;
      case 'confirm-close': confirmClose(); break;
      case 'add-from-close': {
        const day = ui.sheet.day;
        closeSheet(); setTimeout(() => openExpenseSheet(null, day), 330);
        break;
      }

      case 'mode': ui.report.mode = d.mode; ui.report.anchor = new Date(); render(); break;
      case 'shift': ui.report.anchor = shiftAnchor(ui.report.mode, ui.report.anchor, Number(d.n)); render(); break;
      case 'open-day': ui.report.mode = 'gun'; ui.report.anchor = fromKey(d.key); render(); break;

      case 'filter': ui.history.cat = d.cat || null; render(); break;

      case 'export': exportData(); break;
      case 'import':
        if (!state.expenses.length || armed(el, 'Mevcut kayıtların değişecek. Dosya seçmek için tekrar dokun')) $('#importFile').click();
        break;
      case 'demo':
        if (state.expenses.length && !armed(el, 'Kayıtların örneklerle değişecek. Tekrar dokun')) break;
        seedDemo(); ui.tab = 'bugun'; render(); toast('Örnek veriler yüklendi.'); syncReminders();
        break;
      case 'wipe':
        if (armed(el, 'Her şey kalıcı olarak silinecek. Emin misin? Tekrar dokun')) {
          state = defaultState(); save(); render(); syncReminders(); toast('Her şey silindi. Temiz bir sayfa.');
        }
        break;
    }
  });

  document.addEventListener('input', e => {
    const id = e.target.id;
    if (id === 'histSearch') { ui.history.q = e.target.value; renderHistoryList(); }
    if (id === 'fQty' || id === 'fPrice') updateSavingTotal();
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'importFile' && t.files[0]) { importData(t.files[0]); t.value = ''; return; }
    if (t.id === 'setReminder') { setReminder(t.checked); return; }
    if (t.id === 'setRentAmount' || t.id === 'setRentDay') {
      if ($('#setRentAmount').value.trim()) { saveRent(); render({ animate: false }); }
      return;
    }
    if (t.id === 'setReminderTime') {
      if (!/^\d{2}:\d{2}$/.test(t.value)) return;
      state.settings.reminder.time = t.value; save(); syncReminders();
      toast(state.settings.reminder.on ? `Hatırlatma saati ${t.value} oldu.` : 'Saat kaydedildi.');
      return;
    }
    if (t.dataset.cb) {
      const v = t.value.trim() ? round2(parseAmount(t.value)) : 0;
      if (Number.isNaN(v) || v < 0) { toast('Geçerli bir tutar yaz.'); return; }
      if (v > 0) state.catBudgets[t.dataset.cb] = v; else delete state.catBudgets[t.dataset.cb];
      save();
      const totalEl = $('#cbTotal');
      if (totalEl) totalEl.textContent = cbTotalText();
      return;
    }
    const key = t.dataset.setting;
    if (!key) return;
    if (key === 'budget') {
      const v = t.value.trim() ? round2(parseAmount(t.value)) : 0;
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
    if (e.key === 'Enter' && ui.sheet && SAVE_BY_TYPE[ui.sheet.type] && e.target.tagName === 'INPUT') {
      e.preventDefault();
      SAVE_BY_TYPE[ui.sheet.type]();
    }
  });

  $('#backdrop').addEventListener('click', closeSheet);

  // Uygulamaya geri dönüldüğünde (ör. ertesi gün) sabit giderleri işle ve ekranı tazele.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    applyRecurring();
    if (!ui.sheet) render();
    syncReminders();
    refreshRates();
  });
  window.addEventListener('online', () => refreshRates({ force: true }));
  window.addEventListener('offline', () => { if (NativeHttp) { rateStatus = 'offline'; softRender(); } });
  darkMQ.addEventListener?.('change', render);

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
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
  applyRecurring();
  render();
  syncReminders();
  refreshRates();

  if (!isNative && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
