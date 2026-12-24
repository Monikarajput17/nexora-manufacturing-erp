import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workspaces = ['server', 'client'];
const RESTRICTED_LICENSES = ['GPL', 'AGPL', 'UNLICENSED'];

const lines = [
  '# Dependency License Inventory',
  '',
  'Generated from `server/package-lock.json` and `client/package-lock.json`.',
  'Root project (`Nexora Manufacturing ERP`) is governed by the proprietary commercial software license in `LICENSE.txt`. All third-party open-source dependencies listed below remain governed exclusively by their own respective licenses; `LICENSE.txt` does not override or restrict those licenses.',
  '',
];

let flaggedIssues = [];

for (const ws of workspaces) {
  const pkgPath = path.join(rootDir, ws, 'package.json');
  const lockPath = path.join(rootDir, ws, 'package-lock.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));

  const counts = {};
  for (const [pkgKey, meta] of Object.entries(lock.packages || {})) {
    if (pkgKey === '') continue;
    const lic = meta.license || 'UNKNOWN';
    counts[lic] = (counts[lic] || 0) + 1;
    if (RESTRICTED_LICENSES.some((bad) => String(lic).toUpperCase().includes(bad))) {
      flaggedIssues.push(`${ws}:${pkgKey} -> ${lic}`);
    }
  }

  lines.push(`## ${ws.toUpperCase()} Direct Dependencies`);
  lines.push('');
  lines.push('| Group | Package | Version Spec | Resolved | License |');
  lines.push('| --- | --- | --- | --- | --- |');

  for (const group of ['dependencies', 'devDependencies']) {
    for (const [name, spec] of Object.entries(pkg[group] || {})) {
      const entry = lock.packages?.[`node_modules/${name}`] || {};
      lines.push(`| ${group} | \`${name}\` | \`${spec}\` | \`${entry.version || 'n/a'}\` | \`${entry.license || 'UNKNOWN'}\` |`);
    }
  }

  lines.push('');
  lines.push(`### ${ws.toUpperCase()} Transitive License Summary`);
  lines.push('');
  lines.push('| License | Package Count |');
  lines.push('| --- | ---: |');
  for (const [lic, count] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
    lines.push(`| \`${lic}\` | ${count} |`);
  }
  lines.push('');
}

const outPath = path.join(rootDir, 'DEPENDENCY_LICENSES.md');
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`[licenses] Wrote ${outPath}`);

if (flaggedIssues.length > 0) {
  console.warn('[licenses] Flagged entries:', flaggedIssues);
  process.exitCode = 1;
}
