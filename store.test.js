const fs = require('fs');
const path = require('path');
const os = require('os');

// Point store at a temp file for testing
const TEST_STORE_PATH = path.join(os.tmpdir(), `.claude-token-widget-test-${Date.now()}.json`);
process.env.STORE_PATH_OVERRIDE = TEST_STORE_PATH;

const { loadSettings, saveSettings } = require('./store');

afterEach(() => {
  if (fs.existsSync(TEST_STORE_PATH)) fs.unlinkSync(TEST_STORE_PATH);
});

test('loadSettings returns defaults when file missing', () => {
  const s = loadSettings();
  expect(s.dailyLimit).toBe(1000000);
  expect(s.weeklyLimit).toBe(7000000);
  expect(s.position).toEqual({ x: 1700, y: 20 });
});

test('saveSettings writes and returns merged settings', () => {
  const saved = saveSettings({ dailyLimit: 2000000 });
  expect(saved.dailyLimit).toBe(2000000);
  expect(saved.weeklyLimit).toBe(7000000); // default preserved
});

test('loadSettings reads back what was saved', () => {
  saveSettings({ dailyLimit: 500000, weeklyLimit: 3000000 });
  const s = loadSettings();
  expect(s.dailyLimit).toBe(500000);
  expect(s.weeklyLimit).toBe(3000000);
});

test('saveSettings preserves position when updating limits', () => {
  saveSettings({ position: { x: 100, y: 200 } });
  saveSettings({ dailyLimit: 999 });
  const s = loadSettings();
  expect(s.position).toEqual({ x: 100, y: 200 });
});
