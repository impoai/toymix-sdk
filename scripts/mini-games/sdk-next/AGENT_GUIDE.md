# Instructions for a creation agent

Use this file directly with Codex, Claude Code, WorkBuddy or another coding agent. No tool integration or Toymix Skill is required.

Read [CREATING.md](CREATING.md) first. It is the one guide for making, checking, publishing and updating a work. The agent inside the Toymix app follows the same text. This page only says how to run each step on a computer. The SDK needs only Node.js.

```sh
sdk=/absolute/path/toymix-create/toymix.mjs
node "$sdk" --version
```

| Step | Command |
| --- | --- |
| New project | `node "$sdk" init blank <id>`, or `init example <id>` for a complete game. IDs use lowercase letters, digits and hyphens, at most 40 characters. |
| Continue a work made or changed elsewhere | `node "$sdk" list`, then `pull <u-ID> <new-directory>` |
| Look up an API | `node "$sdk" api <name> --inherited`. `AUTHOR-API.d.ts` has all declarations. |
| Check | `node "$sdk" inspect <project>` and `node "$sdk" check <project>` |
| Play | `node "$sdk" preview <project> <new-file.html>`, then use real touch or pointer input in a narrow and a wide window. Close and reopen it to check saves. |
| Where the work stands | `node "$sdk" status <project>` |
| Publish or update | `node "$sdk" publish <project>` |

Keep the absolute SDK path, keep one stable path for the project, and keep output files outside it.

## When to publish

- The person asked to publish, asked for a link, or gave you only the Toymix build link: publish after the checks. New works are public by default. Use `--private` when they want it only for themselves.
- The person did not mention publishing: finish and show the preview. Then ask one question: publish it for everyone, publish it only for them, or keep it on this computer. Say that the Toymix app can open and change it only after it is published, and that private is enough for that.
- The person asked for local files only: do not sign in and do not upload.
- Later, "publish it" or "update it" is enough. Find the project, run `status`, then `publish`.

If the command prints an authorization link and code, keep it running and show both to the person. They check the account and approve in their own browser. Do not click Allow, sign in for them, read the credential directory, print a token or ask for a password. Signing in allows this computer to act for the account. It is not a decision to publish.

## What `status <project>` can say

| State | Meaning | Next step |
| --- | --- | --- |
| `not_signed_in` | The project is here. Nothing was compared. | `login` to compare, or `publish` |
| `local_only` | Never published from this folder. The phone cannot see it. | Ask, then `publish` |
| `synced` | The computer and the phone have the same version. | Edit in either place |
| `local_changes` | This folder has changes that are not published. | `publish` updates the same work |
| `changed_elsewhere` | The work has a newer version, for example from the phone. | `pull` into a new directory before you edit |
| `conflict` | Both changed. | `pull`, bring the local change into that copy, publish from it |
| `upload_unresolved` | The last upload did not finish. | Run the same `publish` command again |
| `not_online` | The work was deleted or turned off. | The local project is intact. Ask the person. |

`publish` refuses to replace a newer version. Use `--overwrite` only after the person chooses that. Use `--game <u-ID>` only to connect a folder to a work of theirs that you identified. Never publish an update as a new work.

## Remix

`publish --allow-remix` lets other people make their own copy from the project. `--no-remix` stops new copies. Without a flag the choice stays; it starts off. Pass `--allow-remix` only when the author asks for it and has the right to share every file. Tell them what it means: other people can read, change and publish versions of the source with credit, and copies that already exist stay.

## Finish

Lead with the play link, then say who can play it, where it is on the phone (Toymix, My games) and how to change it next: in the app, in the box under the game, or here. For a public work, open the returned play URL as a guest. For a private work, verify owner access only. Then give the ID, version, SDK release, the checks you ran and what you could not check. Eligibility for recommendations does not guarantee a placement.

The optional historical `SKILL.md` is included for compatibility.
