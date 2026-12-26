#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const requiredDocs = [
  "README.md",
  "docs/SELF-HOST.md",
  "docs/SETUP-GUIDE.md",
  "docs/VALIDATION.md",
];
const secretVariable = /(?:^|_)(?:API_?KEY|SECRET|TOKEN|PASSWORD|PASSWD|PRIVATE_?KEY|CREDENTIALS?)(?:_|$)/i;
const expectedKey = "META_API_KEY";
const normalizedExpectedKey = expectedKey.replaceAll("_", "");

function showHelp() {
  console.log(`Usage: node scripts/validate-repo.mjs [--help]

Check repository Markdown links, environment examples, and required docs.
Requires Node.js 20 or newer. No dependencies are required.`);
}

function relativePath(file) {
  return path.relative(root, file).split(path.sep).join("/");
}

function collectMarkdown(directory) {
  if (!fs.existsSync(directory)) return [];

  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectMarkdown(fullPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      files.push(fullPath);
    }
  }
  return files;
}

function collectEnvExamples(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === ".next") {
      continue;
    }

    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectEnvExamples(fullPath));
    } else if (entry.isFile() && entry.name === ".env.example") {
      files.push(fullPath);
    }
  }
  return files;
}

function stripCode(line, fenceState) {
  const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
  if (fenceState.marker) {
    if (
      fenceMatch &&
      fenceMatch[1][0] === fenceState.marker[0] &&
      fenceMatch[1].length >= fenceState.marker.length &&
      /^[ \t]*$/.test(fenceMatch[2])
    ) {
      fenceState.marker = null;
    }
    return "";
  }
  if (fenceMatch) {
    fenceState.marker = fenceMatch[1];
    return "";
  }
  if (/^(?: {4}|\t)/.test(line)) return "";
  return line.replace(/(^|[^\\])(`+).*?\2/g, "$1");
}

function parseDestination(line, openParen) {
  let index = openParen + 1;
  while (/\s/.test(line[index] ?? "")) index += 1;

  if (line[index] === "<") {
    const end = line.indexOf(">", index + 1);
    return end === -1 ? null : { destination: line.slice(index + 1, end), end: end + 1 };
  }

  const start = index;
  let depth = 0;
  while (index < line.length) {
    const char = line[index];
    if (char === "\\") {
      index += 2;
      continue;
    }
    if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      if (depth === 0) break;
      depth -= 1;
    } else if (/\s/.test(char) && depth === 0) {
      break;
    }
    index += 1;
  }
  return { destination: line.slice(start, index), end: index };
}

function parseBareDestination(line, start) {
  let index = start;
  while (/\s/.test(line[index] ?? "")) index += 1;
  if (line[index] === "<") {
    const end = line.indexOf(">", index + 1);
    return end === -1 ? null : line.slice(index + 1, end);
  }
  const destinationStart = index;
  while (index < line.length && !/\s/.test(line[index])) {
    if (line[index] === "\\") index += 1;
    index += 1;
  }
  return line.slice(destinationStart, index);
}

function markdownDestinations(line) {
  const destinations = [];
  const definition = line.match(/^\s{0,3}\[[^\]]+\]:\s*/);
  if (definition) {
    const destination = parseBareDestination(line, definition[0].length);
    if (destination) destinations.push(destination);
  }

  for (let index = 0; index < line.length; index += 1) {
    if (line[index] !== "]") continue;
    let backslashCount = 0;
    for (let previous = index - 1; previous >= 0 && line[previous] === "\\"; previous -= 1) {
      backslashCount += 1;
    }
    if (backslashCount % 2 === 1) continue;

    let openParen = index + 1;
    while (/\s/.test(line[openParen] ?? "")) openParen += 1;
    if (line[openParen] !== "(") continue;

    const parsed = parseDestination(line, openParen);
    if (parsed?.destination) destinations.push(parsed.destination);
    if (parsed) index = parsed.end;
  }
  return destinations;
}

function checkMarkdownLinks(errors) {
  const markdownFiles = [
    path.join(root, "README.md"),
    ...collectMarkdown(path.join(root, "docs")),
  ];

  for (const file of new Set(markdownFiles)) {
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) continue;
    const fenceState = { marker: null };
    let pendingReferenceDefinition = false;
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((sourceLine, index) => {
      const line = stripCode(sourceLine, fenceState);
      if (!line.trim()) return;

      const destinations = markdownDestinations(line);
      if (pendingReferenceDefinition) {
        if (/^\s+\S/.test(line)) {
          const continuationDestination = parseBareDestination(line, 0);
          if (continuationDestination) destinations.unshift(continuationDestination);
        }
        pendingReferenceDefinition = false;
      }

      const referenceDefinition = line.match(/^\s{0,3}\[[^\]]+\]:\s*(.*)$/);
      if (referenceDefinition && !referenceDefinition[1].trim()) {
        pendingReferenceDefinition = true;
      }

      for (const rawDestination of destinations) {
        const destination = rawDestination.replace(/\\([\\`*_{}[\]()#+.!|>~-])/g, "$1");
        if (
          !destination ||
          destination.startsWith("#") ||
          destination.startsWith("//") ||
          /^[a-z][a-z\d+.-]*:/i.test(destination)
        ) {
          continue;
        }

        const targetPart = destination.split(/[?#]/, 1)[0];
        let decodedTarget;
        try {
          decodedTarget = decodeURIComponent(targetPart);
        } catch {
          errors.push(`${relativePath(file)}:${index + 1}: invalid URL escape in link "${destination}"`);
          continue;
        }
        if (!decodedTarget) continue;

        const target = decodedTarget.startsWith("/")
          ? path.resolve(root, `.${decodedTarget}`)
          : path.resolve(path.dirname(file), decodedTarget);
        const pathFromRoot = path.relative(root, target);
        const staysInRepository =
          pathFromRoot !== ".." &&
          !pathFromRoot.startsWith(`..${path.sep}`) &&
          !path.isAbsolute(pathFromRoot);
        let isResolvedDestination = false;
        if (staysInRepository) {
          try {
            const targetStat = fs.statSync(target);
            isResolvedDestination = targetStat.isFile() || targetStat.isDirectory();
          } catch {
            // Report missing and inaccessible targets uniformly as unresolved links.
          }
        }
        if (!isResolvedDestination) {
          errors.push(
            `${relativePath(file)}:${index + 1}: relative link "${destination}" does not resolve to an existing file or directory`,
          );
        }
      }
    });
  }
}

function levenshtein(left, right) {
  const row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const current = row[j];
      row[j] = Math.min(
        row[j] + 1,
        row[j - 1] + 1,
        previous + (left[i - 1] === right[j - 1] ? 0 : 1),
      );
      previous = current;
    }
  }
  return row[right.length];
}

function isPlaceholder(value) {
  return /^(?:placeholder|replace(?:[-_ ]with)?|your(?:[-_ ]|$)|example(?:[-_ ]|$)|changeme|change[-_ ]?me|set[-_ ]?me|insert|todo|<[^>]+>|\$\{[^}]+\})/i.test(
    value,
  );
}

function checkEnvExamples(errors) {
  const files = collectEnvExamples(root);
  let rootKeyFound = false;

  for (const file of files) {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, index) => {
      const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_.-]*)\s*=\s*(.*?)\s*$/);
      if (!match) return;

      const [, name, rawValue] = match;
      let value = rawValue.trim();
      if (value.startsWith("#")) {
        value = "";
      } else {
        const quotedValue = value.match(/^(['"])(.*?)\1(?:\s+#.*)?$/);
        value = quotedValue ? quotedValue[2].trim() : value.replace(/\s+#.*$/, "").trim();
      }
      const normalizedName = name.toUpperCase().replaceAll("_", "");

      if (file === path.join(root, ".env.example") && name === expectedKey) {
        rootKeyFound = true;
      }
      if (
        name !== expectedKey &&
        levenshtein(normalizedName, normalizedExpectedKey) <= 2
      ) {
        errors.push(
          `${relativePath(file)}:${index + 1}: expected the exact variable name ${expectedKey}; found possible misspelling "${name}"`,
        );
      }
      if (secretVariable.test(name) && value && !isPlaceholder(value)) {
        errors.push(
          `${relativePath(file)}:${index + 1}: secret-looking variable "${name}" has a non-placeholder value`,
        );
      }
    });
  }

  if (!rootKeyFound) {
    errors.push(`.env.example:1: required variable ${expectedKey} is missing`);
  }
}

function main() {
  if (process.argv.slice(2).includes("--help")) {
    showHelp();
    return;
  }

  if (Number(process.versions.node.split(".")[0]) < 20) {
    console.error(
      `scripts/validate-repo.mjs:1: requires Node.js >=20 (current version: ${process.versions.node})`,
    );
    process.exitCode = 1;
    return;
  }

  const errors = [];
  for (const doc of requiredDocs) {
    const fullPath = path.join(root, doc);
    if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
      errors.push(`${doc}:1: required documentation file is missing`);
    }
  }

  checkMarkdownLinks(errors);
  checkEnvExamples(errors);

  if (errors.length > 0) {
    for (const error of errors) console.error(error);
    console.error(`Repository validation failed with ${errors.length} error(s).`);
    process.exitCode = 1;
    return;
  }
  console.log("Repository validation passed.");
}

main();
