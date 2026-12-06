# Releasing

How Guidebellum is versioned and how a release is made.

## What a release is

The site is deployed from `main` whenever a pull request is merged. A release does not put anything live. It gives a state of the site a number, says in [CHANGELOG.md](CHANGELOG.md) what changed since the one before, and leaves a tag to go back to.

A release is made when there is something worth telling: a feature is finished, the data of a game update is in, or a few fixes have gathered. Not every merge is one. A small change waits for the next ones and goes out with them.

## Version numbers

The numbers follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html), read for a site instead of a library. What a visitor relies on takes the place of the public API: the addresses of the pages and the links people have shared.

| Number | Goes up when | Examples |
| --- | --- | --- |
| Major, `2.0.0` | Something a visitor relies on stops working | A page's address is gone with no redirect. A board link shared earlier no longer opens as it did. |
| Minor, `1.1.0` | There is something new to use | A page. A feature on a page. The data of a game update. |
| Patch, `1.0.1` | Something is put right, or a page behaves a little differently | A bug. A wrong number. Wording. What a page shows when it is first opened. |

A release takes the highest number its changes call for. A number is never used twice.

What changed for a visitor decides the number, not the title of the pull request. A `feat` that only adjusts a page that was already there is a patch. Release 1.2.0 was numbered before this was settled and would be 1.1.1 today.

## The changelog

[CHANGELOG.md](CHANGELOG.md) follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

- It is written for a visitor: what they can do now, or what was wrong and is right. It is not a list of commits.
- Each release has a date and its changes under Added, Changed, Fixed or Removed.
- It is written when the release is made, from the pull requests merged since the last tag. Every pull request is one commit on `main` with a Conventional Commit title, so `feat` goes under Added or Changed and `fix` under Fixed. A change no visitor can see, such as a refactor, is left out.

## Making a release

1. See what was merged since the last release, and pick the number from it.

   ```bash
   git switch main && git pull
   git log --oneline v1.0.0..main
   ```

2. On a branch named `chore/release-1.1.0`, set the version and write the release's section in the changelog. Point the `[unreleased]` link at the new tag, in the sentence and at the foot of the file, and add a link for the new version there.

   ```bash
   npm version 1.1.0 --no-git-tag-version
   ```

3. Open a pull request titled `chore: release 1.1.0` with those two changes and nothing else, and merge it.

4. Tag the merged commit and push the tag. The tag is annotated, and its name is the version with a `v` before it.

   ```bash
   git switch main && git pull
   git tag -a v1.1.0 -m "Guidebellum 1.1.0"
   git push origin v1.1.0
   ```

5. Publish the release on GitHub, titled with the tag. Its notes are the release's section of the changelog, with a link to the comparison with the release before.

   ```bash
   gh release create v1.1.0 --verify-tag --title "v1.1.0" --notes-file notes.md
   ```

## Rules

- A tag is never moved or deleted. A release that went out wrong is put right by the next patch release.
- The version in `package.json` is the last release. It changes only in a release's pull request.
- A release is tagged on `main` and nowhere else.
