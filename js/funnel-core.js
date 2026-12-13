/* Arithmetic and local tabular input. Empty cells stay distinct from measured zeroes. */
(function (root) {
  'use strict';
  const stages = ['impressions', 'clicks', 'lpv', 'atc', 'purchases'];
  const keys = ['spend', ...stages, 'revenue'];
  const columns = ['label', ...keys];
  const known = Number.isFinite;
  const ratio = (x, y) => known(x) && y > 0 ? x / y : null;
  const relative = (a, b) => a > 0 && known(b) ? (b - a) / a : null;
  function fail(code, line, field) {
    throw Object.assign(new Error(code), {code, line, field});
  }
  function parseValue(value, key, line) {
    let s = String(value ?? '').trim().replace(/[\u00A0\u202F]/g, ' ');
    if (!s) return null;
    const money = key === 'spend' || key === 'revenue';
    if (money) s = s.replace(/^€\s*|\s*€$/g, '');
    // Grouped thousands use spaces. A point or comma always denotes decimals.
    if (!/^(?:\d+|\d{1,3}(?: \d{3})+)([.,]\d+)?$/.test(s)) fail('number', line, key);
    const n = Number(s.replaceAll(' ', '').replace(',', '.'));
    if (!money && (!Number.isInteger(n) || /[.,]\d{3,}$/.test(s))) fail('count', line, key);
    if (money && /[.,]\d{3,}$/.test(s)) fail('currency', line, key);
    if (n > 1e12) fail('limit', line, key);
    return n;
  }

  function analyse(row) {
    const costs = {}, rises = [];
    let last;
    for (const key of stages) {
      costs[key] = ratio(row.spend, row[key]);
      if (key === 'impressions' && known(costs[key])) costs[key] *= 1000;
      if (!known(row[key])) continue;
      if (last && row[key] > row[last]) rises.push([last, key]);
      last = key;
    }
    return {
      costs, rises, cpa:costs.purchases, cvr:ratio(row.purchases,row.clicks),
      roas:ratio(row.revenue,row.spend), basket:ratio(row.revenue,row.purchases)
    };
  }

  // CPA = first unit cost divided by the product of successive passage rates.
  // The log ratios add exactly. Their common multiplier expresses each in EUR.
  function compare(a, b) {
    const left = analyse(a), right = analyse(b);
    const common = stages.filter(k => known(a[k]) && known(b[k]));
    const oneSided = stages.filter(k => known(a[k]) !== known(b[k]));
    const rates = [];
    const scope = !stages.some(k => known(b[k])) ? stages.filter(k => known(a[k]))
      : !stages.some(k => known(a[k])) ? stages.filter(k => known(b[k])) : common;
    for (let i = 1; i < scope.length; i++) {
      const from = scope[i-1], to = scope[i];
      rates.push({from, to, a:ratio(a[to],a[from]), b:ratio(b[to],b[from])});
    }
    const result = {left,right,common,oneSided,rates,parts:[],delta:null};
    if (!known(left.cpa) || !known(right.cpa)) return result;
    result.delta = right.cpa - left.cpa;
    if (common.length < 2 || !(left.cpa > 0 && right.cpa > 0) || left.rises.length || right.rises.length) return result;
    const first = common[0];
    const distance = result.delta / left.cpa;
    const scale = distance === 0 ? left.cpa : Math.abs(distance) < 0.01
      ? result.delta / Math.log1p(distance) : result.delta / Math.log(right.cpa / left.cpa);
    const add = (from, to, x, y, sign) => {
      const value = sign * scale * Math.log(y / x);
      result.parts.push({from, to, a:x, b:y, value:Math.abs(value)<1e-12 ? 0 : value});
    };
    add('spend', first, left.costs[first], right.costs[first], 1);
    for (const r of rates) add(r.from, r.to, r.a, r.b, -1);
    return result;
  }

  const aliases = new Map(Object.entries({
    label:'label',libelle:'label',name:'label',nom:'label',periode:'label',period:'label',campaign:'label',campagne:'label',
    depenses:'spend',depense:'spend',spend:'spend',media_spend:'spend',amount_spent:'spend',montant_depense:'spend',
    impressions:'impressions',clicks:'clicks',clics:'clicks',clics_lien:'clicks',clics_sur_un_lien:'clicks',link_clicks:'clicks',
    lpv:'lpv',landing_page_views:'lpv',vues_de_page_de_destination:'lpv',
    atc:'atc',adds_to_cart:'atc',add_to_cart:'atc',ajouts_au_panier:'atc',
    achats:'purchases',purchases:'purchases',revenue:'revenue',ca:'revenue',ca_attribue:'revenue',chiffre_d_affaires:'revenue'
  }));
  function keyOf(name) {
    const key = name.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
      .replace(/[^a-z0-9]+/g,'_').replace(/_+$/,'').replace(/_eur$/,'');
    return aliases.get(key);
  }

  // A row is one named aggregate. Quoted cells may contain delimiters and escaped quotes.
  function split(line, delim, lineNo) {
    let text = '', quoted = false, closed = false;
    const cells = [];
    for (let i=0; i<line.length; i++) {
      const c = line[i];
      if (quoted) {
        if (c!=='"') text += c;
        else if (line[i+1]==='"') {text += '"'; i++;}
        else {quoted = false; closed = true;}
      } else if (c === delim) {
        cells.push(text.trim()); text = ''; closed = false;
      } else if (closed) {
        if (c.trim()) fail('columns', lineNo);
      } else if (c === '"') {
        if (text.trim()) fail('columns', lineNo);
        quoted = true;
      } else text += c;
    }
    if (quoted) fail('columns',lineNo);
    cells.push(text.trim());
    return cells;
  }

  function readTable(text) {
    if (text.length > 2*1024*1024) fail('size');
    const lines = text.replace(/^\uFEFF/,'').split(/\r\n?|\n/);
    const head = lines.shift() || '';
    const delim = head.includes('\t') ? '\t' : head.includes(';') ? ';' : ',';
    const headers = split(head,delim,1).map(keyOf);
    if (headers.includes(undefined) || new Set(headers).size !== headers.length ||
        !headers.includes('spend') || !headers.includes('purchases')) fail('header');
    const rows = [];
    for (const [i, line] of lines.entries()) {
      if (!line.trim()) continue;
      if (rows.length >= 5000) fail('size');
      const cells = split(line,delim,i+2);
      if (cells.length !== headers.length) fail('columns',i+2);
      const raw = Object.fromEntries(headers.map((key,j) => [key,cells[j]]));
      if ((raw.label || '').length > 64 || /[\u0000-\u001f\u007f]/.test(raw.label || '')) fail('label',i+2);
      const row = {label:raw.label || ''};
      for (const key of keys) row[key] = parseValue(raw[key],key,i+2);
      if (!keys.some(k => known(row[k]))) fail('empty',i+2);
      rows.push(row);
    }
    if (!rows.length) fail('empty');
    return rows;
  }
  const api = {keys, columns, stages, parseValue, analyse, compare, readTable, relative, ratio};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FunnelCore = api;
})(typeof window !== 'undefined' ? window : null);
