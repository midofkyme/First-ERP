const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');

// --- إضافة لإعادة التحميل التلقائي في وضع التطوير ---
try {
  require('electron-reloader')(module);
} catch (_) {}
// ----------------------------------------------------

let mainWindow;

// --- منع تشغيل أكثر من نسخة واحدة من التطبيق ---
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  // إذا لم يتم الحصول على القفل، فهذا يعني أن هناك نسخة أخرى تعمل بالفعل.
  // لذا، قم بإغلاق هذه النسخة الجديدة فوراً.
  app.quit();
} else {
  // إذا تم الحصول على القفل، فهذه هي النسخة الأساسية.
  // استمع لحدث محاولة تشغيل نسخة ثانية.
  app.on('second-instance', (event, commandLine, workingDirectory) => {
    // عندما يحاول شخص ما تشغيل نسخة ثانية، قم بتركيز نافذتنا الرئيسية.
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  // دالة لإنشاء النوافذ
  const createWindow = () => {
    // 1. إنشاء نافذة شاشة البداية
    const splash = new BrowserWindow({
      width: 600,
      height: 400,
      transparent: true,
      frame: false,
      alwaysOnTop: true
    });
    splash.loadFile('splash.html');

    // 2. إنشاء نافذة التطبيق الرئيسية في الخلفية
    mainWindow = new BrowserWindow({
      show: false,
      icon: path.join(__dirname, 'build/icon.ico'),
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        nodeIntegration: false,
        contextIsolation: true,
      }
    });

    mainWindow.loadFile('index.html');
    mainWindow.setMenu(null);
    // mainWindow.webContents.openDevTools();

    // 3. عندما تكون النافذة الرئيسية جاهزة للعرض، وبعد مرور وقت معين...
    const MINIMUM_SPLASH_TIME = 3000; // 3 ثواني

    const readyToShowPromise = new Promise(resolve => mainWindow.once('ready-to-show', resolve));
    const minimumTimePromise = new Promise(resolve => setTimeout(resolve, MINIMUM_SPLASH_TIME));

    Promise.all([readyToShowPromise, minimumTimePromise]).then(() => {
      splash.destroy();
      mainWindow.maximize();
      mainWindow.show();
    });
  };

  // هذه الدالة سيتم استدعاؤها عندما يكون Electron جاهزاً.
  app.whenReady().then(() => {
    // بعد أن يصبح التطبيق جاهزاً، تحقق من وجود تحديثات
    autoUpdater.checkForUpdatesAndNotify();

    createWindow();

    app.on('activate', function () {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  // الخروج من التطبيق عند إغلاق جميع النوافذ (باستثناء macOS).
  app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') app.quit();
  });
}