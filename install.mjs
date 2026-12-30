import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const source = path.join(path.dirname(fileURLToPath(import.meta.url)), '.github');
function stat(p) {
  try { return fs.lstatSync(p); }
  catch (err) { if (err.code !== 'ENOENT') throw err; }
}
function scan(dir) {
  const files = [];
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) files.push(...scan(full));
    else if (item.isFile()) files.push(full);
    else throw new Error('Unsupported source entry ' + item.name);
  }
  return files;
}
function install() {
  const [arg, flag, ...extra] = process.argv.slice(2);
  if (!arg || extra.length || (flag && flag !== '--apply')) {
    throw new Error('Usage: node install.mjs <existing repository root> [--apply]');
  }
  const target = fs.realpathSync(arg);
  if (!stat(path.join(target, '.git'))) throw new Error('Choose the Git repository root containing .git');
  if (!stat(source)?.isDirectory()) throw new Error('Missing kit .github directory');
  const plan = [];
  let same=0;
  for (const file of scan(source)) {
    const rel = path.relative(source, file).split(path.sep).join('/');
    if (!/^(agents\/qa-[a-z-]+\.agent\.md|skills\/qa-[a-z-]+\/SKILL\.md|qa-kit\/[a-zA-Z0-9._/-]+)$/.test(rel) ||
        rel === 'qa-kit/PROJECT.md' || rel.includes('__pycache__')) {
      throw new Error('Unexpected kit file ' + rel + '. Use a clean extraction.');
    }
    let parent=target;
    for (const part of ['.github', ...rel.split('/').slice(0, -1)]) {
      parent=path.join(parent,part);
      const st=stat(parent);
      if (st && !st.isDirectory()) throw new Error('Linked or invalid directory ' + parent);
    }
    const dest = path.join(target,'.github',rel);
    const existing = stat(dest);
    if (existing) {
      if (!existing.isFile() || !fs.readFileSync(file).equals(fs.readFileSync(dest))) {
        throw new Error('Conflict at ' + dest + '. Review manually. No files copied.');
      }
      same++;
    } else plan.push({file,dest,rel});
  }
  if (!plan.length && !same) throw new Error('Empty kit');
  console.log(target);
  for (const item of plan) console.log('+ .github/' + item.rel);
  console.log(plan.length + ' new, ' + same + ' already identical');
  if (flag !== '--apply') return console.log('Preview only. No changes.');
  for (const {file,dest} of plan) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(file, dest, fs.constants.COPYFILE_EXCL);
  }
  console.log('Copy complete. Review git status and the new files.');
}
try { install(); } catch (e) { console.error(e.message); process.exitCode=1; }
