const fs = require('fs');
const path = require('path');
const os = require('os');

const DEFAULT_STATS_PATH = path.join(os.homedir(), '.claude', 'stats-cache.json');

function getDateString(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() - offsetDays);
  return d.toISOString().slice(0, 10);
}

function parseTokens(filePath = DEFAULT_STATS_PATH) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(raw);
    const entries = data.dailyModelTokens || [];

    const today = getDateString(0);
    const lastSevenDays = new Set(
      Array.from({ length: 7 }, (_, i) => getDateString(i))
    );

    let daily = 0;
    let weekly = 0;

    for (const entry of entries) {
      const tokens = Object.values(entry.tokensByModel || {}).reduce((a, b) => a + b, 0);
      if (entry.date === today) daily += tokens;
      if (lastSevenDays.has(entry.date)) weekly += tokens;
    }

    return { daily, weekly };
  } catch {
    return { daily: null, weekly: null };
  }
}

module.exports = { parseTokens };
