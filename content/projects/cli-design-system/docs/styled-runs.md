---
title: Styled runs
---

A styled case describes what each cell looks like, not which escape bytes produced it. Two implementations can paint the same cells with differently ordered codes; both pass.

```
{fg=79}{/}{fg=16 bg=79}MERGED{/}{fg=79}{/}
```

- A run opens with `{attrs}` and closes with `{/}`. Text outside a run has no attributes.
- Attributes, always in this order and separated by one space: `fg=N`, `bg=N` (ANSI 256 indices), then `b` for bold. `{b}` is bare bold, which the terminal may repaint with its own bold colour; `{fg=252 b}` is inked bold, opted into per use ([system](https://github.com/kud/cli-design-system/blob/HEAD/foundations/system.md#interaction-model)).
- Adjacent cells with the same attributes form one run. A change of attributes closes the run and opens the next.
- Resets that change nothing visible are not represented.
- A line never ends in spaces, inside a run or out. Padding at the end of a line is trimmed, so the styled text still equals the plain text.

To check an implementation, render the case with colour forced at the case's depth, decode its escape codes into this notation, and compare strings.
