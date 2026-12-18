const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const fs = require('fs');
const QRCode = require('qrcode');

const HUB_URL = 'https://rmunexus.xyz';

const QR_OPTIONS = {
  errorCorrectionLevel: 'M',
  margin: 2,
  width: 640,
  color: {
    dark: '#0b1220',
    light: '#ffffff',
  },
};

const isSmokeTest = process.argv.includes('--smoke-test');

function createWindow() {
  const window = new BrowserWindow({
    width: 480,
    height: 768,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    autoHideMenuBar: true,
    show: !isSmokeTest,
    title: 'Simple qrGen',
    backgroundColor: '#0b1220',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => event.preventDefault());

  window.loadFile(path.join(__dirname, '..', 'src', 'index.html'));

  if (isSmokeTest) {
    window.webContents.once('did-finish-load', () => runSmokeTest(window));
    window.webContents.once('did-fail-load', (_event, code, description) => {
      console.error('SMOKE_FAIL', code, description);
      app.exit(1);
    });
  }

  return window;
}

async function runSmokeTest(window) {
  try {
    const dataUrl = await window.webContents.executeJavaScript(
      'window.qrgen.generate("https://example.com")'
    );
    if (!String(dataUrl).startsWith('data:image/png')) {
      throw new Error('QR generation did not return a PNG image.');
    }

    // Exercise the save pipeline against a temp folder, never the real Desktop.
    const smokeDir = path.join(app.getPath('temp'), 'qrgen-smoke');
    fs.mkdirSync(smokeDir, { recursive: true });
    app.setPath('desktop', smokeDir);

    const saved = await saveQrToDesktop('https://example.com');
    if (!fs.existsSync(saved)) {
      throw new Error('QR file was not written.');
    }
    fs.rmSync(smokeDir, { recursive: true, force: true });

    console.log('SMOKE_OK');
    app.quit();
  } catch (error) {
    console.error('SMOKE_FAIL', error);
    app.exit(1);
  }
}

function baseNameFor(text) {
  let base = 'qr-code';
  try {
    const url = new URL(text);
    base = url.hostname.replace(/^www\./, '') || base;
  } catch {
    base = text.slice(0, 40);
  }

  return (
    base
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'qr-code'
  );
}

function stampedFileName(text) {
  const stamp = new Date()
    .toISOString()
    .slice(0, 19)
    .replace(/[T:]/g, '-');

  return `qrgen-${baseNameFor(text)}-${stamp}.png`;
}

async function writeQrPng(text, filePath) {
  const png = await QRCode.toBuffer(text.trim(), { ...QR_OPTIONS, type: 'png' });
  fs.writeFileSync(filePath, png);
  return filePath;
}

ipcMain.handle('qr:generate', async (_event, text) => {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Nothing to encode.');
  }
  return QRCode.toDataURL(text.trim(), QR_OPTIONS);
});

async function saveQrToDesktop(text) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Nothing to save.');
  }

  const desktop = app.getPath('desktop');
  const baseName = stampedFileName(text).replace(/\.png$/, '');

  let filePath = path.join(desktop, `${baseName}.png`);
  let attempt = 1;
  while (fs.existsSync(filePath)) {
    filePath = path.join(desktop, `${baseName}-${attempt}.png`);
    attempt += 1;
  }

  return writeQrPng(text, filePath);
}

ipcMain.handle('qr:save-desktop', (_event, text) => saveQrToDesktop(text));

ipcMain.handle('qr:save', async (event, text) => {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Nothing to save.');
  }

  const window = BrowserWindow.fromWebContents(event.sender);
  const { canceled, filePath } = await dialog.showSaveDialog(window, {
    title: 'Save QR code',
    defaultPath: path.join(app.getPath('desktop'), `qrgen-${baseNameFor(text)}.png`),
    filters: [{ name: 'PNG image', extensions: ['png'] }],
  });

  if (canceled || !filePath) {
    return null;
  }

  const target = filePath.toLowerCase().endsWith('.png') ? filePath : `${filePath}.png`;
  return writeQrPng(text, target);
});

ipcMain.handle('app:open-hub', () => shell.openExternal(HUB_URL));

function setupAutoUpdater() {
  // Only installed builds can update themselves; skip in dev and smoke tests.
  if (!app.isPackaged || isSmokeTest) {
    return;
  }

  autoUpdater.on('update-downloaded', async (info) => {
    const window = BrowserWindow.getAllWindows()[0];
    const { response } = await dialog.showMessageBox(window, {
      type: 'info',
      title: 'Update ready',
      message: `Simple qrGen ${info.version} has been downloaded.`,
      detail:
        'Restart now to install the update, or it will be applied the next time you open the app.',
      buttons: ['Restart now', 'Later'],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) {
      autoUpdater.quitAndInstall();
    }
  });

  autoUpdater.on('error', (error) => {
    console.error('Update check failed:', error.message);
  });

  autoUpdater.checkForUpdates().catch(() => {
    // No release published yet, offline, etc. - the app keeps working.
  });
}

app.whenReady().then(() => {
  createWindow();
  setupAutoUpdater();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
