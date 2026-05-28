const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage } = require('electron');
const path = require('path');
const chokidar = require('chokidar');
const os = require('os');
const { parseTokens } = require('./parser');
const { loadSettings, saveSettings } = require('./store');

const STATS_PATH = path.join(os.homedir(), '.claude', 'stats-cache.json');

let widgetWindow = null;
let settingsWindow = null;
let tray = null;

function createWidgetWindow(position) {
  widgetWindow = new BrowserWindow({
    width: 220,
    height: 130,
    x: position.x,
    y: position.y,
    frame: false,
    alwaysOnTop: true,
    transparent: true,
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      // Local utility only — no remote content loaded; nodeIntegration intentionally enabled
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  widgetWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  widgetWindow.on('moved', () => {
    const [x, y] = widgetWindow.getPosition();
    saveSettings({ position: { x, y } });
  });

  widgetWindow.on('close', (e) => {
    e.preventDefault();
    widgetWindow.hide();
  });
}

function createSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 200,
    height: 140,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    webPreferences: {
      // Local utility only — no remote content loaded; nodeIntegration intentionally enabled
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  settingsWindow.loadFile(path.join(__dirname, 'renderer', 'settings.html'));
  settingsWindow.on('closed', () => { settingsWindow = null; });
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png'));
  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  tray.setToolTip('Claude Tokens');

  tray.on('click', () => {
    if (!widgetWindow || widgetWindow.isDestroyed()) return;
    if (widgetWindow.isVisible()) {
      widgetWindow.hide();
    } else {
      widgetWindow.show();
    }
  });

  updateTrayMenu();
}

function updateTrayMenu() {
  const menu = Menu.buildFromTemplate([
    { label: 'Show Widget', click: () => {
      if (widgetWindow && !widgetWindow.isDestroyed()) widgetWindow.show();
    }},
    { label: 'Settings', click: () => createSettingsWindow() },
    { type: 'separator' },
    { label: 'Quit', click: () => { app.quit(); } }
  ]);
  tray.setContextMenu(menu);
}

function pushUpdate() {
  if (!widgetWindow || widgetWindow.isDestroyed()) return;
  if (!tray) return;
  const { daily, weekly } = parseTokens();
  const { dailyLimit, weeklyLimit } = loadSettings();

  const pct = daily !== null ? Math.min(100, Math.round((daily / dailyLimit) * 100)) : 0;
  tray.setToolTip(`Claude Tokens — Today: ${pct}%`);

  widgetWindow.webContents.send('tokens:update', {
    daily,
    weekly,
    limits: { dailyLimit, weeklyLimit }
  });
}

app.whenReady().then(() => {
  const settings = loadSettings();
  createWidgetWindow(settings.position);
  createTray();

  // Initial data push after renderer loads
  widgetWindow.webContents.on('did-finish-load', () => pushUpdate());

  // File watcher for real-time updates
  const watcher = chokidar.watch(STATS_PATH, { persistent: true, ignoreInitial: true });
  watcher.on('change', () => pushUpdate());
  watcher.on('add', () => pushUpdate());

  // Fallback poll every 60 seconds
  const pollInterval = setInterval(pushUpdate, 60_000);

  app.on('will-quit', () => {
    watcher.close();
    clearInterval(pollInterval);
  });
});

app.on('window-all-closed', (e) => e.preventDefault());

// IPC handlers
ipcMain.on('window:hide', () => {
  if (widgetWindow && !widgetWindow.isDestroyed()) widgetWindow.hide();
});

ipcMain.on('settings:open', () => createSettingsWindow());

ipcMain.on('settings:get', (e) => {
  const settings = loadSettings();
  e.sender.send('settings:load', settings);
  // Removed: pushUpdate() — settings window only needs settings:load reply
});

ipcMain.on('settings:save', (_e, updates) => {
  saveSettings(updates);
  pushUpdate();
  if (settingsWindow && !settingsWindow.isDestroyed()) settingsWindow.close();
});
