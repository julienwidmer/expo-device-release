// The project's package.json: read it, and write it back keeping its indentation and line endings.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const pkgPath = () => join(process.cwd(), 'package.json');
export const hasPkg = () => existsSync(pkgPath());

export function readPkg() {
  const text = readFileSync(pkgPath(), 'utf8');
  return {
    json: JSON.parse(text),
    indent: text.match(/^([ \t]+)"/m)?.[1] ?? '  ',
    eol: text.includes('\r\n') ? '\r\n' : '\n',
  };
}

export function writePkg(pkg) {
  writeFileSync(pkgPath(), JSON.stringify(pkg.json, null, pkg.indent).replace(/\n/g, pkg.eol) + pkg.eol);
}

/** Saves the preferred device text as "config.releaseDevice". */
export function savePreferred(name) {
  const pkg = readPkg();
  pkg.json.config = { ...(pkg.json.config ?? {}), releaseDevice: name };
  writePkg(pkg);
}
