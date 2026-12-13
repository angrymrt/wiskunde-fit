// De week van sub-issues in de roadmap (scripts/roadmap-week.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { raaktBord, teZetten } from '../scripts/roadmap-week.js';

const week3 = { iterationId: 'c', title: 'Week 3' };
const week4 = { iterationId: 'd', title: 'Week 4' };

test('een sub-issue zonder week krijgt de week van zijn parent', () => {
  const items = [
    { nummer: 1, parent: null, week: week3 },
    { nummer: 2, parent: 1, week: null },
    { nummer: 3, parent: 1, week: week4 },
    { nummer: 4, parent: null, week: null },
  ];
  assert.deepEqual(teZetten(items), [{ nummer: 2, parent: 1, week: week3 }]);
});

test('zonder week bij de parent telt die van de parent daarboven, en een kring loopt niet door', () => {
  const items = [
    { nummer: 1, parent: null, week: week3 },
    { nummer: 2, parent: 1, week: null },
    { nummer: 3, parent: 2, week: null },
    { nummer: 4, parent: 5, week: null },
    { nummer: 5, parent: 4, week: null },
    { nummer: 6, parent: 99, week: null },
  ];
  assert.deepEqual(
    teZetten(items).map((i) => [i.nummer, i.week.title]),
    [
      [2, 'Week 3'],
      [3, 'Week 3'],
    ],
  );
});

test('de hook draait na een commando dat issues of het bord raakt', () => {
  for (const c of [
    'gh issue create --title x',
    'url=$(gh issue create --title x); echo $url',
    'cd a && gh project item-add 1 --owner o --url u',
    'gh project item-edit --id i',
    'gh pr merge 12 --squash',
    'gh api repos/o/r/issues/270/sub_issues -F sub_issue_id=1',
    "gh api graphql -f query='mutation { addSubIssue(input: {}) { issue { id } } }'",
    'gh issue edit 23 --parent 100',
    'gh issue edit 100 --add-sub-issue 123,124',
    'for t in a b; do gh issue create --title $t; done',
    'for t in a b; do\n  gh issue create --title $t\ndone',
    'url="$(gh issue create --title x)"',
    'Set-Location a; gh issue create --title x',
  ])
    assert.ok(raaktBord(c), c);
  for (const c of [
    'gh issue view 12',
    'gh issue edit 12 --add-label x',
    'gh pr view 3',
    'npm test',
  ])
    assert.ok(!raaktBord(c), c);
});
