#!/usr/bin/env node

import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';
import OpenAI from 'openai';
import inquirer from 'inquirer';
import chalk from 'chalk';

const dryRun = process.argv.includes('--dry-run');

function getApiKey() {
  if (process.env.OPENAI_API_KEY) return process.env.OPENAI_API_KEY;
  const configPath = join(homedir(), '.commitgen');
  if (existsSync(configPath)) {
    const content = readFileSync(configPath, 'utf-8').trim();
    const match = content.match(/OPENAI_API_KEY=(.+)/);
    if (match) return match[1].trim();
  }
  return null;
}

function isGitRepo() {
  try {
    execSync('git rev-parse --is-inside-work-tree', { stdio: 'pipe' });
    return true;
  } catch { return false; }
}

function getStagedDiff() {
  try {
    return execSync('git diff --cached', { encoding: 'utf-8' });
  } catch { return ''; }
}

async function generateMessages(diff, apiKey) {
  const client = new OpenAI({ apiKey });
  const systemPrompt = `You generate conventional commit messages from git diffs.
Rules:
- Use types: feat, fix, chore, refactor, docs, test, perf
- Optional scope in parentheses: feat(auth): ...
- Subject line max 72 characters, imperative mood, no period
- Body uses bullet points for details
- Return exactly 3 options separated by ---
Format each option as:
<subject line>

- <bullet point>
- <bullet point>`;

  const truncated = diff.length > 6000 ? diff.slice(0, 6000) : diff;

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Generate 3 commit message options for this diff:\n\n${truncated}` }
    ],
    temperature: 0.7
  });

  return response.choices[0].message.content.split('---').map(m => m.trim()).filter(Boolean);
}

async function main() {
  if (!isGitRepo()) {
    console.error(chalk.red('Error: Not a git repository.'));
    process.exit(1);
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    console.error(chalk.red('Error: No API key found. Set OPENAI_API_KEY env var or create ~/.commitgen with OPENAI_API_KEY=<key>'));
    process.exit(1);
  }

  const diff = getStagedDiff();
  if (!diff.trim()) {
    console.error(chalk.red('Error: No staged changes. Run `git add` first.'));
    process.exit(1);
  }

  console.log(chalk.blue('Generating commit messages...'));

  const messages = await generateMessages(diff, apiKey);

  const { chosen } = await inquirer.prompt([{
    type: 'list',
    name: 'chosen',
    message: 'Select a commit message:',
    choices: messages.map((m, i) => ({ name: `${i + 1}. ${m.split('\n')[0]}`, value: m }))
  }]);

  if (dryRun) {
    console.log(chalk.yellow('\n[dry-run] Would commit with:\n'));
    console.log(chosen);
  } else {
    const escaped = chosen.replace(/"/g, '\\"');
    execSync(`git commit -m "${escaped}"`, { stdio: 'inherit' });
    console.log(chalk.green('\nCommit created successfully.'));
  }
}

main().catch(err => {
  console.error(chalk.red(`Error: ${err.message}`));
  process.exit(1);
});
