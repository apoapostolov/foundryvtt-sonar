import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { DATA_DIR, ROOT } from './config.js';
import { getDb, getLocalModules, getSettings, saveUserState } from './db.js';
import { dataPath, scanLocalInstall } from './local-foundry.js';

const SCRIPT = path.join(ROOT, 'scripts', 'recycle-directory.ps1');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');

export function uninstallPackage(key) {
  const local = getLocalModules().find((row) => row.package_key === key);
  if (!local) throw new Error('Module is not installed locally');
  if (local.source === 'remote') throw new Error('Remote installs must be removed in the Foundry UI');
  const root = path.resolve(dataPath()) + path.sep;
  const target = path.resolve(local.folder);
  if (!target.startsWith(root)) throw new Error('Installed folder is outside the configured Foundry data path');

  let backupPath = null;
  if (getSettings().backupModulesBeforeChange !== false && fs.existsSync(target)) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeId = String(local.id || key).replace(/[^a-zA-Z0-9._-]/g, '_');
    backupPath = path.join(BACKUP_DIR, safeId, `${stamp}-preuninstall`);
    fs.mkdirSync(path.dirname(backupPath), { recursive: true });
    fs.cpSync(target, backupPath, { recursive: true });
  }

  const result = spawnSync('powershell.exe', ['-NoProfile', '-File', SCRIPT, target], {
    encoding: 'utf8',
    timeout: 60000,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr?.trim() || `PowerShell exited with ${result.status}`);
  const outcome = result.stdout?.trim() || '';

  const pkg = getDb().prepare('SELECT key FROM packages WHERE key = ?').get(key);
  if (pkg) saveUserState(key, { installed: 0 });
  scanLocalInstall();
  return { key, folder: target, backupPath, recycleOutcome: outcome };
}
