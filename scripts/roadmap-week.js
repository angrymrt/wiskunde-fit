// Geeft elke sub-issue op het projectbord dezelfde Week in de roadmap als zijn parent-issue. Een week die al is
// ingevuld, blijft staan. Een open sub-issue dat nog niet op het bord staat, komt erop.
//
//   node scripts/roadmap-week.js          zet de weken
//   node scripts/roadmap-week.js --proef  toont alleen wat er zou veranderen
//
// Als hook van Claude Code (zie .claude/settings.json) draait dit met --hook na een commando dat issues of het bord
// raakt. Het is een vangnet: het mag nooit iets blokkeren, dus elke fout wordt een melding en de hook stopt met 0.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const BORD = { nummer: 1, eigenaar: 'angrymrt' };

// Na welke commando's er iets kan zijn veranderd: een nieuw issue, een sub-issue koppelen, of iets op het bord. Liever
// een keer te vaak dan te weinig, want nog een keer draaien verandert niets. Daarom telt ook zo'n commando in een lus,
// tussen aanhalingstekens of in een commitbericht.
export const raaktBord = (commando) =>
  /\bgh\s+(issue\s+create|issue\s+edit\b[^\n;]*--(parent|add-sub-issue)|project\s+item-(add|edit)|pr\s+merge)\b/.test(
    commando,
  ) || /\bgh\s+api\b[\s\S]*(\/sub_issues\b|\baddSubIssue\b)/.test(commando);

// Welke items een week krijgen. items: [{ nummer, parent, week }]. Heeft de parent zelf geen week, dan telt die van
// zijn parent.
export function teZetten(items) {
  const opNummer = new Map(items.map((i) => [i.nummer, i]));
  const weekVanBoven = (item) => {
    const gezien = new Set([item.nummer]);
    for (
      let p = opNummer.get(item.parent);
      p && !gezien.has(p.nummer);
      p = opNummer.get(p.parent)
    ) {
      if (p.week) return p.week;
      gezien.add(p.nummer);
    }
    return null;
  };
  return items.flatMap((item) => {
    const week = item.week ? null : weekVanBoven(item);
    return week ? [{ ...item, week }] : [];
  });
}

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 1 << 24 });
function graphql(query, variabelen = {}) {
  const velden = Object.entries(variabelen).flatMap(([k, v]) => ['-f', `${k}=${v}`]);
  return JSON.parse(gh('api', 'graphql', '-f', `query=${query}`, ...velden)).data;
}

function leesBord() {
  const items = [];
  let project,
    na = null;
  do {
    project = graphql(
      `query($na: String) {
        user(login: "${BORD.eigenaar}") {
          projectV2(number: ${BORD.nummer}) {
            id
            field(name: "Week") { ... on ProjectV2IterationField { id } }
            items(first: 100, after: $na) {
              pageInfo { hasNextPage endCursor }
              nodes {
                id
                week: fieldValueByName(name: "Week") {
                  ... on ProjectV2ItemFieldIterationValue { iterationId title }
                }
                content {
                  ... on Issue {
                    number
                    repository { nameWithOwner }
                    parent { number repository { nameWithOwner } }
                    subIssues(first: 50) { nodes { id number state repository { nameWithOwner } } }
                  }
                }
              }
            }
          }
        }
      }`,
      na ? { na } : {},
    ).user.projectV2;
    items.push(...project.items.nodes);
    na = project.items.pageInfo.hasNextPage ? project.items.pageInfo.endCursor : null;
  } while (na);
  return { projectId: project.id, veldId: project.field.id, items };
}

// Zet de weken, en geeft terug wat er veranderde als regels tekst.
function zetWeken(proef) {
  const { projectId, veldId, items } = leesBord();
  // Een nummer is pas uniek samen met de repository.
  const sleutel = (repo, n) => `${repo}#${n}`;
  const lijst = items
    .filter((i) => i.content?.number)
    .map((i) => ({
      id: i.id,
      nummer: sleutel(i.content.repository.nameWithOwner, i.content.number),
      parent:
        i.content.parent &&
        sleutel(i.content.parent.repository.nameWithOwner, i.content.parent.number),
      week: i.week,
    }));
  const opBord = new Set(lijst.map((i) => i.nummer));
  for (const i of items)
    for (const s of i.content?.subIssues?.nodes ?? []) {
      const nummer = sleutel(s.repository.nameWithOwner, s.number);
      if (s.state !== 'OPEN' || opBord.has(nummer)) continue;
      opBord.add(nummer);
      const id = proef
        ? null
        : graphql(
            `
              mutation ($project: ID!, $issue: ID!) {
                addProjectV2ItemById(input: { projectId: $project, contentId: $issue }) {
                  item {
                    id
                  }
                }
              }
            `,
            { project: projectId, issue: s.id },
          ).addProjectV2ItemById.item.id;
      lijst.push({
        id,
        nummer,
        parent: sleutel(i.content.repository.nameWithOwner, i.content.number),
        week: null,
      });
    }
  return teZetten(lijst).map(({ id, nummer, week }) => {
    if (!proef)
      gh(
        'project',
        'item-edit',
        '--project-id',
        projectId,
        '--id',
        id,
        '--field-id',
        veldId,
        '--iteration-id',
        week.iterationId,
      );
    return `#${nummer.split('#')[1]} naar ${week.title}`;
  });
}

function main() {
  const hook = process.argv.includes('--hook');
  const melding = (tekst) =>
    console.log(
      hook
        ? JSON.stringify({
            hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: tekst },
          })
        : tekst,
    );
  try {
    if (hook) {
      const invoer = JSON.parse(readFileSync(0, 'utf8'));
      if (!raaktBord(invoer.tool_input?.command ?? '')) return;
    }
    const gedaan = zetWeken(process.argv.includes('--proef'));
    if (gedaan.length) melding(`Week in de roadmap: ${gedaan.join(', ')}.`);
    else if (!hook) melding('Alle sub-issues hebben al een week, of hun parent heeft er geen.');
  } catch (e) {
    // Bij een fout van gh staat de reden in stderr. De eerste regel van message is alleen het commando.
    const reden = String(e.stderr || e.message)
      .trim()
      .split('\n')[0];
    melding(
      `De week van sub-issues zetten lukte niet: ${reden}. Doe het met de hand: node scripts/roadmap-week.js.`,
    );
    if (!hook) process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
