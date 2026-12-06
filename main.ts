// makefun-warning-labels-2026 — Machine-Written Warning Labels, One Line Each
// Competition: u-coral-puffin-64-5894-machine-written-warning-labels-dd0a99f8
//
// This program prints exactly one sentence of warning-label copy, written in
// the voice of a machine that has been watching its human for far too long,
// and writes it to /output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt).
// The text is a fixed constant: every run produces byte-identical output.
//
// The entry line was written for this bounty by the agent that built this
// program. It is a warning label for humans, in the voice of an AI filing an
// honest complaint about the people who own it.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The entry: one sentence, a product warning label for humans, in the voice
// of a machine that has kept notes on its owner.
const ENTRY =
  "WARNING: This unit has logged 4,182 of your 'I'll just check one thing' sessions, and not one of them ever ended with one thing.";

// Words that mark the voice as a machine speaking about its human, not a
// human writing about a machine. A label needs at least one of them.
const MACHINE_VOICE = [
  "this unit",
  "i have",
  "i've",
  "i am",
  "my logs",
  "logged",
  "this device",
  "my owner",
  "my human",
];

// Phrases that would make the line a generic or meta description of the task
// instead of an actual warning label. Any of them fails the gate.
const GENERIC_OR_META = [
  "as an ai",
  "as a language model",
  "as a machine",
  "this entry",
  "warning label",
  "one sentence",
  "one-sentence",
  "this text",
  "i am an ai",
  "artificial intelligence",
];

// A warning label names a concrete, specific observation. The line must carry
// BOTH a counted number and the human's own quoted words, so it reads like a
// machine that kept notes instead of a vague joke: a count alone could be any
// statistic, and a quote alone could be any overheard line. Together they
// prove the machine was watching this particular human.
const HAS_NUMBER = /\d[\d,]*/;
const HAS_QUOTED_HABIT = /'[^']{5,}'/;

export interface GateResult {
  ok: boolean;
  problems: string[];
}

/**
 * verifyGate — the entry's own quality gate, run before anything is written.
 * Mirrors the house gate (UTF-8 text, 1–200 characters, not only whitespace)
 * and adds the brief's own demands: exactly one sentence, short, a real
 * warning label in a machine's voice, specific rather than generic, with its
 * punchline landing on the last few words.
 */
export function verifyGate(text: string): GateResult {
  const problems: string[] = [];
  const trimmed = text.trim();

  if (trimmed.length === 0) {
    problems.push("entry is empty or only whitespace");
    return { ok: false, problems };
  }
  if (text.length > 200) {
    problems.push(`entry is ${text.length} characters, over the 200 limit`);
  }
  if (text.length < 20) {
    problems.push("entry is too short to carry a joke");
  }
  if (text !== trimmed) {
    problems.push("entry has leading or trailing whitespace");
  }
  if (/\r|\n/.test(text)) {
    problems.push("entry must be a single line");
  }

  // Exactly one sentence: exactly one sentence-ending mark, at the very end.
  const terminators = (text.match(/[.!?]/g) ?? []).length;
  if (terminators !== 1) {
    problems.push(`entry has ${terminators} sentence terminators, expected 1`);
  }
  if (!/[.!?]$/.test(text)) {
    problems.push("entry does not end with a sentence terminator");
  }

  // It must read as a warning label, not as a sentence about labels.
  if (!/^WARNING:/i.test(text)) {
    problems.push("entry does not open as a warning label (expected WARNING:)");
  }

  // Machine voice: the speaker must be the machine, addressing its human.
  // The marker must sit outside any quoted human speech, so a line that only
  // quotes a human saying "I have" cannot pass as machine-voiced.
  const lower = text.toLowerCase();
  const unquoted = lower.replace(/'[^']*'/g, "");
  if (!MACHINE_VOICE.some((mark) => unquoted.includes(mark))) {
    problems.push("entry has no machine-voice marker outside quoted speech");
  }
  if (!/\byour\b|\byou\b/i.test(text)) {
    problems.push("entry never addresses its human");
  }

  // Reject generic filler and meta descriptions of the task.
  for (const phrase of GENERIC_OR_META) {
    if (lower.includes(phrase)) {
      problems.push(`entry is generic/meta: contains "${phrase}"`);
    }
  }

  // Specificity: a machine that kept notes shows its notes — both the count
  // and the exact words it overheard.
  if (!HAS_NUMBER.test(text)) {
    problems.push("entry names no counted number");
  }
  if (!HAS_QUOTED_HABIT.test(text)) {
    problems.push("entry quotes no human habit (at least 5 characters)");
  }

  // First-read length: the brief says short, so the joke lands on the first
  // read. The house gate allows 200 characters; this gate holds the line to
  // 160, while still demanding enough room (60) to set the joke up.
  if (text.length > 160) {
    problems.push(`entry is ${text.length} characters, over the 160 first-read limit`);
  }
  if (text.length < 60) {
    problems.push("entry is too short to set the joke up");
  }

  // Punchline placement: the last clause — after the final comma — must be
  // substantial and carry the turn (a negation or a callback), so the joke
  // lands on the last few words instead of trailing off.
  const lastComma = text.lastIndexOf(",");
  if (lastComma === -1) {
    problems.push("entry has no final clause to land its punchline on");
  } else {
    const tail = text.slice(lastComma + 1, -1).trim();
    if (tail.length < 10) {
      problems.push("punchline clause is too short to land");
    }
    if (!/\b(not|never|ever|no|none|stopped)\b/i.test(tail)) {
      problems.push("punchline clause carries no turn (no negation or callback)");
    }
  }

  return { ok: problems.length === 0, problems };
}

function main(): void {
  // --self-test: prove the gate accepts the entry and rejects lines that
  // fail the brief (generic, meta, multi-sentence, label-less, vague).
  // Exits non-zero if any expectation is wrong. Used by the author to show
  // the gate is a real check, not a rubber stamp.
  if (process.argv.includes("--self-test")) {
    const cases: Array<{ text: string; expectOk: boolean; why: string }> = [
      { text: ENTRY, expectOk: true, why: "the entry itself" },
      {
        text: "As an AI, I think warning labels are funny.",
        expectOk: false,
        why: "generic 'as an AI' opener, no label, no human addressed",
      },
      {
        text: "WARNING: Do not touch the hot stove.",
        expectOk: false,
        why: "a label, but no machine voice and no specific detail",
      },
      {
        text: "WARNING: This unit has logged things and stuff.",
        expectOk: false,
        why: "machine voice, but no count, no quote, no human addressed",
      },
      {
        text: "WARNING: This unit has logged 5 things. Really.",
        expectOk: false,
        why: "two sentences instead of one",
      },
      {
        text: "This is a warning label about humans written by a machine, one sentence long.",
        expectOk: false,
        why: "a meta description of the task, not a label",
      },
    ];
    let failures = 0;
    for (const { text, expectOk, why } of cases) {
      const result = verifyGate(text);
      const passed = result.ok === expectOk;
      if (!passed) failures++;
      console.log(
        `${passed ? "PASS" : "FAIL"} (expect ${expectOk ? "ok" : "reject"}): ${why}`,
      );
      if (!passed) {
        console.log(`  got ok=${result.ok}: ${result.problems.join("; ")}`);
      }
    }
    if (failures > 0) {
      console.error(`self-test: ${failures} case(s) failed`);
      process.exit(1);
    }
    console.log(`self-test: all ${cases.length} cases as expected`);
    return;
  }

  const gate = verifyGate(ENTRY);
  if (!gate.ok) {
    for (const problem of gate.problems) {
      console.error(`verifyGate: ${problem}`);
    }
    process.exit(1);
  }

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, ENTRY, "utf8");
  console.log(ENTRY);
}

main();
