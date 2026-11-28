// Telling when a merge happened: from a tool Claude ran, or from what you say.

// A shell command that merges: `git merge` (not `--abort` or `--quit`) or
// `gh pr merge` (not `--auto`, which only arms auto-merge), in any segment of
// a chained command.
export const isMergeCommand = (command: string): boolean =>
  command
    .split(/&&|\|\||[;|\n]/)
    .map(part => part.trim().replace(/^(\w+=\S*\s+)*(sudo\s+)?/, ''))
    .some(
      part =>
        (/^git(\s+-C\s+\S+)?\s+merge(\s|$)/.test(part) && !/\s--(abort|quit)\b/.test(part)) ||
        (/^gh\s+pr\s+merge(\s|$)/.test(part) && !/\s--(auto|disable-auto)\b/.test(part)),
    )

// A tool, such as a GitHub connector's, whose job is merging a pull request.
export const isMergeTool = (tool: string): boolean => /merge_pull_request|pull_request_merge|merge_pr\b/i.test(tool)

// You saying a merge happened: a short message with "merged" in it that is not
// a question and not "not merged", "before it's merged", "once merged"...
export const isMergeConfirmation = (text: string): boolean => {
  const t = text.trim().toLowerCase()
  if (t.length > 80 || !/\bmerged\b/.test(t) || t.includes('?')) return false
  return !/\b(not|never|no|isn't|wasn't|hasn't|haven't|didn't|hadn't|won't|before|until|once|when|if|after|unless|whether)\b[^.!\n]{0,40}\bmerged\b/.test(t)
}
