# Releasing

**Two branches:**
- **`main` = what is on npm.** Each npm version is a commit on `main` with a tag `vX.Y.Z`.
- **`dev` = features and work in progress.** Commit and push here as often as you like. Nothing reaches npm from here.

Publishing is always a deliberate step. `npm publish` refuses to run (`scripts/check-release.mjs`) unless you are on `main`, everything is committed, and the commit has the tag of the version in `package.json`.

## Release a new version
From the project folder:
```zsh
git switch main
git merge --ff-only dev            # bring in the finished work
npm version patch                  # or minor / major: updates package.json, commits, tags vX.Y.Z
git push origin main --follow-tags
npm publish
git switch dev && git merge --ff-only main   # dev continues from the release
```
- **patch** (1.0.1): fixes. **minor** (1.1.0): new options, nothing breaks. **major** (2.0.0): something works differently for existing users.
- **Check what would be published** without publishing: `npm pack --dry-run`.

## First publish (once)
1. Create an account on npmjs.com and turn on two-factor authentication.
2. `npm login` in Terminal.
3. Then the steps above from `npm publish`, since 1.0.0 is already tagged.
