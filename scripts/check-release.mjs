// Runs before `npm publish` (prepublishOnly). Publishing must be a deliberate step: only from main,
// with everything committed, and with this exact version tagged (npm version creates the tag).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const problems = [];

if (git('branch', '--show-current') !== 'main') problems.push('Publish from the main branch (git switch main).');
if (git('status', '--porcelain')) problems.push('Commit or stash your changes first.');
const tags = git('tag', '--points-at', 'HEAD').split('\n');
if (!tags.includes(`v${version}`)) problems.push(`Tag this version first: npm version patch|minor|major (expected tag v${version} on this commit).`);

if (problems.length) {
  console.error(`Not publishing ${version}:\n- ${problems.join('\n- ')}\nSee RELEASING.md.`);
  process.exit(1);
}
console.log(`Publishing ${version} from main (tag v${version}).`);
