# Parity with direct competitors (equivalent screens)

| Element | Capitol Trades | Quiver | Unusual Whales | Coattails |
|---|---|---|---|---|
| Trade/filing feed, newest first | yes | yes | yes | build: /filings |
| Filter by status/type | type, size | none | type | build: mirrored, queued, no live market |
| Filter by stock | issuer search | ticker search | ticker search | build: token filter |
| Search by lawmaker | yes | yes | yes | build: /filings and /lawmakers |
| Sortable columns | yes | yes | no | build: /lawmakers and /filings, sort in URL |
| Days from trade to disclosure | yes | no | no | build: feed, profile, directory |
| Amount range | yes | yes | yes | build |
| Owner (self, spouse, joint) | yes | no | no | build: slip and profile |
| Link to source document | trade page | no | icon | build: House PDF on every row and slip |
| Summary totals strip | yes | no | no | build: /filings, /lawmakers, /treasury |
| Lawmaker profile page | yes | yes | yes | build: /lawmakers/[slug] |
| Return since trade or disclosure | no | excess return | no | build: since first close after disclosure |
| Price sparkline | no | no | no | build: per pick |
| Share card per lawmaker and filing | no | no | no | build: Open Graph images |
| Party and photo | yes | yes | yes | skip: the Clerk index carries neither; district shown |
| Senate | yes | yes | yes | skip: Senate eFD refuses non-browser clients |
| Pagination | yes | no | see all | skip: the feed is a few hundred rows, filters narrow it |
| Wallet connect and pay in | no | no | no | build: chrome and /fund |
| Reconciled treasury holdings | no | no | no | build: /treasury |
