// Guard for Claude Code hooks (PreToolUse). Reads the hook JSON from stdin.
// Usage in frontmatter:  node "$CLAUDE_PROJECT_DIR/.claude/hooks/guard.mjs" <mode>
//   no-test-edits : block Edit/Write on tests, e2e, env, db, CI files        (used by /test-and-fix)
//   tests-only    : allow Edit/Write only on test files                        (used by test-writer)
//   safe-bash     : allow only a short list of read-only / test commands       (used by test-writer and /test-and-fix)
// Exit 0 = allow (normal permission flow). Exit 2 = block, reason on stderr.
// Any internal error also blocks (fail closed).
import path from "node:path";
import { fileURLToPath } from "node:url";

export function toRelative(filePath, projectDir) {
  const root = path.resolve(projectDir);
  const abs = path.resolve(root, String(filePath).replace(/\\/g, "/"));
  const rel = path.relative(root, abs).replace(/\\/g, "/");
  return rel;
}

export function isOutside(rel) {
  return rel === ".." || rel.startsWith("../") || path.isAbsolute(rel);
}

export function isTestPath(rel) {
  return (
    rel.startsWith("server/tests/") ||
    rel.startsWith("e2e/") ||
    rel.startsWith("client/src/test/") ||
    /^client\/src\/.*\.(test|spec)\.(ts|tsx)$/.test(rel)
  );
}

export function isProtectedPath(rel) {
  return (
    isTestPath(rel) ||
    (/(^|\/)\.env($|\.)/.test(rel) && !rel.endsWith(".env.example")) ||
    /\.db(-journal|-wal|-shm)?$/.test(rel) ||
    rel.startsWith(".github/workflows/") ||
    rel.startsWith(".claude/hooks/") ||
    rel === "playwright.config.ts"
  );
}

// Commands the agents may run. Checked token by token: no shell operators at all, and no option
// may be passed to a command unless it is on a fixed list. (A first version allowed any
// `-x`/`--x` argument for git, and `git diff --output=<file>` can overwrite any file.)
const SHELL_OPERATORS = /[;&|<>`$\n\r()]/;
const PLAIN_ARG = /^[\w./@:~^][\w./@:=~^-]*$/; // a path, a revision or a test file; never starts with "-"
const GIT_FLAGS = new Set([
  "--stat", "--shortstat", "--numstat", "--name-only", "--name-status", "--oneline", "--no-color",
  "--cached", "--staged", "--short", "--branch", "-s", "-sb", "-p", "--",
]);

function plainArgs(tokens) {
  return tokens.every((t) => t === "--" || PLAIN_ARG.test(t));
}

export function isSafeCommand(cmd) {
  const t = cmd.split(" ").filter((x) => x !== "");
  if (t[0] === "npm" && t[1] === "test") {
    let rest = t.slice(2);
    if (rest[0] === "-w" && (rest[1] === "server" || rest[1] === "client")) rest = rest.slice(2);
    if (rest.length === 0) return true;
    return rest[0] === "--" && rest.length > 1 && plainArgs(rest.slice(1));
  }
  if (t[0] === "npm" && t[1] === "run" && t[2] === "test:e2e") {
    const rest = t.slice(3);
    if (rest.length === 0) return true;
    return rest[0] === "--" && rest.length > 1 && plainArgs(rest.slice(1));
  }
  if (t[0] === "npx" && t[1] === "tsc") {
    return t.length === 5 && t[2] === "--noEmit" && t[3] === "-p" && (t[4] === "server" || t[4] === "client");
  }
  if (t[0] === "npx" && t[1] === "vitest" && t[2] === "run") return plainArgs(t.slice(3));
  if (t[0] === "git" && ["status", "diff", "log", "show"].includes(t[1])) {
    return t.slice(2).every((x) => GIT_FLAGS.has(x) || /^-\d+$/.test(x) || (x !== "--" && PLAIN_ARG.test(x)));
  }
  return false;
}

export function decide(mode, input, projectDir) {
  const tool = input.tool_name;
  const ti = input.tool_input ?? {};
  if (mode === "safe-bash") {
    if (tool !== "Bash") return { allow: true };
    const cmd = String(ti.command ?? "").trim();
    if (SHELL_OPERATORS.test(cmd)) return { allow: false, reason: "Shell operators are not allowed for this subagent." };
    if (!isSafeCommand(cmd)) {
      return { allow: false, reason: `Command not on the allow-list: ${cmd}` };
    }
    // On the allow-list: approve it, so the agent can run its own tests without a prompt
    // (headless runs such as `claude -p` would otherwise deny it).
    return { allow: true, approve: true };
  }
  if (tool !== "Edit" && tool !== "Write" && tool !== "MultiEdit") return { allow: true };
  if (!ti.file_path) return { allow: false, reason: "No file_path in the tool call." };
  const rel = toRelative(ti.file_path, projectDir);
  if (isOutside(rel)) return { allow: false, reason: `Path is outside the project: ${rel}` };
  if (mode === "no-test-edits") {
    return isProtectedPath(rel)
      ? { allow: false, reason: `Blocked: ${rel} is protected. Fix the SOURCE code, never the tests. If a test looks wrong, stop and explain why.` }
      : { allow: true };
  }
  if (mode === "tests-only") {
    return isTestPath(rel) && !/\.db/.test(rel)
      ? { allow: true }
      : { allow: false, reason: `Blocked: this subagent may only write test files, not ${rel}.` };
  }
  return { allow: false, reason: `Unknown guard mode: ${mode}` };
}

async function main() {
  const mode = process.argv[2];
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    console.error("Guard could not read the hook input; blocking to be safe.");
    process.exit(2);
  }
  const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const result = decide(mode, input, projectDir);
  if (!result.allow) {
    console.error(result.reason);
    process.exit(2);
  }
  if (result.approve) {
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "allow",
          permissionDecisionReason: "Command is on the allow-list of this agent",
        },
      }),
    );
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`Guard error: ${e.message}`);
    process.exit(2);
  });
}
