const { ipcRenderer } = require('electron');

function formatTokens(n) {
  if (n === null || n === undefined) return '--';
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return Math.round(n / 1_000) + 'K';
  return String(n);
}

function barClass(pct) {
  if (pct >= 90) return 'danger';
  if (pct >= 70) return 'warn';
  return '';
}

function updateMetric(valId, pctId, barId, value, limit) {
  const valEl = document.getElementById(valId);
  const pctEl = document.getElementById(pctId);
  const barEl = document.getElementById(barId);

  if (value === null) {
    valEl.textContent = '--';
    pctEl.textContent = '';
    barEl.style.width = '0%';
    barEl.className = 'bar-fill';
    return;
  }

  const pct = Math.min(100, Math.round((value / limit) * 100));
  valEl.textContent = `${formatTokens(value)} / ${formatTokens(limit)}`;
  pctEl.textContent = ` ${pct}%`;
  barEl.style.width = `${pct}%`;
  barEl.className = `bar-fill ${barClass(pct)}`;
}

ipcRenderer.on('tokens:update', (_e, { daily, weekly, limits }) => {
  updateMetric('daily-val', 'daily-pct', 'daily-bar', daily, limits.dailyLimit);
  updateMetric('weekly-val', 'weekly-pct', 'weekly-bar', weekly, limits.weeklyLimit);
});

document.getElementById('btn-hide').addEventListener('click', () => {
  ipcRenderer.send('window:hide');
});

document.getElementById('btn-settings').addEventListener('click', () => {
  ipcRenderer.send('settings:open');
});

// Request initial data on load
ipcRenderer.send('settings:get');
