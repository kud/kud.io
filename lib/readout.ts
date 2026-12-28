// Program output laid out in columns ("failed   Test, in npm test"), read line
// by line so a narrow screen can wrap each line under its own column.

// The label opening a line, one or two words then a run of spaces: "failed" in
// "failed   Test". Empty when the line has none.
export const labelOf = (line: string): string =>
  /^\S+(?: \S+)?(?= {2,}\S)/.exec(line)?.[0] ?? ""

// Each line with the column its text starts at, in characters.
export const splitLines = (
  output: string,
): Array<{ text: string; hang: number }> =>
  output
    .replace(/\n$/, "")
    .split("\n")
    .map((text) => ({
      text,
      hang:
        labelOf(text).length +
        /^ */.exec(text.slice(labelOf(text).length))![0].length,
    }))
