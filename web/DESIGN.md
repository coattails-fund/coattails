# House Money design system

Art direction: a records office, printed. Bond paper, black ink, one red stamp; every purchase is a typed slip stapled to the filing behind it.

## Tokens
| token | value | job |
|---|---|---|
| --paper | #f4f3ee | page ground |
| --sheet | #fffefb | panels, slips, rows on hover |
| --ink | #17191e | text, buttons, strong rules |
| --soft | #555a64 | secondary text |
| --rule | #dad7cd | table separators, panel edges |
| --stamp | #b3261e | the stamp, focus ring, falls |
| --up | #1d4fa0 | rises (blue ink) |
| --wash | #eae8e0 | step in tone, bar tracks |

Type: Besley (titles; a Clarendon, the face of official notices), Public Sans (UI, tables, tabular figures), Courier Prime (the typed slip, hashes, addresses).
Scale 13 / 14 / 16 / 20 / 28 / 40 in the app; landing headline up to 120.
Spacing on a 4px step. Radius 3px on every control and panel. Rows 52px.

## Components
- Slip: sheet ground, typed definition list, hard offset shadow in --rule, rotated 1deg only on the landing and the slip page.
- Stamp: double 4px --stamp border, rotated -12deg, one entry motion, still under reduced motion.
- Button: ink fill, paper text; quiet variant is an ink outline. Press scales to .97.
- Table: 13px soft headers, 52px rows, right aligned figures, rows become two-line list items under 760px.

## Refusals
Dark terminal, dark green, brass, gradients, glow, rounded icon cards, three equal feature cards, status pills on every row, party colours.
