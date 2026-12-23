// Trusted plumbing helper: commit-tree takes identity and dates from the environment.
// The crew starts it with its small environment; target code never runs here.
import { execFileSync } from 'node:child_process'
const [git, cwd, name, email, date, parent, message] = process.argv.slice(2) as [string, string, string, string, string, string, string]
const env = { ...process.env, GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: email, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date }
const run = (args: string[], input?: string) => execFileSync(git, args, { cwd, env, input, encoding: 'utf8' }).trim()
const tree = run(['write-tree'])
// The files may already be on the branch, for example from an earlier run.
if (parent && run(['rev-parse', `${parent}^{tree}`]) === tree) console.log(parent)
else console.log(run(['commit-tree', tree, ...(parent ? ['-p', parent] : [])], message + '\n'))
