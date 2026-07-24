const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

let mainWindow;
let backendProcess;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    show: false,
    title: '清峰侠Agent'
  });

  const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged;

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../frontend/dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function startBackend() {
  const isWindows = process.platform === 'win32';
  const port = process.env.BACKEND_PORT || 8000;
  const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged;

  try {
    const env = { ...process.env, BACKEND_PORT: port.toString() };
    let backendCmd, backendArgs, backendCwd;

    if (isDev) {
      // 开发模式：用 python 启动源码
      backendCmd = isWindows ? 'python' : 'python3';
      backendArgs = [path.join(__dirname, '..', 'backend', 'main.py')];
      backendCwd = path.join(__dirname, '..');
      env.BACKEND_RELOAD = 'true';
    } else {
      // 生产模式：用打包好的 backend.exe
      const resourcesPath = process.resourcesPath;
      backendCmd = path.join(resourcesPath, 'backend', 'backend.exe');
      backendArgs = [];
      backendCwd = path.join(resourcesPath, 'backend');
      env.BACKEND_RELOAD = 'false';
    }

    console.log(`[Backend] 启动命令: ${backendCmd} ${backendArgs.join(' ')}`);
    console.log(`[Backend] 工作目录: ${backendCwd}`);

    backendProcess = spawn(backendCmd, backendArgs, {
      cwd: backendCwd,
      env: env,
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe']
    });

    backendProcess.stdout.on('data', (data) => {
      console.log(`Backend: ${data.toString()}`);
    });

    backendProcess.stderr.on('data', (data) => {
      console.error(`Backend error: ${data.toString()}`);
    });

    backendProcess.on('close', (code) => {
      console.log(`Backend process exited with code ${code}`);
    });

    backendProcess.on('error', (err) => {
      console.error(`Failed to start backend: ${err.message}`);
    });
  } catch (err) {
    console.error(`Error starting backend: ${err.message}`);
  }
}

function stopBackend() {
  if (backendProcess) {
    try {
      backendProcess.kill();
    } catch (e) {
      console.error(`Error stopping backend: ${e.message}`);
    }
    backendProcess = null;
  }
}

app.whenReady().then(() => {
  startBackend();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  stopBackend();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  stopBackend();
});

ipcMain.handle('get-backend-url', () => {
  const port = process.env.BACKEND_PORT || 8000;
  return `http://localhost:${port}`;
});

ipcMain.handle('get-app-path', () => {
  return app.getAppPath();
});
