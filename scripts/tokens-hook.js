// Hook van Claude Code (zie .claude/settings.json): na `gh pr merge` zet dit de tokens van de issues
// van die pull request op het projectbord, met scripts/tokens.js (#201). De hook krijgt op stdin een
// JSON met het commando en het pad van het logboek van de sessie. Het is een vangnet: het mag nooit
// iets blokkeren, dus elke fout wordt een melding en de hook stopt met 0.
//
// Een issue dat nog open blijft, zoals een stap van een grotere klus, staat daarna ook op het bord. Het
// script overschrijft wat er stond, dus geven we alle sessies uit dezelfde map mee, niet alleen de
// lopende.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { genoemdeIssues } from './issue-koppeling.js';

const hier = dirname(fileURLToPath(import.meta.url));
const melding = (tekst) => {
  console.log(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: tekst },
    }),
  );
  process.exit(0);
};

// De issues samen met hun sub-issues (#378). De delen van een stack voegen we samen met een git push,
// dus daar draait deze hook niet. De laatste pull request noemt alleen het issue van het hoofdstuk,
// en via dat issue komen de delen dan toch op het bord. Eén niveau diep is genoeg. subIssues(n) geeft
// de nummers van de sub-issues van issue n.
export function metSubIssues(issues, subIssues) {
  const nummers = new Set(issues);
  for (const n of issues) for (const s of subIssues(n)) nummers.add(s);
  return [...nummers].sort((a, b) => a - b);
}

// Het nummer van de pull request, uit `gh pr merge 205 --squash`.
export function prNummer(commando) {
  // Alleen als gh pr merge zelf het commando is, niet als de tekst ervan in een commitbericht staat.
  const m = commando.match(/(?:^|[;&|]\s*)gh\s+pr\s+merge\b([^\n;&|]*)/);
  // Tekst tussen aanhalingstekens, zoals --subject "Oud #12", is geen nummer.
  const delen = (m?.[1] ?? '').replace(/"[^"]*"|'[^']*'/g, ' ').split(/\s+/);
  return Number(delen.find((d) => /^#?\d+$/.test(d))?.replace('#', '')) || null;
}

// De issues van een pull request: wat hij sluit, wat in de titel staat als `(#N` en wat in de tekst
// op een eigen regel met Refs, Fixes of Closes begint. Een los nummer in de tekst kan een eerdere
// pull request zijn en telt dus niet. Het nummer van de pull request zelf telt ook niet.
export function issuesVan(pr) {
  const nummers = new Set((pr.closingIssuesReferences ?? []).map((i) => i.number));
  for (const n of genoemdeIssues(pr.title, pr.body)) nummers.add(n);
  nummers.delete(pr.number);
  return [...nummers].sort((a, b) => a - b);
}

async function main() {
  let invoer;
  try {
    invoer = JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    return;
  }
  const commando = invoer.tool_input?.command;
  if (typeof commando !== 'string' || !/\bgh\s+pr\s+merge\b/.test(commando)) return;
  const nummer = prNummer(commando);
  const logboek = invoer.transcript_path;
  if (!nummer || !logboek || !existsSync(logboek)) return;

  try {
    const pr = JSON.parse(
      execFileSync(
        'gh',
        ['pr', 'view', String(nummer), '--json', 'number,state,title,body,closingIssuesReferences'],
        {
          encoding: 'utf8',
          cwd: invoer.cwd || undefined,
        },
      ),
    );
    if (pr.state !== 'MERGED') return;
    const genoemd = issuesVan(pr);
    const issues = metSubIssues(genoemd, (n) =>
      JSON.parse(
        execFileSync(
          'gh',
          [
            'api',
            `repos/{owner}/{repo}/issues/${n}/sub_issues?per_page=100`,
            '--jq',
            '[.[].number]',
          ],
          { encoding: 'utf8', cwd: invoer.cwd || undefined },
        ),
      ),
    );
    if (!issues.length)
      return melding(
        `Tokens: pull request #${nummer} noemt geen issue, dus niets op het bord gezet.`,
      );

    const map = dirname(logboek);
    const sessies = readdirSync(map)
      .filter((f) => f.endsWith('.jsonl'))
      .map((f) => join(map, f));
    // Eén keer voor alle issues, want het script leest alle logboeken in.
    const uit = execFileSync(
      'node',
      [join(hier, 'tokens.js'), '--per-issue', '--bord', `--issue=${issues.join(',')}`, ...sessies],
      { encoding: 'utf8' },
    );
    const gedaan = issues
      .filter((i) => uit.includes(`#${i} staat op het bord`))
      .map((i) => `#${i}`);
    melding(
      gedaan.length
        ? `Tokens van ${gedaan.join(', ')} staan op het projectbord (Bouw is een schatting).`
        : `Tokens: voor ${issues.map((i) => `#${i}`).join(', ')} was niets te vinden in de logboeken.`,
    );
  } catch (e) {
    melding(
      `Tokens op het bord zetten lukte niet: ${String(e.message).split('\n')[0]}. Doe het met de hand, zie AGENTS.md.`,
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
