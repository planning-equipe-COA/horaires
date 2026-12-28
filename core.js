// Mes Horaires — logique pure (lecture de la grille, génération .ics)
// Module UMD : utilisé par le navigateur (window.PlanningCore) et par les tests node.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PlanningCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_CODES = [
    { code: 'M', label: 'Matin', allDay: false, start: '06:00', end: '14:00', include: true, color: 'marron' },
    { code: 'S', label: 'Soir', allDay: false, start: '14:00', end: '22:00', include: true, color: 'jaune' },
    { code: 'N', label: 'Nuit', allDay: false, start: '22:00', end: '06:00', include: true, color: 'bleu' },
    { code: 'J', label: 'Journée', allDay: false, start: '07:30', end: '16:30', include: true, color: '' },
    { code: 'JS', label: 'JS', allDay: true, start: '', end: '', include: true, color: '', hours: 7 },
    { code: 'FORM', label: 'Formation', abbr: 'Form', allDay: true, start: '', end: '', include: true, color: 'violet', hours: 7 },
    { code: 'R', label: 'Repos', allDay: true, start: '', end: '', include: true, color: 'blanc' },
    { code: 'Tn', label: 'Tombée de nuit', allDay: true, start: '', end: '', include: true, color: 'blanc' },
    { code: 'RF', label: 'RF', allDay: true, start: '', end: '', include: true, color: 'blanc' },
    { code: 'RC', label: 'RC', allDay: true, start: '', end: '', include: true, color: 'blanc' },
    { code: 'RCN', label: 'Repos', allDay: true, start: '', end: '', include: true, color: 'blanc' },
    { code: 'RECUP', label: 'Récupération', allDay: true, start: '', end: '', include: true, color: 'blanc' },
    // « RECU » se lisait « reçu » : affiché « Recup » (abbr = texte de la pastille du calendrier)
    { code: 'RECU', label: 'Recup', abbr: 'Recup', allDay: true, start: '', end: '', include: true, color: 'blanc' },
    { code: 'CA', label: 'Congé', allDay: true, start: '', end: '', include: true, color: 'vert' },
    { code: 'C', label: 'Congé', allDay: true, start: '', end: '', include: true, color: 'vert' },
    { code: 'ABJ', label: 'Absence justifiée', abbr: 'ABJ', allDay: true, start: '', end: '', include: true, color: '' },
    { code: 'TTV', label: 'Télétravail', abbr: 'TTV', allDay: true, start: '', end: '', include: true, color: '', hours: 7 },
    { code: 'DEL', label: 'Délégation', abbr: 'DEL', allDay: true, start: '', end: '', include: true, color: '' },
    { code: 'F', label: 'Férié', allDay: true, start: '', end: '', include: true, color: 'blanc' },
    { code: 'EM', label: 'Enfant malade', allDay: true, start: '', end: '', include: true, color: '' },
    { code: 'X', label: 'X', allDay: true, start: '', end: '', include: true, color: '' },
    { code: 'ATT', label: 'Repos', allDay: true, start: '', end: '', include: true, color: 'blanc' },
  ];

  // Les agendas Apple et Google ignorent la couleur d'un événement importé : la couleur est
  // donc portée par une pastille emoji en tête du titre (+ COLOR pour les agendas qui la lisent).
  const COLORS = {
    marron: { emoji: '🟤', css: 'saddlebrown' },
    jaune: { emoji: '🟡', css: 'gold' },
    bleu: { emoji: '🔵', css: 'royalblue' },
    blanc: { emoji: '⚪', css: 'white' },
    vert: { emoji: '🟢', css: 'green' },
    orange: { emoji: '🟠', css: 'orange' },
    rouge: { emoji: '🔴', css: 'red' },
    violet: { emoji: '🟣', css: 'purple' },
    rose: { emoji: '🩷', css: 'hotpink' }, // pas de rond rose dans les emoji : cœur rose (agenda du téléphone)
    turquoise: { emoji: '🩵', css: 'darkturquoise' }, // pas de rond turquoise : cœur bleu clair (agenda du téléphone)
  };

  // Effectif prévu par vacation et par groupe (demandé, nov. 2026) : COA 3 matins, 2 soirs, 1 nuit ; ROA 1 de chaque.
  // Au-delà = alerte (agent en trop sur la vacation). Le groupe « jour » n'est pas compté.
  const STAFF_LIMITS = { coa: { M: 3, S: 2, N: 1 }, roa: { M: 1, S: 1, N: 1 } };
  // [{ key, group, code, count, max, kind: 'trop' | 'manque' }] pour les jours demandés.
  // « manque » seulement si opts.missing, et seulement pour un jour que le planning couvre vraiment (au moins 60 % des
  // agents du mois y ont un code : un jour hors du tableau importé n'est pas « vide ») et pour un groupe présent ce jour-là.
  function staffAlerts(plan, groupOf, keys, limits, opts) {
    limits = limits || STAFF_LIMITS;
    opts = opts || {};
    const agents = (plan && plan.agents) || {}, names = Object.keys(agents), out = [], monthRef = {};
    const refFor = k => {
      const m = k.slice(0, 6);
      if (monthRef[m] == null) monthRef[m] = names.filter(n => Object.keys(agents[n]).some(d => d.slice(0, 6) === m)).length;
      return monthRef[m];
    };
    for (const k of keys) {
      const count = {}, groupsHere = new Set();
      let active = 0;
      for (const n of names) {
        const raw = agents[n][k];
        if (!raw) continue;
        active++;
        const code = normCode(raw), g = groupOf ? groupOf(n) : 'coa';
        groupsHere.add(g);
        if (!limits[g] || limits[g][code] == null) continue;
        const id = g + '|' + code;
        count[id] = (count[id] || 0) + 1;
      }
      for (const g of Object.keys(limits)) for (const code of Object.keys(limits[g])) {
        const n = count[g + '|' + code] || 0, max = limits[g][code];
        if (n > max) out.push({ key: k, group: g, code, count: n, max, kind: 'trop' });
        else if (n < max && opts.missing && groupsHere.has(g) && active >= Math.max(1, Math.ceil(refFor(k) * 0.6)))
          out.push({ key: k, group: g, code, count: n, max, kind: 'manque' });
      }
    }
    return out;
  }

  function eventTitle(def) {
    const col = COLORS[def.color];
    return (col ? col.emoji + ' ' : '') + (def.label || def.code);
  }

  const MONTHS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout',
    'septembre', 'octobre', 'novembre', 'decembre'];
  const MONTH_RE = new RegExp('\\b(' + MONTHS.join('|') + ')\\b(?:\\s+(\\d{4}))?');
  const MAX_ROWS = 2000;
  const MAX_COLS = 400;

  function normCode(v) {
    if (v == null || typeof v === 'object') return '';
    return String(v).trim().toUpperCase();
  }

  function stripAccents(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function isDateObj(v) {
    return v && typeof v === 'object' && typeof v.m === 'number' && typeof v.d === 'number';
  }

  // Date complète : cellule date Excel, ou texte "jj/mm[/aaaa]"
  function asDate(v) {
    if (isDateObj(v)) return v;
    if (typeof v !== 'string') return null;
    const m = v.trim().match(/^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?$/);
    if (!m) return null;
    const d = +m[1], mo = +m[2];
    if (d < 1 || d > 31 || mo < 1 || mo > 12) return null;
    let y = m[3] ? +m[3] : null;
    if (y != null && y < 100) y += 2000;
    return { y, m: mo, d };
  }

  // Numéro de jour seul : 1..31, ou texte "jeu 1", "L 01"
  function asDayNum(v) {
    if (typeof v === 'number') return Number.isInteger(v) && v >= 1 && v <= 31 ? v : null;
    if (typeof v !== 'string') return null;
    const m = v.trim().match(/^(?:[a-zéû]{1,8}\.?\s*)?(\d{1,2})$/i);
    if (!m) return null;
    const n = +m[1];
    return n >= 1 && n <= 31 ? n : null;
  }

  // Abréviations (« DEC 2026 », « Fév. 2027 ») : seulement suivies d'une année, pour éviter les faux amis
  const ABBR = ['janv?', 'fevr?', 'mars', 'avr', 'mai', 'juin', 'juil', 'aout', 'sept?', 'oct', 'nov', 'dec'];
  const ABBR_RE = new RegExp('\\b(' + ABBR.join('|') + ')\\.?\\s+(20\\d{2})\\b');
  function monthFromText(s) {
    const t = stripAccents(s);
    const m = t.match(MONTH_RE);
    if (m) return { m: MONTHS.indexOf(m[1]) + 1, y: m[2] ? +m[2] : null };
    const a = t.match(ABBR_RE);
    if (!a) return null;
    return { m: ABBR.findIndex(x => new RegExp('^' + x + '$').test(a[1])) + 1, y: +a[2] };
  }

  // Une ligne est un en-tête de dates si elle contient ≥ 5 dates, ou ≥ 5 numéros de jour consécutifs
  function headerInfo(row) {
    const dates = [], days = [];
    for (let c = 0; c < row.length; c++) {
      const d = asDate(row[c]);
      if (d) { dates.push({ c, date: d }); continue; }
      const n = asDayNum(row[c]);
      if (n) days.push({ c, day: n });
    }
    if (dates.length >= 5) return { kind: 'date', cols: dates };
    if (days.length >= 5) {
      let ok = 0;
      for (let i = 1; i < days.length; i++) {
        if (days[i].day === days[i - 1].day + 1 || days[i].day === 1) ok++;
      }
      if (ok / (days.length - 1) >= 0.7) return { kind: 'day', cols: days };
    }
    return null;
  }

  // Mois/année d'un bloc : cherché au-dessus de l'en-tête, puis dans le nom de la feuille
  // Mois/année d'un bloc. Priorité au mois écrit en toutes lettres (« MAI 2027 ») ; une date de cellule
  // ne sert qu'à défaut, et jamais celle d'une ligne « mise à jour » / « édité le » (date d'édition du
  // fichier, pas du planning).
  const EDIT_RE = /mise\s*a\s*jour|\bmaj\b|edit|modifi|imprim|cree le|genere/;
  function findContext(matrix, r, sheetName, opts) {
    let y = null, m = null;
    const take = found => {
      if (m == null) m = found.m;
      if (y == null && found.y != null && found.m === m) y = found.y;
    };
    const rows = [];
    for (let i = r; i >= Math.max(0, r - 8); i--) rows.push(i);
    for (const i of rows) { // 1) mois écrits en toutes lettres
      for (const v of matrix[i] || []) {
        if (typeof v !== 'string') continue;
        const found = monthFromText(v);
        if (found) take(found);
      }
      if (m != null && y != null) break;
    }
    if (m == null || y == null) { // 2) dates de cellules, hors lignes de mise à jour
      for (const i of rows) {
        if (i === r) continue;
        const row = matrix[i] || [];
        if (row.some(v => typeof v === 'string' && EDIT_RE.test(stripAccents(v)))) continue;
        for (const v of row) if (isDateObj(v)) take({ m: v.m, y: v.y });
        if (m != null && y != null) break;
      }
    }
    if (m == null || y == null) { // 3) titre de la feuille plus haut (2e bloc d'agents loin du titre)
      for (let i = r - 9; i >= 0 && (m == null || y == null); i--) {
        const row = matrix[i] || [];
        if (row.some(v => typeof v === 'string' && EDIT_RE.test(stripAccents(v)))) continue;
        for (const v of row) {
          if (typeof v !== 'string') continue;
          const found = monthFromText(v);
          if (found) take(found);
        }
      }
    }
    if ((m == null || y == null) && sheetName) {
      const found = monthFromText(sheetName);
      if (found) {
        if (m == null) m = found.m;
        if (y == null && found.y != null) y = found.y;
      }
      const ym = String(sheetName).match(/\b(20\d{2})\b/);
      if (y == null && ym) y = +ym[1];
    }
    const assumed = m == null || y == null;
    if (m == null) m = opts.month;
    if (y == null) y = opts.year;
    return { y, m, assumed };
  }

  function resolveHeader(matrix, r, info, sheetName, opts) {
    const ctx = findContext(matrix, r, sheetName, opts);
    let assumed = false;
    const cols = [];
    if (info.kind === 'date') {
      for (const h of info.cols) {
        let y = h.date.y;
        if (y == null) { y = ctx.y; assumed = assumed || ctx.assumed; }
        cols.push({ c: h.c, date: { y, m: h.date.m, d: h.date.d } });
      }
    } else {
      assumed = ctx.assumed;
      let y = ctx.y, m = ctx.m, prev = 0;
      for (const h of info.cols) {
        if (h.day < prev) { m++; if (m > 12) { m = 1; y++; } }
        prev = h.day;
        cols.push({ c: h.c, date: { y, m, d: h.day } });
      }
    }
    return { cols, assumed, ctx };
  }

  function rowName(row, firstCol, r) {
    const parts = [];
    for (let c = 0; c < firstCol && parts.length < 3; c++) {
      const v = row[c];
      if (typeof v === 'string' && v.trim() && !/^\d+$/.test(v.trim())) parts.push(v.trim());
    }
    return parts.length ? parts.join(' ') : 'Ligne ' + (r + 1);
  }

  function parseOriented(matrix, sheetName, opts) {
    const known = new Set(opts.codes.map(c => normCode(c.code)));
    const agents = new Map();
    let header = null, assumed = false, ctx = null, total = 0;
    for (let r = 0; r < matrix.length; r++) {
      const row = matrix[r] || [];
      const info = headerInfo(row);
      if (info) {
        header = resolveHeader(matrix, r, info, sheetName, opts);
        assumed = assumed || header.assumed;
        if (!ctx) ctx = header.ctx;
        continue;
      }
      if (!header) continue;
      const cells = [];
      let matched = 0;
      for (const h of header.cols) {
        const code = normCode(row[h.c]);
        if (!code) continue;
        const note = matrix.notes && matrix.notes[r + ',' + h.c];
        cells.push(note ? { date: h.date, code, note } : { date: h.date, code });
        if (known.has(code)) matched++;
      }
      // ligne d'agent : au moins 3 codes connus et 60 % des cases reconnues
      // (écarte la ligne des jours « L M M J V S D »)
      if (matched < 3 || matched / cells.length < 0.6) continue;
      // même nom sur un autre bloc : fusion si ce sont d'autres dates (mois suivant),
      // sinon c'est un homonyme → « NOM (2) »
      const base = rowName(row, header.cols[0].c, r);
      const keys = new Set(cells.map(x => dateKey(x.date)));
      let name = base, n = 1;
      while (agents.has(name) && agents.get(name).entries.some(x => keys.has(dateKey(x.date)))) {
        name = base + ' (' + (++n) + ')';
      }
      if (!agents.has(name)) agents.set(name, { name, entries: [] });
      agents.get(name).entries.push(...cells);
      total += cells.length;
    }
    return { agents: [...agents.values()], monthAssumed: assumed, ctx, total };
  }

  function transpose(matrix) {
    const w = matrix.reduce((n, r) => Math.max(n, r ? r.length : 0), 0);
    const out = [];
    for (let c = 0; c < w; c++) {
      const row = [];
      for (let r = 0; r < matrix.length; r++) row.push(matrix[r] ? matrix[r][c] : null);
      out.push(row);
    }
    if (matrix.notes) {
      out.notes = {};
      for (const k of Object.keys(matrix.notes)) { const [r, c] = k.split(','); out.notes[c + ',' + r] = matrix.notes[k]; }
    }
    return out;
  }

  // Date de mise à jour du tableau : la plus récente des dates écrites sur une ligne « mise à jour » (en haut
  // du tableau, en rouge barré sur les vrais fichiers) ; null s'il n'y en a pas
  function findUpdated(matrix) {
    // numéro de série Excel (date sans format de date) : 43831 = 1er janv. 2020 … 54789 = 31 déc. 2049
    const serial = n => { const t = new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };
    const rows = new Set();
    for (let r = 0; r < Math.min(matrix.length, 20); r++) {
      const row = matrix[r] || [];
      if (!row.some(v => typeof v === 'string' && EDIT_RE.test(stripAccents(v)))) continue;
      rows.add(r);
      // la date peut être sous l'intitulé (ligne presque vide, jamais une ligne d'en-têtes de dates)
      if ((matrix[r + 1] || []).filter(v => v != null && v !== '').length <= 3) rows.add(r + 1);
    }
    // Seules les dates écrites à la main comptent : sur les vrais tableaux, la date à côté de « mise a jour » est
    // une formule =AUJOURDHUI() (= le jour où on ouvre le fichier, pas celui de la modification).
    const typed = [], computed = [];
    const add = (r, c, d) => { if (d && d.y) ((matrix.formulas || {})[r + ',' + c] ? computed : typed).push({ y: d.y, m: d.m, d: d.d }); };
    for (const r of rows) {
      const row = matrix[r] || [];
      row.forEach((v, c) => {
        if (isDateObj(v)) return add(r, c, v);
        if (typeof v === 'number' && v >= 43831 && v <= 54789 && Number.isInteger(v)) return add(r, c, serial(v));
        if (typeof v !== 'string') return;
        for (const m of v.matchAll(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})\b/g)) {
          const y = +m[3] < 100 ? 2000 + +m[3] : +m[3], mo = +m[2], d = +m[1];
          if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) add(r, c, { y, m: mo, d });
        }
      });
    }
    const list = typed;
    let best = null;
    for (const d of list) if (!best || dateKey(d) > dateKey(best)) best = d;
    return best;
  }

  // matrix : tableau de lignes ; cellule = texte, nombre, null, ou {y,m,d} pour une date Excel
  function parseMatrix(matrix, options) {
    const now = new Date();
    const opts = Object.assign({
      codes: DEFAULT_CODES, sheetName: '', year: now.getFullYear(), month: now.getMonth() + 1,
    }, options);
    const a = parseOriented(matrix, opts.sheetName, opts);
    const b = parseOriented(transpose(matrix), opts.sheetName, opts);
    const best = b.total > a.total ? b : a;
    best.updated = findUpdated(matrix);
    for (const ag of best.agents) {
      ag.entries.sort((x, y) => dateKey(x.date).localeCompare(dateKey(y.date)));
    }
    return best;
  }

  // ── Rôles des agents (COA par défaut, ROA, non postés) ──────────────────
  // Les règles sont saisies dans l'appli (jamais dans ce code public) : listes de noms séparés par
  // des virgules, « Sanchez (2) » vise l'homonyme « … (2) ». Un mot de la règle doit correspondre à
  // un mot du nom (sans accents ni majuscules).
  // ordre du tableau Équipe : ROA, COA, administratif (id « np » conservé pour les réglages déjà enregistrés)
  const GROUPS = [{ id: 'roa', label: 'ROA' }, { id: 'coa', label: 'COA' }, { id: 'np', label: 'Administratif' }];
  function parseRuleList(text) {
    return String(text || '').split(/[,;\n]+/).map(s => s.trim()).filter(Boolean).map(s => {
      const m = s.match(/^(.*?)\s*\((\d+)\)\s*$/);
      const base = stripAccents(m ? m[1] : s).replace(/[^a-z0-9' -]/g, ' ').trim();
      return { base, n: m ? m[2] : null, raw: s };
    }).filter(r => r.base);
  }
  function ruleMatches(rule, name) {
    const norm = stripAccents(name);
    const homonym = (norm.match(/\((\d+)\)\s*$/) || [])[1] || null;
    if (rule.n && rule.n !== homonym) return false;
    const words = norm.replace(/\(\d+\)\s*$/, '').split(/[^a-z0-9'-]+/).filter(Boolean);
    const want = rule.base.split(/\s+/);
    return want.every(w => words.includes(w));
  }
  function groupOf(name, rules) {
    if (!rules) return 'coa';
    if (parseRuleList(rules.np).some(r => ruleMatches(r, name))) return 'np';
    if (parseRuleList(rules.roa).some(r => ruleMatches(r, name))) return 'roa';
    return 'coa';
  }
  // Noms triés : ROA, puis COA, puis administratif ; ordre alphabétique dans chaque groupe
  function orderAgents(names, rules) {
    const rank = { roa: 0, coa: 1, np: 2 };
    return names.slice().sort((a, b) => rank[groupOf(a, rules)] - rank[groupOf(b, rules)] || a.localeCompare(b, 'fr'));
  }
  // Règles saisies qui ne correspondent à aucun agent (fautes de frappe)
  function unmatchedRules(names, rules) {
    return ['roa', 'np'].flatMap(k => parseRuleList(rules && rules[k])
      .filter(r => !names.some(n => ruleMatches(r, n))).map(r => r.raw));
  }

  // Choix de la feuille d'un classeur : celle où l'on reconnaît le plus de cases ; à quantité proche
  // (≥ 90 %), la feuille « PLANIFIE » (planning réel, avec les modifications) passe avant « THEORIQUE ».
  function bestSheet(names, totals) {
    const max = Math.max(0, ...totals);
    const rank = n => { const s = stripAccents(n); return /planifi|reel|definitif/.test(s) ? 2 : /theori|previsionnel|cycle/.test(s) ? 0 : 1; };
    let best = 0;
    names.forEach((n, i) => {
      if (!totals[i] || totals[i] < max * 0.9) return;
      const better = rank(n) > rank(names[best]) || (rank(n) === rank(names[best]) && totals[i] > totals[best]);
      if (!totals[best] || totals[best] < max * 0.9 || better) best = i;
    });
    return best;
  }

  // Plusieurs tableaux lus d'un coup (ex. novembre + décembre) → un seul résultat.
  // Même nom d'agent = même personne ; pour un même jour, le dernier tableau de la liste l'emporte.
  function combineResults(results) {
    const agents = new Map();
    let monthAssumed = false, ctx = null, total = 0, updated = null;
    for (const res of results) {
      monthAssumed = monthAssumed || res.monthAssumed;
      if (res.updated && (!updated || dateKey(res.updated) > dateKey(updated))) updated = res.updated;
      if (!ctx) ctx = res.ctx;
      total += res.total || 0;
      for (const ag of res.agents) {
        if (!agents.has(ag.name)) agents.set(ag.name, new Map());
        const days = agents.get(ag.name);
        for (const e of ag.entries) days.set(dateKey(e.date), e);
      }
    }
    return {
      agents: [...agents].map(([name, days]) => ({ name,
        entries: [...days.keys()].sort().map(k => days.get(k)) })),
      monthAssumed, ctx, total, updated,
    };
  }

  // Convertit une feuille SheetJS en matrice (dates Excel → {y,m,d}, sans fuseau horaire)
  function sheetToMatrix(XLSX, ws) {
    if (!ws || !ws['!ref']) return [];
    const range = XLSX.utils.decode_range(ws['!ref']);
    const lastR = Math.min(range.e.r, range.s.r + MAX_ROWS);
    const lastC = Math.min(range.e.c, range.s.c + MAX_COLS);
    const m = [];
    for (let r = range.s.r; r <= lastR; r++) {
      const row = [];
      for (let c = range.s.c; c <= lastC; c++) {
        const cell = ws[XLSX.utils.encode_cell({ r, c })];
        let v = null;
        if (cell && cell.v != null) {
          if (cell.t === 'n' && cell.z && XLSX.SSF.is_date(cell.z)) {
            const p = XLSX.SSF.parse_date_code(cell.v);
            v = p ? { y: p.y, m: p.m, d: p.d } : cell.v;
          } else if (cell.v instanceof Date) {
            v = { y: cell.v.getFullYear(), m: cell.v.getMonth() + 1, d: cell.v.getDate() };
          } else {
            v = cell.v;
          }
        }
        row.push(v);
        // case calculée par une formule (ex. =AUJOURDHUI() à côté de « mise à jour » : date du jour d'ouverture)
        if (cell && cell.f) (m.formulas || (m.formulas = {}))[(r - range.s.r) + ',' + (c - range.s.c)] = true;
        // commentaire de la case (petit triangle rouge dans Excel)
        if (cell && Array.isArray(cell.c) && cell.c.length) {
          const text = cell.c.map(x => String(x.t || '').trim()).filter(Boolean).join(' / ').slice(0, 300);
          if (text) (m.notes || (m.notes = {}))[(r - range.s.r) + ',' + (c - range.s.c)] = text;
        }
      }
      m.push(row);
    }
    return m;
  }

  function pad(n) { return String(n).padStart(2, '0'); }
  function dateKey(d) { return d.y + pad(d.m) + pad(d.d); }
  function nextDay(d) {
    const t = new Date(Date.UTC(d.y, d.m - 1, d.d + 1));
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }
  function isValidDate(d) {
    const t = new Date(Date.UTC(d.y, d.m - 1, d.d));
    return t.getUTCMonth() === d.m - 1 && t.getUTCDate() === d.d;
  }

  // Sépare les cases d'un agent en événements à exporter, cases ignorées et codes inconnus.
  // Sans withHours, tout est exporté en journée entière (« Matin », « Nuit »… sans créneau horaire).
  function buildEvents(entries, codes, options) {
    const withHours = !!(options && options.withHours);
    const map = new Map(codes.map(c => [normCode(c.code), c]));
    const events = [], unknown = {};
    let skipped = 0;
    for (const e of entries) {
      const def = map.get(e.code);
      if (!def) { unknown[e.code] = (unknown[e.code] || 0) + 1; continue; }
      if (!def.include || !isValidDate(e.date)) { skipped++; continue; }
      const timed = withHours && !def.allDay;
      if (timed && !(/^\d{2}:\d{2}$/.test(def.start) && /^\d{2}:\d{2}$/.test(def.end))) {
        skipped++; continue;
      }
      events.push({ date: e.date, code: def.code, def, timed });
    }
    return { events, unknown, skipped };
  }

  // Instantané du planning d'un agent, gardé sur le téléphone : { 'AAAAMMJJ': 'CODE' }
  function snapshotOf(entries) {
    const days = {};
    for (const e of entries) days[dateKey(e.date)] = e.code;
    return days;
  }

  function keyRange(days) {
    const keys = Object.keys(days).sort();
    return keys.length ? [keys[0], keys[keys.length - 1]] : null;
  }

  // Jours qui ont changé entre l'instantané précédent et le nouveau planning. Seule la période
  // couverte par les deux compte : un nouveau mois n'est pas un « changement ».
  // Une case vidée ou nouvellement remplie apparaît avec '' d'un côté.
  // covered (facultatif) : jours couverts par l'import ; les autres (mois absent des fichiers) ne comptent pas
  function diffSnapshot(prev, entries, covered) {
    const now = snapshotOf(entries);
    const a = keyRange(prev || {}), b = keyRange(now);
    if (!a || !b) return { changes: [], overlap: false };
    const first = a[0] > b[0] ? a[0] : b[0], last = a[1] < b[1] ? a[1] : b[1];
    if (first > last) return { changes: [], overlap: false };
    const keys = new Set(Object.keys(prev).concat(Object.keys(now)));
    const changes = [];
    for (const k of keys) {
      if (k < first || k > last || (covered && !covered.has(k))) continue;
      const before = prev[k] || '', after = now[k] || '';
      if (before !== after) changes.push({ key: k, before, after });
    }
    changes.sort((x, y) => x.key.localeCompare(y.key));
    return { changes, overlap: true };
  }

  // Met à jour l'instantané avec le planning exporté ; oublie les jours antérieurs à minKey
  function mergeSnapshot(prev, entries, minKey) {
    const now = snapshotOf(entries);
    const range = keyRange(now);
    const out = {};
    for (const k of Object.keys(prev || {})) {
      if (range && k >= range[0] && k <= range[1]) continue; // remplacé par le nouveau planning
      if (!minKey || k >= minKey) out[k] = prev[k];
    }
    for (const k of Object.keys(now)) if (!minKey || k >= minKey) out[k] = now[k];
    return out;
  }

  // ── Planning gardé sur le téléphone (vue calendrier) ─────────────────────
  // plan = { agents: { NOM: { 'AAAAMMJJ': 'CODE' } } }
  // Un nouveau tableau remplace tous les jours qu'il couvre (pour tous les agents : un agent
  // absent du nouveau tableau n'a plus de case sur cette période) ; le reste est conservé.
  // Les jours antérieurs à minKey sont oubliés.
  function mergePlan(prev, agents, minKey) {
    // Jours couverts par le(s) tableau(x) importé(s) : seuls ceux-là sont remplacés.
    // (Avant : toute la plage du 1er au dernier jour → en important janvier + mars d'un coup,
    // février, absent des fichiers, était effacé.)
    const covered = new Set();
    for (const ag of agents) for (const e of ag.entries) covered.add(dateKey(e.date));
    const out = { agents: {}, remarks: {} };
    const keep = k => (!minKey || k >= minKey) && !covered.has(k);
    for (const field of ['agents', 'remarks']) {
      const src = (prev && prev[field]) || {};
      for (const name of Object.keys(src)) {
        const days = {};
        for (const k of Object.keys(src[name])) if (keep(k)) days[k] = src[name][k];
        if (Object.keys(days).length) out[field][name] = days;
      }
    }
    for (const ag of agents) {
      const days = out.agents[ag.name] || (out.agents[ag.name] = {});
      for (const e of ag.entries) {
        const k = dateKey(e.date);
        if (!isValidDate(e.date) || (minKey && k < minKey)) continue;
        days[k] = e.code;
        if (e.note) (out.remarks[ag.name] || (out.remarks[ag.name] = {}))[k] = e.note;
      }
      if (!Object.keys(days).length) delete out.agents[ag.name];
    }
    return out;
  }

  // Congé principal (info RH du 28 déc. 2026) : au moins 2 semaines civiles d'affilée (lundi → dimanche de la semaine
  // suivante) entre le 1er mai et le 31 octobre de l'année y. Les repos peuvent en faire partie, avec au moins un jour posé.
  // off(k) = jour non travaillé, leave(k) = jour posé ; clés AAAAMMJJ. Rend { from, to } ou null. Simple information.
  function principalLeave(y, off, leave) {
    const key = t => { const d = new Date(t); return C_dateKey(d); };
    const C_dateKey = d => String(d.getUTCFullYear()) + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
    const DAY = 864e5, end = Date.UTC(y, 9, 31) - 13 * DAY;
    let t = Date.UTC(y, 4, 1); while (new Date(t).getUTCDay() !== 1) t += DAY;
    for (; t <= end; t += 7 * DAY) {
      let ok = true, any = false;
      for (let i = 0; i < 14 && ok; i++) { const k = key(t + i * DAY); if (leave(k)) any = true; else if (!off(k)) ok = false; }
      if (ok && any) return { from: key(t), to: key(t + 13 * DAY) };
    }
    return null;
  }

  // Semaines du mois, du lundi au dimanche : tableau de 7 cases {y,m,d} ou null
  function monthGrid(y, m) {
    const first = new Date(Date.UTC(y, m - 1, 1));
    const offset = (first.getUTCDay() + 6) % 7; // lundi = 0
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= count; d++) cells.push({ y, m, d });
    while (cells.length % 7) cells.push(null);
    const weeks = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return weeks;
  }

  // Collègues ayant le même code ce jour-là (hors l'agent lui-même), triés par nom
  function sameShift(plan, key, code, self) {
    const out = [];
    const agents = (plan && plan.agents) || {};
    for (const name of Object.keys(agents)) {
      if (name !== self && agents[name][key] === code) out.push(name);
    }
    return out.sort((a, b) => a.localeCompare(b, 'fr'));
  }

  // Nature d'un code pour le résumé du mois : travail (codes à horaires + JS), repos (pastille
  // blanche), congé (pastille verte), autre (EM, X, codes inconnus…)
  const WORKED_ALL_DAY = new Set(['JS', 'FORM', 'TTV']); // journées travaillées sans horaire précis
  function dayKind(def) {
    if (!def) return 'autre';
    if (!def.allDay || WORKED_ALL_DAY.has(normCode(def.code))) return 'travail';
    if (def.color === 'blanc') return 'repos';
    if (def.color === 'vert') return 'conge';
    return 'autre';
  }

  // Durée théorique d'un service en minutes (sans pause) : horaires du code, ou `hours` (JS, Formation)
  function codeMinutes(def) {
    if (!def || dayKind(def) !== 'travail') return 0;
    if (def.hours) return Math.round(def.hours * 60);
    const t = s => /^\d{2}:\d{2}$/.test(s || '') ? +s.slice(0, 2) * 60 + +s.slice(3) : null;
    const a = t(def.start), b = t(def.end);
    if (a == null || b == null) return 0;
    return b > a ? b - a : b + 1440 - a; // nuit : finit le lendemain
  }
  // Semaine ISO (lundi → dimanche) d'une date : { y, w, monday: 'AAAAMMJJ' }
  function isoWeek(d) {
    const t = new Date(Date.UTC(d.y, d.m - 1, d.d));
    const day = (t.getUTCDay() + 6) % 7;
    const monday = new Date(t); monday.setUTCDate(t.getUTCDate() - day);
    const thursday = new Date(t); thursday.setUTCDate(t.getUTCDate() - day + 3);
    const jan1 = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
    const w = 1 + Math.round((thursday - jan1) / 864e5 / 7 - 0.5 + ((jan1.getUTCDay() + 6) % 7) / 7);
    const mk = monday.getUTCFullYear() + pad(monday.getUTCMonth() + 1) + pad(monday.getUTCDate());
    return { y: thursday.getUTCFullYear(), w, monday: mk };
  }
  // Heures d'un mois : total + par semaine ISO touchant le mois (semaines complètes, même à cheval)
  function monthHours(days, codes, y, m) {
    const map = new Map(codes.map(c => [normCode(c.code), c]));
    const prefix = String(y) + (m ? pad(m) : '');
    let total = 0;
    const weeks = new Map();
    const inPeriod = new Set();
    for (const k of Object.keys(days || {})) {
      const d = { y: +k.slice(0, 4), m: +k.slice(4, 6), d: +k.slice(6, 8) };
      const min = codeMinutes(map.get(days[k]));
      const wk = isoWeek(d), id = wk.y + '-' + pad(wk.w);
      if (k.slice(0, prefix.length) === prefix) { total += min; inPeriod.add(id); }
      if (!weeks.has(id)) weeks.set(id, { id, w: wk.w, monday: wk.monday, minutes: 0 });
      weeks.get(id).minutes += min;
    }
    return { minutes: total, weeks: [...weeks.values()].filter(w => inPeriod.has(w.id)).sort((a, b) => a.monday.localeCompare(b.monday)) };
  }

  // Jours fériés en France métropolitaine : { 'AAAAMMJJ': 'nom' }
  function easter(y) { // algorithme grégorien anonyme
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return { y, m: month, d: day };
  }
  function addDays(d, n) {
    const t = new Date(Date.UTC(d.y, d.m - 1, d.d + n));
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }
  const holidayCache = {};
  function frenchHolidays(y) {
    if (holidayCache[y]) return holidayCache[y];
    const e = easter(y), out = {};
    const add = (d, name) => { out[dateKey(d)] = name; };
    add({ y, m: 1, d: 1 }, 'Jour de l\'an');
    add(addDays(e, 1), 'Lundi de Pâques');
    add({ y, m: 5, d: 1 }, 'Fête du Travail');
    add({ y, m: 5, d: 8 }, 'Victoire 1945');
    add(addDays(e, 39), 'Ascension');
    add(addDays(e, 50), 'Lundi de Pentecôte');
    add({ y, m: 7, d: 14 }, 'Fête nationale');
    add({ y, m: 8, d: 15 }, 'Assomption');
    add({ y, m: 11, d: 1 }, 'Toussaint');
    add({ y, m: 11, d: 11 }, 'Armistice');
    add({ y, m: 12, d: 25 }, 'Noël');
    return (holidayCache[y] = out);
  }
  function holidayName(key) { return frenchHolidays(+key.slice(0, 4))[key] || ''; }

  // Résumé d'un mois (ou d'une année si m est nul) pour un agent :
  // { travail|repos|conge|autre: {total, detail:[{code, def, n}]}, sundays: [clé], holidays: [{key, name}], nights }
  // Majorations comptées sur les jours travaillés, le jour où le service commence.
  function monthSummary(days, codes, y, m) {
    const prefix = m ? String(y) + pad(m) : String(y);
    const map = new Map(codes.map(c => [normCode(c.code), c]));
    const order = codes.map(c => normCode(c.code));
    const out = { sundays: [], holidays: [], nights: 0 };
    for (const kind of ['travail', 'repos', 'conge', 'autre']) out[kind] = { total: 0, detail: [] };
    const counts = new Map();
    for (const k of Object.keys(days || {}).sort()) {
      if (k.slice(0, prefix.length) !== prefix) continue;
      const code = days[k];
      counts.set(code, (counts.get(code) || 0) + 1);
      if (dayKind(map.get(code)) !== 'travail') continue;
      if (new Date(Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8))).getUTCDay() === 0) out.sundays.push(k);
      const h = holidayName(k);
      if (h) out.holidays.push({ key: k, name: h });
      if (code === 'N') out.nights++;
    }
    const rank = c => { const i = order.indexOf(c); return i < 0 ? order.length : i; };
    for (const code of [...counts.keys()].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))) {
      const def = map.get(code), n = counts.get(code), group = out[dayKind(def)];
      group.total += n;
      group.detail.push({ code, def, n });
    }
    return out;
  }

  // ── Permutations ───────────────────────────────────────────────────────────
  // Plage horaire d'un service en minutes depuis minuit du jour (fin > 1440 pour la nuit) ;
  // null si ce n'est pas un jour travaillé. JS / Formation sans horaires : 8 h – 17 h par prudence.
  function shiftSpan(def) {
    if (!def || dayKind(def) !== 'travail') return null;
    const t = s => /^\d{2}:\d{2}$/.test(s || '') ? +s.slice(0, 2) * 60 + +s.slice(3) : null;
    const a = t(def.start), b = t(def.end);
    if (a == null || b == null) return [480, 1020];
    return [a, b > a ? b : b + 1440];
  }
  function shiftKey(k, n) { return dateKey(addDays({ y: +k.slice(0, 4), m: +k.slice(4, 6), d: +k.slice(6, 8) }, n)); }
  function keyDays(a, b) {
    const t = k => Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8));
    return Math.round(Math.abs(t(a) - t(b)) / 864e5);
  }

  // Autour des jours changés : plus court repos entre deux services (minutes, Infinity si aucun),
  // plus longue série de jours travaillés d'affilée, plus longue série de nuits, et heures de la
  // semaine (lundi → dimanche) la plus chargée parmi celles qui contiennent un jour changé
  function swapCheck(days, changed, map) {
    const span = k => shiftSpan(map.get(days[k]));
    const night = k => days[k] === 'N';
    let minGap = Infinity, maxRun = 0, nights = 0, weekMin = 0, weekDays = 0, soirMatin = false;
    const seenWeeks = new Set();
    for (const k of changed) {
      for (const [a, b] of [[shiftKey(k, -1), k], [k, shiftKey(k, 1)]]) {
        const sa = span(a), sb = span(b);
        if (sa && sb) minGap = Math.min(minGap, sb[0] + 1440 - sa[1]);
        if (normCode(days[a] || '') === 'S' && normCode(days[b] || '') === 'M') soirMatin = true; // interdit
      }
      if (span(k)) {
        let run = 1;
        for (let i = -1; span(shiftKey(k, i)); i--) run++;
        for (let i = 1; span(shiftKey(k, i)); i++) run++;
        maxRun = Math.max(maxRun, run);
      }
      if (night(k)) {
        let run = 1;
        for (let i = -1; night(shiftKey(k, i)); i--) run++;
        for (let i = 1; night(shiftKey(k, i)); i++) run++;
        nights = Math.max(nights, run);
      }
      const monday = isoWeek({ y: +k.slice(0, 4), m: +k.slice(4, 6), d: +k.slice(6, 8) }).monday;
      if (!seenWeeks.has(monday)) {
        seenWeeks.add(monday);
        let min = 0, n = 0;
        for (let i = 0; i < 7; i++) {
          const k2 = shiftKey(monday, i);
          min += codeMinutes(map.get(days[k2]));
          if (span(k2)) n++;
        }
        weekMin = Math.max(weekMin, min);
        weekDays = Math.max(weekDays, n);
      }
    }
    return { minGap, maxRun, nights, weekMin, weekDays, soirMatin };
  }

  // Contrat lu dans le nom du tableau : « NOM 1/2 T (1) » = mi-temps (3 jours travaillés par semaine au
  // plus), « NOM 32 » = 32 h par semaine
  function contractOf(name) {
    const n = String(name || '');
    return { half: /\b1\s*\/\s*2\s*t\b/i.test(n), hours: /(^|\s)32(\s|$)/.test(n) ? 32 : null };
  }

  // Nom à afficher : le nom du tableau sans la mention de contrat, rendue en badge.
  // « NOEL 1/2 T (1) » → NOEL + « ½ » ; « TESSIER 32 80% » → TESSIER + « 32h » (le 80 % redit les 32 h).
  // Les homonymes créés à la lecture (« NOM (2) ») restent tels quels.
  function splitName(name) {
    const full = String(name || '').trim();
    let s = ' ' + full;
    const tags = [];
    const half = s.match(/\s+1\s*\/\s*2\s*t\b(\s*\(\s*\d\s*\))?/i);
    if (half) { tags.push('½'); s = s.replace(half[0], ''); }
    const pct = s.match(/\s+(\d{2,3})\s*%/);
    if (pct) s = s.replace(pct[0], '');
    const hours = s.match(/\s+(\d{2})(?=\s|$)/);
    if (hours) { tags.push(hours[1] + 'h'); s = s.replace(hours[0], ''); } else if (pct) tags.push(pct[1] + '%');
    const base = s.replace(/\s+/g, ' ').trim();
    return base ? { base, tags } : { base: full, tags: [] };
  }

  // Permutations possibles pour `me` le jour `key` (où il travaille), classées de la meilleure à la
  // moins intéressante. Deux sortes :
  //  - même jour : un collègue qui travaille ce jour-là sur un autre horaire échange avec moi ;
  //  - deux jours : un collègue en repos prend mon service, et je prends le sien un jour où il
  //    travaille et où je suis en repos (au plus `window` jours d'écart, pas avant `today`).
  // Écarté (pour l'un ou l'autre) : repos < `minRest` (9 h), plus de `maxDays` jours d'affilée ou de
  // `maxNights` nuits d'affilée, plus de 3 jours dans la semaine pour un temps partiel (1/2 T ou 32), plus de
  // `maxWeekDays` (6) jours dans la semaine pour un plein temps, un soir suivi d'un matin. Moins bien classé : repos < `comfortRest` (11 h), semaine au-delà de
  // `weekHours` heures (ou des 32 h d'un agent à 32 h), série de `maxDays` jours (« ATTENTION » sur le tableau), jour rendu lointain, autre horaire.
  // Rend { options: [{ type, name, code, back?, backCode?, gap, run, nights, weekMin, score }], free: [...] }
  function swapOptions(plan, me, key, codes, opts) {
    const o = Object.assign({ minRest: 540, comfortRest: 660, maxDays: 6, maxWeekDays: 6, maxNights: 3, weekHours: 48, window: 31, perAgent: 3, today: '' }, opts);
    const map = new Map(codes.map(c => [normCode(c.code), c]));
    const kind = c => dayKind(map.get(c));
    const agents = (plan && plan.agents) || {};
    const mine = agents[me] || {};
    const myCode = mine[key];
    const out = { options: [], free: [] };
    if (!myCode || kind(myCode) !== 'travail') return out;
    const REST = 'R';
    // vérifie un agent, avec son contrat (mi-temps : 3 jours par semaine au plus ; 32 h : au-delà = classé après)
    const check = (name, days, changes) => {
      const c = swapCheck(Object.assign({}, days, changes), Object.keys(changes), map), ct = contractOf(name);
      // règles (nov. 2026) : temps partiel (« 1/2 T » ou « 32 ») 3 jours par semaine au plus, plein temps 6 au plus
      c.halfOver = (ct.half || ct.hours === 32) && c.weekDays > 3;
      c.fullOver = !ct.half && ct.hours !== 32 && c.weekDays > o.maxWeekDays;
      c.overHours = ct.hours && c.weekMin > ct.hours * 60 ? ct.hours : 0;
      return c;
    };
    const both = (a, b) => ({ gap: Math.min(a.minGap, b.minGap), run: Math.max(a.maxRun, b.maxRun),
      nights: Math.max(a.nights, b.nights), weekMin: Math.max(a.weekMin, b.weekMin),
      halfOver: a.halfOver || b.halfOver, fullOver: a.fullOver || b.fullOver, soirMatin: a.soirMatin || b.soirMatin,
      overHours: a.overHours || b.overHours });
    const allowed = c => c.gap >= o.minRest && c.run <= o.maxDays && c.nights <= o.maxNights && !c.halfOver && !c.fullOver && !c.soirMatin;
    const score = (c, extra) => (c.gap < o.comfortRest ? 100 : 0) + (c.weekMin > o.weekHours * 60 ? 50 : 0) +
      (c.overHours ? 30 : 0) + (c.run >= o.maxDays ? 10 : 0) + extra;
    for (const name of Object.keys(agents)) {
      if (name === me) continue;
      if (o.canSwap && !o.canSwap(name)) continue; // ex. ROA avec ROA, COA avec COA
      const theirs = agents[name], their = theirs[key];
      if (!their) continue;
      if (kind(their) === 'travail') {
        if (their === myCode) continue;
        const c = both(check(me, mine, { [key]: their }), check(name, theirs, { [key]: myCode }));
        if (allowed(c)) out.options.push(Object.assign({ type: 'meme-jour', name, code: their, score: score(c, 0) }, c));
        continue;
      }
      if (kind(their) !== 'repos') continue;
      let found = 0;
      for (let n = 1; n <= o.window && found < o.perAgent; n++) {
        for (const e of [shiftKey(key, n), shiftKey(key, -n)]) {
          if (found >= o.perAgent || (o.today && e < o.today)) continue;
          const theirBack = theirs[e], myBack = mine[e];
          if (!theirBack || !myBack || kind(theirBack) !== 'travail' || kind(myBack) !== 'repos') continue;
          const c = both(check(me, mine, { [key]: REST, [e]: theirBack }), check(name, theirs, { [key]: myCode, [e]: REST }));
          if (!allowed(c)) continue;
          found++;
          // jour rendu proche et même horaire = plus simple à faire accepter
          const extra = 5 + n + (theirBack === myCode ? 0 : 3);
          out.options.push(Object.assign({ type: 'deux-jours', name, code: myCode, back: e, backCode: theirBack, score: score(c, extra) }, c));
        }
      }
      if (!found) out.free.push(name);
    }
    out.options.sort((a, b) => a.score - b.score || (a.back ? keyDays(a.back, key) : 0) - (b.back ? keyDays(b.back, key) : 0) ||
      a.name.localeCompare(b.name, 'fr'));
    out.free.sort((a, b) => a.localeCompare(b, 'fr'));
    return out;
  }

  // Ce que le planning chargé respecte en pratique (toute l'équipe) : sert à vérifier les règles
  // utilisées pour les permutations. Calculé sur le téléphone, rien n'est envoyé.
  function planStats(plan, codes) {
    const map = new Map(codes.map(c => [normCode(c.code), c]));
    const agents = (plan && plan.agents) || {};
    const t = k => Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8)) / 6e4;
    const out = { agents: 0, days: 0, from: '', to: '', minGap: Infinity, shortRests: 0, shortPairs: {},
      maxRun: 0, runsAtMax: 0, maxNights: 0, maxWeekMin: 0, weeksOver48: 0, maxNightsMonth: 0, unknown: {},
      half: 0, halfMaxDays: 0, h32: 0, h32MaxWeekMin: 0 };
    for (const name of Object.keys(agents)) {
      const days = agents[name], keys = Object.keys(days).sort();
      if (!keys.length) continue;
      out.agents++; out.days += keys.length;
      if (!out.from || keys[0] < out.from) out.from = keys[0];
      if (keys[keys.length - 1] > out.to) out.to = keys[keys.length - 1];
      let prevShift = null, prevKey = null, run = 0, nights = 0;
      const runs = [], weeks = {}, months = {};
      for (const k of keys) {
        const c = days[k], def = map.get(c), sp = shiftSpan(def);
        if (!def) out.unknown[c] = (out.unknown[c] || 0) + 1;
        const next = prevKey && t(k) - t(prevKey) === 1440;
        if (sp) {
          if (prevShift && next) {
            const gap = t(k) + sp[0] - prevShift.end;
            if (gap < out.minGap) out.minGap = gap;
            if (gap < 660) { out.shortRests++; const pk = prevShift.code + '→' + c; out.shortPairs[pk] = (out.shortPairs[pk] || 0) + 1; }
          }
          prevShift = { end: t(k) + sp[1], code: c };
          run = next && run ? run + 1 : 1;
        } else { if (run) runs.push(run); run = 0; prevShift = null; }
        nights = c === 'N' ? (next && nights ? nights + 1 : 1) : 0;
        out.maxNights = Math.max(out.maxNights, nights);
        const wk = isoWeek({ y: +k.slice(0, 4), m: +k.slice(4, 6), d: +k.slice(6, 8) }).monday;
        weeks[wk] = weeks[wk] || { n: 0, min: 0, work: 0 };
        weeks[wk].n++; weeks[wk].min += codeMinutes(def); if (sp) weeks[wk].work++;
        const mo = k.slice(0, 6);
        months[mo] = months[mo] || { n: 0, nights: 0 };
        months[mo].n++; if (c === 'N') months[mo].nights++;
        prevKey = k;
      }
      if (run) runs.push(run);
      for (const r of runs) { if (r > out.maxRun) { out.maxRun = r; out.runsAtMax = 0; } if (r === out.maxRun) out.runsAtMax++; }
      const ct = contractOf(name);
      if (ct.half) out.half++;
      if (ct.hours) out.h32++;
      for (const w of Object.values(weeks)) if (w.n === 7) {
        out.maxWeekMin = Math.max(out.maxWeekMin, w.min);
        if (ct.half) out.halfMaxDays = Math.max(out.halfMaxDays, w.work);
        if (ct.hours) out.h32MaxWeekMin = Math.max(out.h32MaxWeekMin, w.min);
        if (w.min > 48 * 60) out.weeksOver48++;
      }
      for (const m of Object.values(months)) if (m.n >= 28) out.maxNightsMonth = Math.max(out.maxNightsMonth, m.nights);
    }
    return out;
  }

  // Toute l'équipe un jour donné, regroupée par code dans l'ordre des codes (M, S, N… puis repos…)
  function teamOfDay(plan, key, codes) {
    const map = new Map(codes.map(c => [normCode(c.code), c]));
    const order = codes.map(c => normCode(c.code));
    const groups = new Map();
    const agents = (plan && plan.agents) || {};
    for (const name of Object.keys(agents)) {
      const code = agents[name][key];
      if (!code) continue;
      if (!groups.has(code)) groups.set(code, []);
      groups.get(code).push(name);
    }
    const rank = c => { const i = order.indexOf(c); return i < 0 ? order.length : i; };
    const kindRank = { travail: 0, repos: 1, conge: 2, autre: 3 };
    return [...groups.keys()]
      .map(code => ({ code, def: map.get(code), kind: dayKind(map.get(code)),
        names: groups.get(code).sort((a, b) => a.localeCompare(b, 'fr')) }))
      .sort((a, b) => kindRank[a.kind] - kindRank[b.kind] || rank(a.code) - rank(b.code) || a.code.localeCompare(b.code));
  }

  function icsEscape(s) {
    return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }
  function slug(s) {
    return stripAccents(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'agent';
  }

  const VTIMEZONE = [
    'BEGIN:VTIMEZONE', 'TZID:Europe/Paris',
    'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST',
    'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET',
    'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
    'END:VTIMEZONE',
  ];

  // Un UID stable par jour et par agent : réimporter un planning modifié met à jour
  // les événements au lieu de les dupliquer.
  function buildICS(events, options) {
    const opts = Object.assign({ name: '', now: new Date() }, options);
    const stamp = opts.now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const id = slug(opts.name);
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mes Horaires//FR', 'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH', 'X-WR-CALNAME:Horaires', 'X-WR-TIMEZONE:Europe/Paris', ...VTIMEZONE];
    for (const ev of events) {
      const d = ev.date, def = ev.def;
      lines.push('BEGIN:VEVENT', 'UID:' + dateKey(d) + '-' + id + '@mes-horaires', 'DTSTAMP:' + stamp);
      if (!ev.timed) {
        lines.push('DTSTART;VALUE=DATE:' + dateKey(d), 'DTEND;VALUE=DATE:' + dateKey(nextDay(d)),
          'TRANSP:TRANSPARENT');
      } else {
        const start = def.start.replace(':', ''), end = def.end.replace(':', '');
        const endDate = end <= start ? nextDay(d) : d;
        lines.push('DTSTART;TZID=Europe/Paris:' + dateKey(d) + 'T' + start + '00',
          'DTEND;TZID=Europe/Paris:' + dateKey(endDate) + 'T' + end + '00');
      }
      lines.push('SUMMARY:' + icsEscape(eventTitle(def)));
      if (COLORS[def.color]) lines.push('COLOR:' + COLORS[def.color].css);
      if (opts.alarm && dayKind(def) === 'travail') {
        // rappel la veille à 20 h (4 h avant minuit pour un événement « journée entière »)
        lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape('Demain : ' + (def.label || def.code)),
          'TRIGGER:' + (ev.timed ? '-PT10H' : '-PT4H'), 'END:VALARM');
      }
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.join('\r\n') + '\r\n';
  }

  return { DEFAULT_CODES, COLORS, STAFF_LIMITS, staffAlerts, eventTitle, snapshotOf, diffSnapshot, mergeSnapshot, mergePlan, principalLeave, monthGrid, sameShift, dayKind, codeMinutes, isoWeek, monthHours, monthSummary, frenchHolidays, holidayName, teamOfDay, swapOptions, planStats, contractOf, splitName, parseMatrix, combineResults, bestSheet, GROUPS, groupOf, orderAgents, unmatchedRules, sheetToMatrix, buildEvents, buildICS, normCode, dateKey, slug };
});
