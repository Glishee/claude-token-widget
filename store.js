const fs = require('fs');
const path = require('path');
const os = require('os');

const STORE_PATH = process.env.STORE_PATH_OVERRIDE ||
  path.join(os.homedir(), '.claude-token-widget.json');

const DEFAULTS = {
  dailyLimit: 1000000,
  weeklyLimit: 7000000,
  position: { x: 1700, y: 20 }
};

function loadSettings() {
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULTS };
  }
}

function saveSettings(updates) {
  const current = loadSettings();
  const updated = { ...current, ...updates };
  fs.writeFileSync(STORE_PATH, JSON.stringify(updated, null, 2), 'utf8');
  return updated;
}

module.exports = { loadSettings, saveSettings };
