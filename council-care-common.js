/* Helpers for council-care-spend-clients.html (Figure 1), from the council-care-funding figures: tooltip, year axis,
   hover columns, notes and fullscreen. Builds on shared/dom.js and shared/chart-core.js,
   which stay unmodified copies of the CGD layer. Exposes window.CCFig. */
(() => {
  'use strict';
  const { element, svgEl } = window.CGDDom;

  const nf0 = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fmt = {
    int: v => nf0.format(v),
    pct1: v => nf1.format(v) + '%',
    bn: v => '£' + nf1.format(v) + 'bn',
    k: v => nf0.format(Math.round(v / 1000)) + 'k',
    signedPct: v => (v > 0 ? '+' : v < 0 ? '−' : '') + nf1.format(Math.abs(v)) + '%'
  };

  /* Tooltip: one per figure, positioned inside the viewport, Escape and scroll close it. */
  const tooltip = document.getElementById('tooltip');
  function showTip(children, x, y) {
    const host = document.fullscreenElement || document.getElementById('vizRoot');
    if (tooltip.parentNode !== host) host.append(tooltip);
    tooltip.replaceChildren(...children);
    tooltip.hidden = false;
    const pad = 8, box = tooltip.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    let l = x + 14, t = y + 14;
    if (l + box.width > vw - pad) l = x - box.width - 14;
    if (t + box.height > vh - pad) t = y - box.height - 14;
    tooltip.style.left = Math.max(pad, Math.min(l, vw - box.width - pad)) + 'px';
    tooltip.style.top = Math.max(pad, Math.min(t, vh - box.height - pad)) + 'px';
  }
  function hideTip() {
    tooltip.hidden = true;
    document.querySelectorAll('.col.active').forEach(c => c.classList.remove('active'));
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });
  document.addEventListener('scroll', hideTip, true);

  /* Tooltip body: a heading and label/value rows. */
  function tipBody(title, rows) {
    const grid = element('div', { className: 'tooltip-grid' });
    rows.forEach(([k, v]) => grid.append(element('span', { text: k }), element('b', { text: v })));
    return [element('strong', { text: title }), grid];
  }

  /* Wire a mark (an SVG <g>) to the tooltip: hover, tap, keyboard focus. */
  function bindTip(g, content) {
    const on = (x, y) => { hideTip(); g.classList.add('active'); showTip(content(), x, y); };
    g.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') on(e.clientX, e.clientY); });
    g.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && !tooltip.hidden) showTip(content(), e.clientX, e.clientY); });
    g.addEventListener('pointerleave', hideTip);
    g.addEventListener('click', e => { const b = g.getBoundingClientRect(); on(e.clientX || b.left + b.width / 2, e.clientY || b.top + 30); });
    g.addEventListener('focus', () => { const b = g.getBoundingClientRect(); on(b.left + b.width / 2, b.top + 30); });
    g.addEventListener('blur', hideTip);
  }

  /* Year labels under a time axis. On narrow plots every other year is labelled,
     counting back from the latest year so it is always shown and spacing stays even. */
  function yearAxis(svg, years, cx, y, step) {
    const short = step < 46;
    const every = step < 30 ? 2 : 1;
    years.forEach((fy, i) => {
      if ((years.length - 1 - i) % every) return;
      const t = svgEl('text', { class: 'year-label', x: cx(i), y, 'text-anchor': 'middle' });
      t.textContent = short ? fy.slice(2) : fy;
      svg.append(t);
    });
  }

  /* Horizontal grid and tick labels on the left. */
  function yGrid(svg, ticks, yy, x1, x2, label) {
    const g = svgEl('g', { class: 'axis' });
    ticks.forEach(t => {
      g.append(svgEl('line', { class: 'grid-line', x1, y1: yy(t), x2, y2: yy(t) }));
      const l = svgEl('text', { x: x1 - 5, y: yy(t) + 3.5, 'text-anchor': 'end', class: 'small-text' });
      l.textContent = label(t);
      g.append(l);
    });
    svg.append(g);
  }

  /* One transparent column per year that carries the tooltip; drawn first so marks sit on top. */
  function hoverColumns(svg, rows, { x0, step, top, height, aria, content }) {
    rows.forEach((d, i) => {
      const g = svgEl('g', { class: 'col', tabindex: '0', role: 'listitem', 'aria-label': aria(d) });
      g.append(svgEl('rect', { class: 'hit', x: x0 + i * step, y: top, width: step, height }));
      bindTip(g, () => content(d));
      svg.append(g);
    });
  }

  /* Notes: ONE paragraph, opening with the source, rebuilt with replaceChildren. */
  function renderNotes(parts) {
    const nodes = parts.map(p => Array.isArray(p)
      ? element('a', { text: p[0], attributes: { href: p[1], target: '_blank', rel: 'noopener' } })
      : p);
    document.getElementById('notes').replaceChildren(...nodes);
  }

  function wireFullscreen() {
    document.getElementById('fullscreenBtn').addEventListener('click', () => {
      const r = document.getElementById('vizRoot');
      if (document.fullscreenElement === r) document.exitFullscreen(); else r.requestFullscreen?.();
    });
  }

  const SOURCES = {
    ro: ['MHCLG revenue outturn', 'https://www.gov.uk/government/collections/local-authority-revenue-expenditure-and-financing'],
    fin: ['DHSC adult social care finance report', 'https://www.gov.uk/government/statistics/adult-social-care-finance-report-england-2024-to-2025'],
    act: ['DHSC adult social care activity report', 'https://www.gov.uk/government/statistics/adult-social-care-activity-report-england-2024-to-2025'],
    ascfr: ['NHS England adult social care activity and finance report', 'https://digital.nhs.uk/data-and-information/publications/statistical/adult-social-care-activity-and-finance-report'],
    ons: ['ONS estimates of self-funding care home residents', 'https://www.ons.gov.uk/peoplepopulationandcommunity/healthandsocialcare/socialcare/datasets/carehomesandestimatingtheselffundingpopulationengland']
  };

  window.CCFig = { fmt, tipBody, bindTip, showTip, hideTip, yearAxis, yGrid, hoverColumns, renderNotes, wireFullscreen, SOURCES };
})();
