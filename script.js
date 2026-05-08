// Market data (hourly USD)
const MARKET = {
  motion2d:   { junior: [15,30], mid: [30,55], senior: [55,90],  specialist: [80,140] },
  motion3d:   { junior: [20,40], mid: [40,75], senior: [70,120], specialist: [100,180] },
  product:    { junior: [20,40], mid: [45,80], senior: [75,130], specialist: [110,200] },
  ads:        { junior: [15,30], mid: [30,55], senior: [50,85],  specialist: [70,120] },
  explainer:  { junior: [18,35], mid: [35,65], senior: [60,100], specialist: [90,150] },
  vfx:        { junior: [25,45], mid: [50,85], senior: [80,140], specialist: [120,220] },
};

// Market multipliers
const MARKET_MULT = { local: 0.65, eu: 1.0, us: 1.25, crypto: 1.15 };

// Urgency labels & multipliers
const URGENCY = [
  { label: 'Normal',  mult: 1.00 },
  { label: 'Soon',    mult: 1.15 },
  { label: 'Urgent',  mult: 1.30 },
  { label: 'ASAP',    mult: 1.50 },
];

// Clarity labels & multipliers (lower clarity = higher rate)
const CLARITY = [
  { label: 'Chaotic', mult: 1.25 },
  { label: 'Vague',   mult: 1.15 },
  { label: 'Okay',    mult: 1.00 },
  { label: 'Clear',   mult: 0.95 },
];

// Revision labels & multipliers
const REVISIONS = [
  { label: '0–1',  mult: 0.95 },
  { label: '2–3',  mult: 1.10 },
  { label: '4–6',  mult: 1.20 },
  { label: '7+',   mult: 1.35 },
];

const MARKET_LABELS = { local: 'Local', eu: 'EU', us: 'US / Global', crypto: 'Crypto / Web3' };

// State
let state = {
  specialty: 'motion3d',
  level: 'mid',
  market: 'eu',
  hours: 40,
  urgency: 1,
  clarity: 2,
  revisions: 1,
  calls: false,
  sources: false,
  buyout: false,
};

function calculate() {
  const base = MARKET[state.specialty][state.level];
  const mMult = MARKET_MULT[state.market];
  const low  = base[0] * mMult;
  const high = base[1] * mMult;

  // Fair rate = midpoint with adjustments
  let fair = (low + high) / 2;
  fair *= URGENCY[state.urgency].mult;
  fair *= CLARITY[state.clarity].mult;
  fair *= REVISIONS[state.revisions].mult;
  if (state.calls)   fair *= 1.12;
  if (state.sources) fair *= 1.12;
  if (state.buyout)  fair *= 1.18;

  const min  = Math.round(Math.max(low,  fair * 0.80));
  const push = Math.round(fair * 1.22);
  fair = Math.round(fair);

  const total = fair * state.hours;
  const barWidth = Math.round(((fair - low) / (high * URGENCY[state.urgency].mult * 1.5 - low)) * 100);

  return { low: Math.round(low), high: Math.round(high), min, fair, push, total, barWidth: Math.min(90, Math.max(10, barWidth)) };
}

function getVerdict(fair, low, high) {
  if (fair <= low * 1.05) return { cls: 'low',  text: "Don't undersell — you're at the floor" };
  if (fair >= high * 0.95) return { cls: 'high', text: 'Premium rate — make sure portfolio backs it' };
  return { cls: 'good', text: 'Fair rate for this type of project' };
}

function getSpecialtyLabel() {
  const map = { motion2d:'2D Motion', motion3d:'3D Motion', product:'Product Anim', ads:'Social Ads', explainer:'Explainer', vfx:'VFX' };
  return map[state.specialty];
}

function getLevelLabel() {
  return state.level.charAt(0).toUpperCase() + state.level.slice(1);
}

function fmt(n) { return '$' + n.toLocaleString(); }

function render() {
  const r = calculate();

  document.getElementById('market-low').textContent  = fmt(r.low);
  document.getElementById('market-high').textContent = fmt(r.high);
  document.getElementById('bar-fill').style.width    = r.barWidth + '%';
  document.getElementById('market-desc').textContent = `${getSpecialtyLabel()} · ${getLevelLabel()} · ${MARKET_LABELS[state.market]}`;

  document.getElementById('rate-min').textContent  = fmt(r.min);
  document.getElementById('rate-fair').textContent = fmt(r.fair);
  document.getElementById('rate-push').textContent = fmt(r.push);

  document.getElementById('total-value').textContent = fmt(r.total);
  document.getElementById('total-hours').textContent  = `${state.hours}h × ${fmt(r.fair)}`;

  const v = getVerdict(r.fair, r.low, r.high);
  const vEl = document.getElementById('verdict');
  vEl.className = 'verdict ' + v.cls;
  document.getElementById('verdict-text').textContent = v.text;

  // Slider badges
  document.getElementById('hours-val').textContent    = state.hours + 'h';
  document.getElementById('urgency-val').textContent  = URGENCY[state.urgency].label;
  document.getElementById('clarity-val').textContent  = CLARITY[state.clarity].label;
  document.getElementById('revisions-val').textContent = REVISIONS[state.revisions].label;
}

// Event listeners
document.getElementById('specialty').addEventListener('change', e => { state.specialty = e.target.value; render(); });
document.getElementById('level').addEventListener('change', e => { state.level = e.target.value; render(); });

document.querySelectorAll('.radio-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#market .radio-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.market = btn.dataset.value;
    render();
  });
});

['hours','urgency','clarity','revisions'].forEach(id => {
  document.getElementById(id).addEventListener('input', e => {
    state[id] = Number(e.target.value);
    render();
  });
});

['calls','sources','buyout'].forEach(key => {
  document.getElementById('toggle-' + key).addEventListener('click', function() {
    state[key] = !state[key];
    this.dataset.active = String(state[key]);
    render();
  });
});

// Theme toggle
(function(){
  const t = document.querySelector('[data-theme-toggle]');
  const r = document.documentElement;
  t && t.addEventListener('click', () => {
    const d = r.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    r.setAttribute('data-theme', d);
    t.innerHTML = d === 'dark'
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>';
  });
})();

// Init
render();