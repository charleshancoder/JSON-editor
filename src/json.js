export function parseJson(source) {
  try {
    return { value: JSON.parse(source), error: null };
  } catch (error) {
    const position = error.message.match(/(?:position\s+|at\s+)(\d+)/i)?.[1];
    if (position === undefined) {
      const lineAndColumn =
        error.message.match(/line\s+(\d+)\s+column\s+(\d+)/i);
      if (lineAndColumn) {
        const line = Number(lineAndColumn[1]);
        const column = Number(lineAndColumn[2]);
        const offset = getSourceOffset(source, line, column);
        return {
          value: undefined,
          error: {
            message: error.message,
            line,
            column,
            offset,
          },
        };
      }
      return { value: undefined, error: { message: error.message } };
    }

    const offset = Number(position);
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
  let offset = 0;
  for (let index = 0; index < line - 1 && index < lines.length; index += 1) {
    offset += lines[index].length + 1;
  }
  return Math.min(offset + Math.max(column - 1, 0), source.length);
}
