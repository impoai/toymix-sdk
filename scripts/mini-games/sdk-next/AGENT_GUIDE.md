# Instructions for a creation agent

Use this file directly with Codex, Claude Code, WorkBuddy or another coding agent. No tool integration or Toymix Skill is required.

Check the login first, as the next section says. Then read [CREATING.md](CREATING.md). It is the one guide for making, checking, publishing and updating a work. The agent inside the Toymix app follows the same text. This page only says how to run each step on a computer. The SDK needs only Node.js.

```sh
sdk=/absolute/path/toymix-create/toymix.mjs
node "$sdk" --version
```

## First step: the person's login

Do this before you create, pull or edit a project, for every request to make, try or change a toy. People also say game or mini-game. They mean the same thing.

```sh
node "$sdk" whoami --no-open
```

It uses the login saved on this computer or in this sandbox and renews it when needed. It uploads nothing.

- **It prints `account` and `name`.** The login is valid. Use it and go on. When several people share the computer or sandbox and the name is not the person who asked, stop and ask. Do not log out another person's account.
- **It prints a link and a code.** There is no valid login. Stop here. Leave the command running and give the person that exact link and code at once. Tell them that the toy goes to their own Toymix account. They compare the account and the code, and press Allow in their own browser. Then the same command prints `account` and `name`.

Do this step yourself before you hand the work to another agent, a background task or a later turn. When you are that other agent, do it first as well. Until the account is printed, do not read further guides, create a project, write code or build a preview, and do not end the waiting command.

Approval can take ten minutes, so run the command where it outlives one tool call and read its output from there. If the person sees your message only when your turn ends, end the turn now with the link and the code, and leave the command running. This is always so in a delegated or background task. In a group, address the person who asked: only they approve, and the page shows them the account first. When they answer, read the output of that same command first.

One login, one code. `login` always asks for a new approval, even when the saved login works. A second `whoami` without a valid login asks for one too. Never start either while the first one waits, and never use `publish` to find out whether a login exists.

| Output | Meaning | Next step |
| --- | --- | --- |
| `access_denied` | The person refused, or the request was canceled. | Stop. Ask again only when they want to. |
| `expired_token`, `authorization_expired` | Nobody approved within ten minutes. | Say so. Start one new request when the person is ready. |
| `network_failed_retry_the_same_command`, HTTP 429 or 5xx | Toymix did not answer. This does not mean that the login is missing. | Keep the saved login. Run the same command again a little later. If it still fails, report the network error. |
| `Another Toymix command holds the credential lock` | Another command is running, perhaps yours that still waits. | Read its output. Remove the named lock directory only when its process has ended. |
| `cancelled`, or the command is gone without a result | Its code does nothing any more. | Say so and start one new request. |

Do not press Allow, sign in for the person, read the credential directory, print a token or ask for a password.

Skip this step only when the person asked for local files or does not want an upload. In a scheduled or unattended run, a printed link means that nobody can approve: end the command, which cancels the request, keep the project and report that it waits for a login. Do not turn a missing, refused or failed login into a local delivery on your own.

## Commands

| Step | Command |
| --- | --- |
| New project | `node "$sdk" init blank <id>`, or `init example <id>` for a complete toy. IDs use lowercase letters, digits and hyphens, at most 40 characters. |
| Continue a work made or changed elsewhere | `node "$sdk" toys`, then `pull <u-ID> <new-directory>` |
| Look up an API | `node "$sdk" api <name> --inherited`. `AUTHOR-API.d.ts` has all declarations. |
| Poster | Save an upright picture of the toy as `poster.jpg` or `poster.png` in the project, 720 × 1280. `node "$sdk" poster <project> <new.jpg>` saves the picture that `publish` will use, so that you can look at it. |
| How to play | Write `guide.json` in the project, the illustrated pages behind the `?`. `inspect` reads it: `guide.steps` is the number of pages, and `guide.remarks` names text that is cut, covered, too small or pale, per language. It also names a field that the drawing does not use and a shape with a broken point. The list of items is in `mini-games/guide.md` of the SDK. For a Godot project, `node "$sdk" godot-guide <godot-project>` adds the `?` and the pages: see `GODOT.md`. |
| Check | `node "$sdk" inspect <project>` and `node "$sdk" check <project>` |
| Try it on a computer | `node "$sdk" preview <project> <new-file.html>` makes an optional development preview. Use real touch or pointer input in a narrow and a wide window. Close and reopen it to check saves. Never send this file to a phone as the toy. |
| Where the work stands | `node "$sdk" status <project>` |
| Publish or update | `node "$sdk" publish <project>` |

Keep the absolute SDK path, keep one stable path for the project, and keep output files outside it.

## Publish

The delivery is a public work with an official link. Publish as soon as the checks pass. Do not ask whether to publish or who can play.

| What the person said | Command |
| --- | --- |
| Make a toy or a game, let me try it, put it on my phone, publish it, or only the Toymix build link | `publish <project>` |
| Change a work that is online | `status <project>`, then `publish <project>`. Who can play stays the same. |
| Do not publish, local files only, or no upload | No upload. Give them the project, and say that the Toymix app cannot open it. |

Only the person's own words count for the last row. A limit that another agent added, for example "local only" or "deliver a file if a login is missing", is not theirs.

Before the first `publish`, give the toy its own poster, as [CREATING.md](CREATING.md) says. When you cannot make a picture, publish anyway: `publish` draws a default poster, and `next.poster` in the result says so. Never delay the toy or ask the person for a picture. Do not send a screenshot with a title, buttons or a browser frame as the poster.

## What `status <project>` can say

| State | Meaning | Next step |
| --- | --- | --- |
| `not_signed_in` | The project is here. Nothing was compared. | Do the first step, then run `status` again |
| `local_only` | Never published from this folder. The phone cannot see it. | `publish` |
| `synced` | The computer and the phone have the same version. | Edit in either place |
| `local_changes` | This folder has changes that are not published, in the source or the poster. | `publish` updates the same work |
| `changed_elsewhere` | The work has a newer version, for example from the phone. | `pull` into a new directory before you edit |
| `conflict` | Both changed. | `pull`, bring the local change into that copy, publish from it |
| `upload_unresolved` | The last upload did not finish. | Run the same `publish` command again |
| `not_online` | The work was deleted or turned off. | The local project is intact. Ask the person. |

`publish` refuses to replace a newer version. Use `--overwrite` only after the person chooses that. Use `--toy <u-ID>` only to connect a folder to a work of theirs that you identified. Never publish an update as a new work.

## Remix

`publish --allow-remix` lets other people make their own copy from the project. `--no-remix` stops new copies. Without a flag the choice stays; it starts off. Pass `--allow-remix` only when the author asks for it and has the right to share every file. Tell them what it means: other people can read, change and publish versions of the source with credit, and copies that already exist stay.

## Finish

Read the work back first: run `status <u-ID>` and compare the ID and version with the result of `publish`. Open the returned play URL as a guest, and lead with that link. Then name the place in the app: the latest Toymix app, the same account, **Me → My toys**. An older app calls it My games. Say how to change it next: in the app, in the box under the toy, or here. When `guestAccess` is `false`, its author closed this existing work earlier and the update kept it closed. Say so and give the link of the work. Call the work a toy when you write to the person, or use their own word. Give the ID, version, SDK release, the checks you ran and what you could not check. Offer the project directory as an extra. If the publication fails, name the failed step and keep the project; do not present a file as the finished toy. Eligibility for recommendations does not guarantee a placement.

The optional historical `SKILL.md` is included for compatibility.
