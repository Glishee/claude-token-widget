const path = require('path');
const fs = require('fs');
const os = require('os');
const { parseTokens } = require('./parser');

describe('parseTokens', () => {
  let tmpFile;

  beforeEach(() => {
    tmpFile = path.join(os.tmpdir(), `stats-test-${Date.now()}.json`);
  });

  afterEach(() => {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  });

  test('returns daily total for today', () => {
    const today = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(tmpFile, JSON.stringify({
      dailyModelTokens: [
        { date: today, tokensByModel: { 'claude-sonnet-4-6': 500000, 'claude-haiku': 3000 } }
      ]
    }));
    const result = parseTokens(tmpFile);
    expect(result.daily).toBe(503000);
  });

  test('returns weekly total summing last 7 days', () => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d.toISOString().slice(0, 10));
    }
    const entries = days.map(date => ({
      date,
      tokensByModel: { 'claude-sonnet-4-6': 100000 }
    }));
    // Add an 8th day that should NOT be included
    const old = new Date();
    old.setDate(old.getDate() - 8);
    entries.push({ date: old.toISOString().slice(0, 10), tokensByModel: { 'claude-sonnet-4-6': 999999 } });

    fs.writeFileSync(tmpFile, JSON.stringify({ dailyModelTokens: entries }));
    const result = parseTokens(tmpFile);
    expect(result.weekly).toBe(700000);
  });

  test('returns null values when file is missing', () => {
    const result = parseTokens('/nonexistent/path/stats.json');
    expect(result).toEqual({ daily: null, weekly: null });
  });

  test('returns null values when file is malformed JSON', () => {
    fs.writeFileSync(tmpFile, 'not valid json');
    const result = parseTokens(tmpFile);
    expect(result).toEqual({ daily: null, weekly: null });
  });

  test('returns 0 for daily when no entry matches today', () => {
    fs.writeFileSync(tmpFile, JSON.stringify({
      dailyModelTokens: [
        { date: '2020-01-01', tokensByModel: { 'claude-sonnet-4-6': 500000 } }
      ]
    }));
    const result = parseTokens(tmpFile);
    expect(result.daily).toBe(0);
  });
});
