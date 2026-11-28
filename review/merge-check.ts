// Checks the merge detection against commands and messages it should and
// shouldn't fire on.
import { isMergeCommand, isMergeConfirmation, isMergeTool } from '../hooks/merge'

const cases: [string, boolean, boolean][] = [
  // [input, expected, isCommand]
  ['git merge feature/x', true, true],
  ['git -C ~/repo merge main', true, true],
  ['cd repo && git merge --no-ff topic', true, true],
  ['gh pr merge 42 --squash --delete-branch', true, true],
  ['git merge --continue', true, true],
  ['git merge --abort', false, true],
  ['gh pr merge 42 --auto --squash', false, true],
  ['git merge-base main HEAD', false, true],
  ['git log --merges', false, true],
  ['echo "git merge later"', false, true],
  ['merged', true, false],
  ['Merged!', true, false],
  ['I merged the PR', true, false],
  ['PR is merged, thanks', true, false],
  ['has it been merged?', false, false],
  ['not merged yet', false, false],
  ["it hasn't merged", false, false],
  ['wait until it is merged', false, false],
  ['once merged, deploy it', false, false],
  ['refactor the merged config loader so it reads the defaults file before the user file and logs which one won for each key', false, false],
]
let bad = 0
for (const [input, want, isCmd] of cases) {
  const got = isCmd ? isMergeCommand(input) : isMergeConfirmation(input)
  if (got !== want) {
    bad++
    console.log(`WRONG: ${JSON.stringify(input)} -> ${got}, want ${want}`)
  }
}
for (const [tool, want] of [['mcp__github__merge_pull_request', true], ['Bash', false], ['mcp__github__create_pull_request', false]] as const)
  if (isMergeTool(tool) !== want) (bad++, console.log(`WRONG tool: ${tool}`))
console.log(bad === 0 ? `All ${cases.length + 3} merge-detection cases pass.` : `${bad} wrong`)
