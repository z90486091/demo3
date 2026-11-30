```markdown
# ponytail-vscode

Lazy senior dev mode for **VS Code Copilot Chat**. Forces the simplest,
shortest solution that works: YAGNI, stdlib first, no unrequested
abstractions.

A GitHub Copilot agent plugin — not a Copilot CLI plugin, not a VS Code
extension. It works through Copilot Chat lifecycle hooks.

## Install

Requires Node.js on your PATH (the hooks are Node scripts).

```bash
git clone https://github.com/<you>/<repo> \
  ~/.vscode/agent-plugins/github.com/<you>/<repo>
```

Restart VS Code, open a new Copilot Chat. On Windows the path is
`%USERPROFILE%\.vscode\agent-plugins\github.com\<you>\<repo>`.

Update later with `git pull` inside that directory.

## Commands

Type these as plain messages in Copilot Chat:

| Command | Effect |
|---|---|
| `/ponytail` | Report current level; if off, activate at default |
| `/ponytail lite` | Light ruleset |
| `/ponytail full` | Full ruleset (default) |
| `/ponytail ultra` | Maximum minimalism |
| `/ponytail off` | Deactivate |
| `/ponytail default <level>` | Set the level new sessions start in |

Plain-language requests like "stop ponytail" or "normal mode" also
deactivate it.

**Note:** mode switches are silent — Copilot ignores `userPromptSubmitted`
hook output, so there's no confirmation text. The new level applies from
the next session's injected ruleset. Check state with
`cat ~/.claude/.ponytail-active`.

## How it works

- `.github/plugin/plugin.json` — manifest; points `hooks` at
  `hooks/copilot-hooks.json` and declares `commands/` + `skills/`.
- `hooks/copilot-hooks.json` — wires `sessionStart` →
  `ponytail-activate.js` (injects the ruleset as `additionalContext`) and
  `userPromptSubmitted` → `ponytail-mode-tracker.js` (parses `/ponytail`
  commands).
- `hooks/ponytail-runtime.js` — detects VS Code Copilot via
  `CLAUDE_PLUGIN_ROOT` containing `.vscode/agent-plugins`; writes state to
  `~/.claude/.ponytail-active` (fallback since `COPILOT_PLUGIN_DATA` is
  unset under VS Code).
- `hooks/ponytail-config.js` — `getDefaultMode`/`writeDefaultMode`
  (`~/.config/ponytail/config.json`, `%APPDATA%\ponytail\config.json` on
  Windows), `isDeactivationCommand`.
- `hooks/ponytail-instructions.js` — `getPonytailInstructions(mode)`
  reads `skills/ponytail/SKILL.md` and filters it per level; falls back
  to a short built-in ruleset if the file is missing.
- `skills/ponytail/SKILL.md` — the actual ruleset text.

## Settings

Default level for new sessions: `PONYTAIL_DEFAULT_MODE` env var
(`lite`/`full`/`ultra`/`off`) or `"defaultMode"` in
`~/.config/ponytail/config.json`. Default is `full`.

## Extending

Add subcommands in `hooks/ponytail-mode-tracker.js`, before the
`lite|full|ultra|off` fallthrough — see the `mysub` branch for the
pattern.

## Uninstall

```bash
rm -rf ~/.vscode/agent-plugins/github.com/<you>/<repo>
rm -f ~/.claude/.ponytail-active
rm -rf ~/.config/ponytail   # %APPDATA%\ponytail on Windows
```

## License

MIT
