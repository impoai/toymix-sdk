# Instructions for a creation agent

Use this file directly with Codex, Claude Code or WorkBuddy. No tool integration or Toymix Skill is required.

1. Read `QUICKSTART.md`. Run `node /absolute/path/toymix-create/toymix.mjs --version`. Keep that absolute CLI path while working outside the kit.
2. Turn the person's idea into a game with a clear action, feedback, win/failure, replay and saved progress where progress matters. Start with `init blank <id>` or copy the complete game with `init example <id>`. Project IDs use lowercase letters, digits and hyphens and are at most 40 characters.
3. Read `toymix.json`, `play.js` and `AUTHOR-API.d.ts`. Query `api <symbol> --inherited` before using an unfamiliar method. Do not invent engine APIs. Use JavaScript. The exact SDK declaration and top-level static import must agree. Keep older examples on their declared SDK; a current host does not change a package's profile.
4. Ship all six game languages in the source. Keep gameplay, meaningful campaign decisions and difficulty progression complete. Use local save APIs for sequential progress and read/validate saves on startup. Handle malformed saves. Do not add a level skip or picker. Submit a single final host result through the existing player framework.
5. Keep assets local in `assets/`. Use only original or properly licensed material. Preserve notices. Keep networking and third-party credentials out of the starter. Toymix creator publication provides no internal AI capability. Never put OAuth credentials in a project or preview.
6. Run `inspect`, `check`, `preview`, `pack` and `export`. Keep outputs beside the project. Test the actual game with normal inputs, including failure, finish, replay, close/reopen and both orientations. Do not claim browser, mobile or agent testing that you did not perform. Type checking does not prove playability.
7. Run `publish <project>`. Show the person its authorization link and code. Wait for that person to review their own account and scopes and approve. Do not click Allow, use their logged-in account to publish tests, inspect the credential directory, print tokens or request a pasted password/token.
8. Retry the same publish command after an interrupted network request. The CLI stores its request ID outside the project and the server deduplicates it. A successful publish binds that project path to its owned game; later source changes create the next version. `--game u-ID` explicitly targets an existing owned game. Account changes use a separate binding.
9. Report the exact SDK release, source changes, commands run, actual play tests, game ID/version, returned play URL, personal-library readback and recommendation status. Private games remain private. Upload does not grant moderation approval or exposure.

Use standard browser, terminal and file tools supplied by the person's agent. The SDK itself needs only Node.js. The optional historical `SKILL.md` is included for compatibility and is not required by this workflow.
