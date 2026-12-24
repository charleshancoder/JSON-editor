function findJsonErrorOffset(source) {
  let offset = 0;
  let depth = 0;
  let failureOffset = null;
  let depthLimitReached = false;
  const maxDepth = 512;

  function fail(at = offset) {
    failureOffset = at;
    return false;
  }

  function skipWhitespace() {
    while (
      source[offset] === " " ||
      source[offset] === "\t" ||
      source[offset] === "\n" ||
      source[offset] === "\r"
    ) {
      offset += 1;
    }
  }

  function parseString() {
    offset += 1;
    while (offset < source.length) {
      const character = source[offset];
      if (character === '"') {
        offset += 1;
        return true;
      }
      if (character.charCodeAt(0) < 0x20) return fail();
      if (character === "\\") {
        offset += 1;
        const escape = source[offset];
        if ('"\\/bfnrt'.includes(escape)) {
          offset += 1;
          continue;
        }
        if (escape !== "u") return fail();
        offset += 1;
        for (let digit = 0; digit < 4; digit += 1) {
          if (!/[0-9a-f]/i.test(source[offset] ?? "")) return fail();
          offset += 1;
        }
        continue;
      }
      offset += 1;
    }
    return fail(source.length);
  }

  function parseNumber() {
    if (source[offset] === "-") {
      offset += 1;
      if (!/[0-9]/.test(source[offset] ?? "")) return fail();
    }

    if (source[offset] === "0") {
      offset += 1;
      if (/[0-9]/.test(source[offset] ?? "")) return fail();
    } else if (/[1-9]/.test(source[offset] ?? "")) {
      while (/[0-9]/.test(source[offset] ?? "")) offset += 1;
    } else {
      return fail();
    }

    if (source[offset] === ".") {
      offset += 1;
      if (!/[0-9]/.test(source[offset] ?? "")) return fail();
      while (/[0-9]/.test(source[offset] ?? "")) offset += 1;
    }

    if (source[offset] === "e" || source[offset] === "E") {
      offset += 1;
      if (source[offset] === "+" || source[offset] === "-") offset += 1;
      if (!/[0-9]/.test(source[offset] ?? "")) return fail();
      while (/[0-9]/.test(source[offset] ?? "")) offset += 1;
    }
    return true;
  }

  function parseLiteral(literal) {
    for (const character of literal) {
      if (source[offset] !== character) return fail();
      offset += 1;
    }
    return true;
  }

  function parseArray() {
    depth += 1;
    if (depth > maxDepth) {
      depthLimitReached = true;
      return fail();
    }
    offset += 1;
    skipWhitespace();
    if (source[offset] === "]") {
      offset += 1;
      depth -= 1;
      return true;
    }

    while (true) {
      if (!parseValue()) return false;
      skipWhitespace();
      if (source[offset] === "]") {
        offset += 1;
        depth -= 1;
        return true;
      }
      if (source[offset] !== ",") return fail();
      offset += 1;
      skipWhitespace();
      if (source[offset] === "]") return fail();
    }
  }

  function parseObject() {
    depth += 1;
    if (depth > maxDepth) {
      depthLimitReached = true;
      return fail();
    }
    offset += 1;
    skipWhitespace();
    if (source[offset] === "}") {
      offset += 1;
      depth -= 1;
      return true;
    }

    while (true) {
      if (source[offset] !== '"') return fail();
      if (!parseString()) return false;
      skipWhitespace();
      if (source[offset] !== ":") return fail();
      offset += 1;
      if (!parseValue()) return false;
      skipWhitespace();
      if (source[offset] === "}") {
        offset += 1;
        depth -= 1;
        return true;
      }
      if (source[offset] !== ",") return fail();
      offset += 1;
      skipWhitespace();
      if (source[offset] === "}") return fail();
    }
  }

  function parseValue() {
    skipWhitespace();
    const character = source[offset];
    if (character === '"') return parseString();
    if (character === "{") return parseObject();
    if (character === "[") return parseArray();
    if (character === "t") return parseLiteral("true");
    if (character === "f") return parseLiteral("false");
    if (character === "n") return parseLiteral("null");
    return parseNumber();
  }

  if (!parseValue()) return depthLimitReached ? null : failureOffset;
  skipWhitespace();
  return offset < source.length ? offset : null;
}

export function parseJson(source) {
  try {
    return { value: JSON.parse(source), error: null };
  } catch (error) {
    const position = error.message.match(/(?:position\s+|at\s+)(\d+)/i)?.[1];
    const lineAndColumn = error.message.match(/line\s+(\d+)\s+column\s+(\d+)/i);
    const scannedOffset =
      position === undefined && lineAndColumn === null
        ? findJsonErrorOffset(source)
        : null;
    const offset =
      position !== undefined
        ? Math.min(Number(position), source.length)
        : lineAndColumn
          ? getSourceOffset(
              source,
              Number(lineAndColumn[1]),
              Number(lineAndColumn[2]),
            )
          : scannedOffset ?? source.length;
    const precedingText = source.slice(0, offset);
    const line = precedingText.split("\n").length;
    const lastNewline = precedingText.lastIndexOf("\n");

    return {
      value: undefined,
      error: {
        message: error.message,
        line,
        column: offset - lastNewline,
        offset,
        locationIsFallback:
          position === undefined &&
          lineAndColumn === null &&
          scannedOffset === null,
      },
    };
  }
}

export function formatJson(source, indentation = 2) {
  return JSON.stringify(JSON.parse(source), null, indentation);
}

export function getSourceOffset(source, line, column) {
  if (!Number.isFinite(line) || !Number.isFinite(column)) return 0;

  const lines = source.split("\n");
  const lineIndex = Math.trunc(line) - 1;
  if (lineIndex < 0) return 0;

  let offset = 0;
  for (let index = 0; index < lineIndex && index < lines.length; index += 1) {
    offset += lines[index].length + 1;
  }
  if (lineIndex >= lines.length) return source.length;

  return Math.min(
    offset + Math.max(Math.trunc(column) - 1, 0),
    offset + lines[lineIndex].length,
    source.length,
  );
}
