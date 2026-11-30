Create a GitHub Copilot agent plugin that works inside VS Code Copilot Chat  
(NOT Copilot CLI). It implements a "/ponytail" command with subcommands,  
parsed as plain prompt text by a userPromptSubmitted hook — VS Code Copilot  
Chat has no native slash-command registry, so the hook intercepts messages  
that start with /ponytail, @ponytail, or $ponytail.  
  
Create exactly this layout:  
  
  .github/plugin/plugin.json  
  hooks/copilot-hooks.json  
  hooks/ponytail-activate.js  
  hooks/ponytail-mode-tracker.js  
  hooks/ponytail-runtime.js  
  hooks/ponytail-config.js  
  hooks/ponytail-instructions.js  
  commands/ponytail.toml  
  skills/ponytail/SKILL.md  
  
REQUIREMENTS:  
  
1. .github/plugin/plugin.json — manifest with keys:  
   "name": "ponytail", "version": "1.0.0", "commands": "commands/",  
   "skills": "skills/", "hooks": "hooks/copilot-hooks.json".  
   VS Code installs the repo under  
   ~/.vscode/agent-plugins/github.com/<owner>/<repo>/ and reads this file.  
  
2. hooks/copilot-hooks.json — "version": 1, two events:  
   "sessionStart" -> hooks/ponytail-activate.js  
   "userPromptSubmitted" -> hooks/ponytail-mode-tracker.js  
   Each entry: { "type": "command", "bash": "...", "powershell": "...",  
   "timeoutSec": 15 }.  
   HARD RULES for the command strings:  
   - Invoke node directly: node -e "require(require('path').join(  
     process.env.PLUGIN_ROOT.split(String.fromCharCode(92)).join('/'),  
     'hooks/<script>.js'))"  
   - NEVER interpolate ${PLUGIN_ROOT} or ${CLAUDE_PLUGIN_ROOT} into shell  
     text — the script must read the root from process.env itself  
     (textual substitution is a quoting-breakout vulnerability).  
   - bash branch may end with ` || exit 0`; powershell branch must guard  
     with `if (Get-Command node -ErrorAction SilentlyContinue) { ... }`.  
   - No other POSIX-only syntax (&&, >/dev/null, 2>&1, command -v).  
  
3. hooks/ponytail-runtime.js — CommonJS module exporting:  
   - isCopilot: true when process.env.COPILOT_PLUGIN_DATA is set OR when  
     process.env.CLAUDE_PLUGIN_ROOT split on /[\\/]+/ contains  
     "agent-plugins" AND lowercased contains ".vscode" (VS Code never sets  
     COPILOT_PLUGIN_DATA; it only injects CLAUDE_PLUGIN_ROOT).  
   - stateDir: process.env.COPILOT_PLUGIN_DATA || getClaudeDir() when  
     isCopilot; state file name ".ponytail-active".  
   - setMode(mode), readMode(), clearMode() managing that file.  
   - writeOut(text): fs.writeSync(1, text) — synchronous, because hooks  
     call process.exit() right after and async pipe writes die.  
   - writeHookOutput(event, mode, context): when isCopilot, output  
     JSON.stringify({ additionalContext: context }) ONLY for event ===  
     'SessionStart' with non-empty context; otherwise output "{}".  
     Copilot ignores hook output on userPromptSubmitted — subcommands  
     change state silently; only sessionStart injects context.  
  
4. hooks/ponytail-config.js — getClaudeDir() (CLAUDE_CONFIG_DIR or  
   ~/.claude), getDefaultMode() (PONYTAIL_DEFAULT_MODE env, else config  
   file, else 'full'), writeDefaultMode(mode), isDeactivationCommand().  
  
5. hooks/ponytail-instructions.js — getPonytailInstructions(mode)  
   returning the ruleset text per level (lite/full/ultra).  
  
6. hooks/ponytail-activate.js — sessionStart hook: read default mode,  
   setMode() (or clearMode() if 'off'), then  
   writeHookOutput('SessionStart', mode, getPonytailInstructions(mode)).  
   This is the ONLY place context reaches Copilot Chat.  
  
7. hooks/ponytail-mode-tracker.js — userPromptSubmitted hook:  
   - Read stdin as JSON { prompt }, strip a UTF-8 BOM before JSON.parse,  
     include a stdin timeout guard so it never hangs.  
   - If prompt matches /^[/@$]ponytail/: split on /\s+/, arg = parts[1].  
   - Subcommands (each ends with writeHookOutput('UserPromptSubmit',  
     readMode() || 'off', '<NOTICE>') then return):  
       /ponytail default <off|lite|full|ultra> -> writeDefaultMode()  
       /ponytail lite|full|ultra -> setMode(arg)  
       /ponytail off -> clearMode()  
       bare /ponytail -> report current mode  
   - Add ONE extension point clearly marked: a branch  
     `if (arg === 'mysub') { ... return; }` placed BEFORE the mode  
     fallthrough, so I can add custom subcommands later.  
   - Non-ponytail prompts: check isDeactivationCommand() ("stop ponytail"  
     etc.) -> clearMode(); otherwise exit silently.  
  
8. commands/ponytail.toml — TOML with `description` and `prompt` using  
   {{args}} templating (this is the Copilot CLI surface; harmless for  
   VS Code but keeps the manifest's "commands" key valid).  
  
9. skills/ponytail/SKILL.md — minimal skill describing the mode.  
  
10. All JS: CommonJS, no dependencies beyond node builtins, shebang  
    `#!/usr/bin/env node` on the two hook entry scripts.  
  
Acceptance checks the harness must run:  
- node hooks/ponytail-activate.js with env CLAUDE_PLUGIN_ROOT=  
  <tmp>/.vscode/agent-plugins/github.com/x/y/hooks and HOME=<tmp>  
  prints JSON containing "additionalContext" and writes  
  <tmp>/.claude/.ponytail-active.  
- echo '{"prompt":"/ponytail ultra"}' | node hooks/ponytail-mode-tracker.js  
  with COPILOT_PLUGIN_DATA=<tmp>/d writes "ultra" to <tmp>/d/.ponytail-active  
  and prints "{}".  
- grep confirms no ${PLUGIN_ROOT}/${CLAUDE_PLUGIN_ROOT} literal appears in  
  copilot-hooks.json.