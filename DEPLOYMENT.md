# Deployment — commitgen (CLI Tool)

## Install Globally (Local Use)
```bash
cd project-git-commit-gen
npm install
npm link
# Now use `commitgen` from any git repo
```

## Publish to npm (Public Distribution)
```bash
# Update name in package.json if needed (must be unique on npm)
npm login
npm publish
# Users install with: npm install -g commitgen
```

## Use via npx (No Install)
```bash
npx commitgen
```

## Landing Page → GitHub Pages (Free)
1. Create a GitHub repo (e.g., `commitgen`)
2. Push `index.html` to the `main` branch
3. Settings → Pages → Deploy from branch → main
4. Live at `https://yourusername.github.io/commitgen/`

## Environment
Set `OPENAI_API_KEY` in your shell environment or create `~/.commitgen` file:
```
OPENAI_API_KEY=sk-...
```
