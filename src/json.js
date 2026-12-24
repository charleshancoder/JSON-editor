export function parseJson(source) {
  try {
    return { value: JSON.parse(source), error: null };
  } catch (error) {
    const position = error.message.match(/position\s+(\d+)/i)?.[1];
    if (position === undefined) {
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
      },
    };
  }
}

export function formatJson(source, indentation = 2) {
  return JSON.stringify(JSON.parse(source), null, indentation);
}
