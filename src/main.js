import { app, BrowserWindow, utilityProcess } from "electron";
import path from "node:path";
import fs from "node:fs";
import started from "electron-squirrel-startup";

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

// --- STARTUP LOGGING ---
const logDir = app.getPath("userData");
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
const startupLog = path.join(logDir, "startup-debug.log");
const log = (msg) => {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  fs.appendFileSync(startupLog, line);
  console.log(msg);
};

log("--- APP STARTUP ---");

let serverProcess = null;
let mainWindow = null;

// --- SINGLE INSTANCE LOCK ---
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  log("Another instance is running. Quitting.");
  app.quit();
} else {
  app.on("second-instance", () => {
    log("Second instance detected, focusing main window.");
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  const startBackend = () => {
    if (serverProcess) return;
    try {
      // In production (not asar), it's in resources/app/src/server/index.js
      const serverPath = path.resolve(app.getAppPath(), "src/server/index.js");
      log(`Attempting to start backend at: ${serverPath}`);

      if (!fs.existsSync(serverPath)) {
        log(`ERROR: Server script NOT FOUND at: ${serverPath}`);
        return;
      }

      // Use utilityProcess.fork with piped stdio to capture logs
      const backendLogFile = path.join(logDir, "backend-out.log");
      const backendErrorLogFile = path.join(logDir, "backend-err.log");

      serverProcess = utilityProcess.fork(serverPath, [], {
        env: {
          ...process.env,
          NODE_ENV: app.isPackaged ? "production" : "development",
          PORT: "3500",
        },
        stdio: ["ignore", "pipe", "pipe"],
      });

      serverProcess.stdout.on("data", (data) => {
        fs.appendFileSync(backendLogFile, data.toString());
      });

      serverProcess.stderr.on("data", (data) => {
        fs.appendFileSync(backendErrorLogFile, data.toString());
      });

      serverProcess.on("spawn", () => {
        log("Backend process SPAWNED successfully.");
        fs.appendFileSync(
          backendLogFile,
          `--- RESTART ${new Date().toISOString()} ---\n`,
        );
      });

      serverProcess.on("exit", (code) => {
        const exitMsg = `Backend Process Exited with code: ${code}`;
        log(exitMsg);
        fs.appendFileSync(backendErrorLogFile, `${exitMsg}\n`);
        serverProcess = null;
      });
    } catch (err) {
      log(`CRITICAL error during backend start: ${err.message}`);
    }
  };

  const createWindow = async () => {
    log("Creating main window.");
    mainWindow = new BrowserWindow({
      height: 1440,
      width: 2560,
      minWidth: 600,
      minHeight: 200,
      center: true,
      resizable: true,
      show: false, // Create hidden to prevent flicker while maximizing
      webPreferences: {
        preload: path.join(__dirname, "preload.js"),
        nodeIntegration: true,
        contextIsolation: false,
      },
    });

    mainWindow.maximize();
    mainWindow.show();
    mainWindow.menuBarVisible = false;

    if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
      mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
    } else {
      mainWindow.loadFile(
        path.join(__dirname, `../renderer/main_window/index.html`),
      );
    }
  };

  app.whenReady().then(async () => {
    log("App Ready Event.");
    startBackend();
    await createWindow();

    app.on("activate", async () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        await createWindow();
      }
    });
  });

  app.on("window-all-closed", () => {
    log("Window closed.");
    if (serverProcess) {
      log("Killing backend server.");
      serverProcess.kill();
    }
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
}
