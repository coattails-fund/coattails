# References (captured 2026-12-11 with ui-craft refshot.py)

## Capitol Trades: trades feed (direct competitor)

Screenshot: refs/capitoltrades-trades-1440.png
Tokens: refs/capitoltrades-trades-1440.tokens.json

What the screen is: the trade feed people check daily. Columns Politician, Issuer, Published, Traded, Filed after, Owner, Type, Size, Price, row arrow to a trade page.
Move worth stealing: dense 56px rows with a two-line cell (name 13px w600 over party/chamber 11px), "Filed after N days" as its own sortable column, sortable headers at 11px uppercase w600, table runs full 1352px width of a 1440 viewport. h1 is only 18px/25.2px w500: the table is the page, not the title.
Numbers: right aligned price, dates stacked day over year. Primary action: the row itself.
What not to take: the near-black ground, 15 filter dropdowns before any data, avatar photos we do not have.

## Capitol Trades: politicians directory

Screenshot: refs/capitoltrades-politicians-1440.png
Tokens: refs/capitoltrades-politicians-1440.tokens.json

What the screen is: one card per lawmaker with trades, issuers, volume, last traded.
Move worth stealing: every lawmaker is a page and the directory shows four figures per person (13px w600 over 11px label); search by name sits first (36px tall input). Stat strip of five totals (18px figure, 11px label) above the list gives scale in one line.
Numbers: counts and volume, no performance: our gap to exploit is return since disclosure, which they do not rank.
What not to take: 320x264px photo cards that fit 12 people per screen, party colour as decoration, dark theme.

## Quiver Quantitative: Congress dashboard (direct competitor)

Screenshot: refs/quiver-viewport-1440.png
Tokens: refs/quiver-viewport-1440.tokens.json

What the screen is: recent trades table plus long-short strategy chart.
Move worth stealing: two search boxes (politician, stock) above the feed; the last column is excess return of the stock since the transaction, coloured, which turns a filing list into a scoreboard. h1 Figtree 28px w500, body 16px, table rows 68px with name over chamber.
Numbers: signed percentages, green and orange-red. Primary action: search.
What not to take: the explanation paragraph above the data, upsell panels between search and table, slate-blue dark ground, a 2900px table with no pagination.

## Unusual Whales: politics overview (direct competitor)

Screenshot: refs/unusualwhales-1440.png
Tokens: refs/unusualwhales-1440.tokens.json

What the screen is: overview with most-held stocks, holdings treemap, recent trades, top-lawmaker rail.
Move worth stealing: sub-navigation of jobs (Overview, Flow, Politicians, Portfolios) so every job has a URL; each row ends in a disclosure link icon to the source; ticker and politician search side by side. Body Inter 16px, buttons radius 6px, tables 12px/19.2px.
Numbers: amount ranges with a BUY chip, filing date under the amount.
What not to take: left sidebar of 14 unrelated products, promo cards, treemap without a stated measure, watermarks across the table.

## Copy Congress: tracker landing (direct competitor on another chain)

Screenshot: refs/copycongress-1440.png
Tokens: refs/copycongress-1440.tokens.json

What the screen is: one long landing page with the tracker table embedded and a basket preview.
Move worth stealing: the stat strip of four real counts above the table, ticker filter chips with counts, rows that link to the House PDF. h1 Archivo 80px w900 tracking -2px, body 17px, button radius 6px.
How it shows the primary action: a basket marked coming soon.
What not to take: this is the nearest look to ours (cream ground #f8e9e1, rust accent #b84830, Courier Prime captions). Stay apart: cool bond-paper white instead of peach cream, no mascot, no rust, real purchases instead of a preview, one page per job instead of one scroll.

## Autopilot: copy-a-politician landing (direct competitor, off-chain)

Screenshot: refs/autopilot-1440.png
Tokens: refs/autopilot-1440.tokens.json

What the screen is: the consumer product people name when they say "copy Pelosi".
Move worth stealing: hero is one line of 5 words or fewer, then product screens immediately; Top Performers and Popular lists side by side with a coloured percent above each name make the leaderboard the argument; three-step how it works with a real object per step. h1 Satoshi 72px w700 tracking -1.44px, body 16px/24px, pill buttons 14px.
What not to take: centred hero over phone mockups, a US brokerage flow, stock imagery.

## Polymarket: leaderboard (social scoreboard, outside domain)

Screenshot: refs/polymarket-leaderboard-1440.png
Tokens: refs/polymarket-leaderboard-1440.tokens.json

What the screen is: ranked table with a segmented time window, search by name, and the sorted column underlined.
Move worth stealing: rank number, avatar disc, name, then one right-aligned figure per column; segmented control instead of dropdowns (button radius 10px, 14px w600); sort state visible in the header underline; 50px rows. h1 32px/36px w600 tracking -0.32px.
Empty and primary action: row click to profile.
What not to take: dark ground, hex addresses as names, a right rail of unrelated wins.

## Open Collective: collective budget page (community treasury, outside domain)

Screenshot: refs/opencollective-1440.png
Tokens: refs/opencollective-1440.tokens.json

What the screen is: a community treasury with money in and money out in public.
Move worth stealing: a side card with Today's balance, Total raised, Total disbursed (label 12px, figure 18px w700) beside a transaction list where each row has payer, date, signed amount and a status chip, and a View details link. h1 inter 32px/36px w700.
How it shows numbers: balance first, every line attributable. This is the model for /treasury and the sources table on /fund.
What not to take: wave header art, contributor tile mosaics, conversation threads.

## Our World in Data: grapher page (figure with provenance, outside domain)

Screenshot: refs/ourworldindata-1440.png
Tokens: refs/ourworldindata-1440.tokens.json

What the screen is: one figure with its source line printed directly under it.
Move worth stealing: "Data source:" caption under every chart at 12px with a link, download and share beside it; selection list with the value drawn as a bar behind each row. Body Lato 16px/25.6px, h2 12px uppercase tracking 1.2px.
This is how every number of ours carries its call: block number and source under the table it feeds.
What not to take: navy chrome, donation band, related-content blocks.

## ProPublica Nonprofit Explorer: filings by year (public records, outside domain)

Screenshot: refs/propublica-1440.png
Tokens: refs/propublica-1440.tokens.json

What the screen is: a public-record profile where each filing is a dated block with its figures and a link to the original document.
Move worth stealing: the entity page is a ledger of filings, newest first, each with the PDF link at the same position; serif for headings (Feature Headline 40px/44px w900), grotesque for labels, ink #303030 on #f9fafa.
This is the model for /lawmakers/[slug] and /filings/[id].
What not to take: 19px body serif for tables, year blocks that repeat the same labels thirty times.

