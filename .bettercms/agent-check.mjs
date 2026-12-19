// bettercms-managed agent-check v1, written by BetterCMS; do not edit.
// Claude Code, Codex and Cursor run this when they end a turn (.claude/settings.json, .codex/hooks.json, .cursor/hooks.json).
// When the site's code was pushed since the last run, it asks the agent to answer what BetterCMS has open for that commit.
// Otherwise, and whenever it cannot tell, it says nothing. It reads git on this computer: no network, no sign-in. The last
// push it saw is kept in .git/bettercms-agent-check. To switch it off, take its line out of those three files.
// biome-ignore format: written by BetterCMS
// prettier-ignore
try {
  const { execFileSync } = await import("node:child_process");
  const { existsSync, readFileSync, writeFileSync } = await import("node:fs");
  const { resolve } = await import("node:path");
  const { default: process } = await import("node:process");
  const { fileURLToPath, URL } = await import("node:url");

  let input = "";
  for await (const chunk of process.stdin.setEncoding("utf8")) input += chunk;
  const turn = JSON.parse(input);
  const cwd = fileURLToPath(new URL("..", import.meta.url));
  const env = { ...process.env, GIT_NO_LAZY_FETCH: "1" };
  const git = (...args) => execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

  // The commit this clone pushed to the site's branch since the last run, when it changed the site's code.
  const newPush = () => {
    // A site is built from the branch its remote calls its own, or from main or master. Git notes there what this clone pushed.
    const refs = git("for-each-ref", "--format=%(refname) %(symref)", "refs/remotes").split("\n").map((line) => line.split(" "));
    const own = new Set(refs.map(([, target]) => target));
    const branches = refs.map(([name]) => name).filter((name) => own.has(name) || /\/(main|master)$/.test(name));
    const pushed = git("rev-list", "--walk-reflogs", "-1", "--grep-reflog=^update by push", ...branches, "--");
    if (!pushed) return null;
    const note = resolve(cwd, git("rev-parse", "--git-common-dir"), "bettercms-agent-check");
    // On the first run, the commit this file came with: what was pushed before it is not asked about.
    const seen = existsSync(note) ? readFileSync(note, "utf8").trim() : git("rev-list", "-1", pushed, "--", ".bettercms/agent-check.mjs");
    if (!seen || seen === pushed) return null;
    writeFileSync(note, pushed);
    // Names that begin with a dot, and the texts at the top (README.md), are not the site.
    const changed = git("diff-tree", "-r", "-z", "--name-only", seen, pushed).split("\0").filter(Boolean);
    return changed.some((path) => !/^\.|^[^/]+\.md$/i.test(path)) ? pushed : null;
  };

  // Claude Code and Codex say when a check has continued this turn already, Cursor when the person stopped it.
  const ended = !turn.stop_hook_active && (turn.status ?? "completed") === "completed";
  const commit = ended ? newPush() : null;
  if (commit) {
    const reason = `The site's code was pushed (commit ${commit}): read what BetterCMS has open for it with list_open_decisions and answer it with answer_open_decisions; if you have no BetterCMS tools, do nothing.`;
    process.stdout.write(JSON.stringify("loop_count" in turn ? { followup_message: reason } : { decision: "block", reason }));
  }
} catch {
  // No git, no repository, an input of another form: it cannot tell.
}
