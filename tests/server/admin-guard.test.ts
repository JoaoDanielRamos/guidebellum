import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

/**
 * Deleting an account or a strategy asks for a recent sign-in. A message from
 * the contact box is neither, and is deleted once it has been answered.
 */
const DELETES_LIGHTLY = ["deleteMessage"];

/**
 * Each action a file of server actions hands out that does not begin by
 * asking whether it is the owner asking, with what is wrong with it. An
 * action that deletes for good must also ask for a recent sign-in.
 */
function unguarded(source: string): string[] {
  const problems: string[] = [];

  for (const found of source.matchAll(/export async function (\w+)/g)) {
    const name = found[1];
    const body = bodyFrom(source, found.index + found[0].length);
    const first = body
      .replace(/^(\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)+/, "")
      .split(";")[0];

    if (!/^(const \w+ = )?await requireOwner\(/.test(first)) {
      problems.push(`${name} does not start with requireOwner`);
    } else if (
      name.startsWith("delete") &&
      !DELETES_LIGHTLY.includes(name) &&
      !/await requireOwner\(\{\s*recent: true\s*\}\)$/.test(first)
    ) {
      problems.push(`${name} deletes without a recent sign-in`);
    }
  }

  return problems;
}

/** A function's body, from where its name ends: what follows its opening brace. */
function bodyFrom(source: string, at: number): string {
  let round = 0;
  let angle = 0;
  let curly = 0;
  let pastParameters = false;

  for (let index = at; index < source.length; index += 1) {
    const character = source[index];

    if (character === "(") round += 1;
    else if (character === ")") {
      round -= 1;
      if (round === 0) pastParameters = true;
    } else if (!pastParameters) continue;
    else if (character === "<") angle += 1;
    else if (character === ">" && source[index - 1] !== "=") angle -= 1;
    else if (character === "{") {
      // A brace inside the type of what comes back is not the body's.
      if (angle === 0 && round === 0 && curly === 0) {
        return source.slice(index + 1);
      }
      curly += 1;
    } else if (character === "}") curly -= 1;
  }

  return "";
}

const GUARDED = `
"use server";

export async function setHidden(id: string, hidden: boolean): Promise<void> {
  await requireOwner();
  await hide(id, hidden);
}

export async function deleteUserAsOwner(
  username: string,
  input: { confirmation: string },
): Promise<{ gone: boolean } | Refused> {
  // Deleted for good, so the sign-in must be a recent one.
  const owner = await requireOwner({ recent: true });
  return remove(owner, username, input);
}
`;

test("actions that ask for the owner first have nothing wrong", () => {
  assert.deepEqual(unguarded(GUARDED), []);
});

test("an action that does anything before asking is named", () => {
  const late = GUARDED.replace(
    "  await requireOwner();\n  await hide(id, hidden);",
    "  await hide(id, hidden);\n  await requireOwner();",
  );
  const never = GUARDED.replace("  await requireOwner();\n", "");
  const unawaited = GUARDED.replace("await requireOwner();", "requireOwner();");

  for (const source of [late, never, unawaited]) {
    assert.deepEqual(unguarded(source), [
      "setHidden does not start with requireOwner",
    ]);
  }
});

test("an action that deletes without a recent sign-in is named", () => {
  assert.deepEqual(unguarded(GUARDED.replace("{ recent: true }", "")), [
    "deleteUserAsOwner deletes without a recent sign-in",
  ]);
  assert.deepEqual(
    unguarded(GUARDED.replace("{ recent: true }", "{ recent: false }")),
    ["deleteUserAsOwner deletes without a recent sign-in"],
  );
});

test("a message is deleted without a recent sign-in, and nothing else is", () => {
  const light = (name: string) =>
    unguarded(`
export async function ${name}(id: string): Promise<void> {
  await requireOwner();
  await remove(id);
}
`);

  assert.deepEqual(light("deleteMessage"), []);
  assert.deepEqual(light("deleteMessages"), [
    "deleteMessages deletes without a recent sign-in",
  ]);
});

test("every action of the Admin page asks for the owner first", () => {
  const source = readFileSync(
    new URL("../../app/admin/actions.ts", import.meta.url),
    "utf8",
  );

  assert.deepEqual(
    [...source.matchAll(/export async function (\w+)/g)].map(
      ([, name]) => name,
    ),
    [
      "setVerified",
      "setHidden",
      "deleteStrategyAsOwner",
      "deleteUserAsOwner",
      "replyToMessage",
      "deleteMessage",
      "refreshPages",
    ],
  );
  assert.deepEqual(unguarded(source), []);
});
