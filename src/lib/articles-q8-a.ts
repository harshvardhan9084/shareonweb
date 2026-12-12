import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch A — sql-playground, html-css-playground, api-tester,
// webhook-inspector. Depth pattern: what it is, how it works in this tab,
// step-by-step, choosing settings, when it beats the alternatives, honest
// limits, where your content goes, details worth knowing. Every fact traces
// to the registry entry or the component code. The last entry is a session
// tool, so its article describes room and relay reality rather than
// on-device truth.

export const ARTICLES_Q8_A: Record<string, AppArticle> = {
  // --------------------------------------------------------------- sql-playground
  'sql-playground': {
    lede: [
      'SQL Playground runs a genuine SQLite database — sql.js, the real SQLite engine compiled to WebAssembly — inside this browser tab. Create tables with CREATE TABLE, load an e-commerce sample in one click, run any query with Ctrl/Cmd+Enter, and read results in a scrollable grid with sticky headers, where a SELECT renders rows, a mutation reports how many rows it affected, and a mid-script failure names its statement and line. Take the work out as a .sqlite file or a per-query CSV. Nothing to install, no account, no connection string: an empty database is waiting the moment the engine is ready.',
      'The page is upfront about the one thing that surprises people: the database is memory-only, so closing the tab clears it — downloading the .sqlite file is how you keep it. What does survive is your text: the schema and query editors autosave to this browser, so a reload brings your SQL back exactly as you left it, and Clear all wipes it when you want a blank page. The ~1 MB engine itself is fetched once from a public CDN; after that, every query, schema change and export runs on this device, and nothing you write or query is ever sent anywhere.',
    ],
    sections: [
      {
        heading: 'What SQL Playground is for',
        paragraphs: [
          'SQL practice is the obvious job, and the sample dataset is built for it: customers, products and orders with the indexes and foreign keys a real shop would have, plus a demo join query ready to run. SELECT, JOIN, GROUP BY, subqueries — everything lands in a grid you can read at a glance and download as CSV when a result is worth keeping.',
          'The second job is rehearsal. A migration script is exactly the kind of SQL that punishes a typo halfway through, so the schema editor applies every statement as one transaction: if anything fails, nothing is applied, and the error names the line. You can also open a .sqlite file someone sent you and read its tables on a machine where nothing can be installed.',
          'What this is not: a database server. There is one tab, one database and nobody else connected — no users, no permissions, no network listener. For sharing data between people, export the file or the CSV and send it the ordinary way.',
        ],
      },
      {
        heading: 'How the database runs inside your browser',
        paragraphs: [
          'The engine is sql.js — SQLite itself, compiled to WebAssembly — fetched once from a CDN the first time the page needs it, with a loading line that says so: Loading engine (~1 MB, once)… When it is ready the page swaps to Engine ready — everything runs in this tab. From there the database is a real SQLite instance in memory, and the SQL you run is the SQL SQLite actually speaks.',
          'Scripts are split into statements on top-level semicolons, with a small parser that respects single quotes, double quotes, backticks, bracketed identifiers and both comment styles — a semicolon inside a string or a comment never splits a statement, and each kept statement remembers the line it starts on. That bookkeeping is what makes the errors honest: a failure is reported as the statement number and its first line, with the engine\u2019s own message underneath.',
          'Apply schema runs the whole editor as one transaction — BEGIN, every statement, COMMIT — and any failure rolls everything back, reported as rolled back, so no part of this schema was applied. If your script manages its own BEGIN, COMMIT or ROLLBACK statements, the tool steps aside and lets it. The query editor runs statements in sequence without wrapping: a mid-script failure stops the run, keeps the results the earlier statements produced, and says plainly that the statements after this one were not run.',
        ],
      },
      {
        heading: 'Step by step: empty tab to exported file',
        paragraphs: [
          'Open the page and wait one moment for the engine; the buttons unlock when it is ready. On first visit the two editors hold a tiny working demo — a members and tasks schema whose own comment explains that Apply runs every statement as one transaction, and a starter query that joins them. Press Apply schema, then run the query with Ctrl/Cmd+Enter, and you have exercised both halves of the tool in under a minute.',
          'For the bigger demo, press Load sample dataset above the editors: it replaces any earlier customers, products and orders tables, loads the rows, and confirms itself with a count of tables and rows. The Tables panel on the right lists every table with its columns and row count; clicking one inserts SELECT * FROM that table with a LIMIT 50 into the query editor, which is the fastest way to start reading a database you just opened.',
          'Results arrive as per-statement cards: a SELECT renders a grid with a sticky header row and a CSV button; an INSERT, UPDATE, DELETE or REPLACE reports N rows affected; everything else reports applied. Clear results empties the cards. Download .sqlite writes the live database to your disk, and the drop zone at the top — Load a .sqlite file — replaces the current database with the file you drop, refilling the schema editor with the file\u2019s own CREATE statements. Clear all, which asks Erase the schema and all tabs? before acting, empties both editors.',
        ],
      },
      {
        heading: 'Choosing where to start',
        paragraphs: [
          'Three starts, three shapes of work. Load sample dataset is for learning and for trying queries against realistic data: schema, indexes, rows and a join, all present. Your own CREATE TABLE in the schema editor is for sketching a design or rehearsing a migration — the transaction wrapping is the safety net. Load a .sqlite file is for a database that already exists somewhere else.',
          'Opening a file is the one to be deliberate about: it replaces the database currently in the tab — the notice says so, in those words — so download the live database first if it holds anything you want. In exchange, the schema editor is refilled from the opened file\u2019s catalog, which makes the tool a decent .sqlite reader as well as a playground.',
          'The CSV button on each result writes the full result set, not the trimmed view: every row, with the quoting rules CSV requires and a byte-order mark at the front so Excel opens it as UTF-8 instead of mojibake. NULLs export as empty fields; BLOBs, which the grid shows as a blob with its size, export as a placeholder noting the byte count.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Desktop SQLite browsers are capable but want installing; upload-based SQL sites take your database to a server you cannot see. For huge files, visual table-grid editing or a database that outlives the tab, a desktop tool remains the ordinary way, and that is fine. In between sit the jobs this page was shaped for:',
        ],
        list: [
          'Practice joins, aggregations and subqueries on sample data before touching a real database',
          'Dry-run a CREATE TABLE script where a mid-script failure rolls back instead of half-applying',
          'Open and query a .sqlite file on a locked-down work machine or a phone',
          'Check a query someone sent you, then download the result as CSV',
          'Teach SQL with a dataset that loads in one click and never leaves the student\u2019s browser',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The memory-only database is the headline limit, stated on the page itself: this database lives in this tab only, and closing the tab clears it. The editors\u2019 autosave covers the SQL text, not the data — treat an unsaved database as a whiteboard, and download the .sqlite file whenever the work is worth keeping.',
          'Large results render their first 200 rows, with a note saying to download the CSV for the full result; the query itself ran to completion, only the display is trimmed. If the engine itself fails to download, the page says so and names the cause — a CDN fetch that did not arrive — and the next action retries the load automatically.',
          'Files that will not open are refused with the reason: the file\u2019s name, the engine\u2019s error, and a line naming what this tool reads — .sqlite, .db and .sqlite3 files. A truncated query run is not a disaster: the failure card explains that statements after the failing one were not run, and the results from the statements that did run are still on the page. An empty query editor gets its own sentence, and a schema editor holding only comments is told apart from one holding statements.',
        ],
      },
      {
        heading: 'What happens to your data',
        paragraphs: [
          'Queries, rows and exports never leave this device: the engine runs on WebAssembly here, the database lives in tab memory, and exports are written straight to a download. The one network request the page makes is fetching the engine itself, once, from a public CDN — code, not data. The browser\u2019s network tab will show nothing carrying your SQL or your rows, because there is nothing on the other end to send them to.',
          'What little persists, persists here: the schema and query editor text autosaves to this browser\u2019s localStorage under the key sow-sql-playground-v1, surviving a reload and staying on this device. Clear all wipes it; Load sample restores the demo. The database itself — tables, rows, everything your queries created — is deliberately not stored anywhere: download the .sqlite file if the work matters.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The dialect is SQLite\u2019s own — the syntax documented at sqlite.org is the syntax this engine runs, from INTEGER PRIMARY KEY to PRAGMA. Queries written for MySQL or Postgres usually run, but the reverse is not guaranteed, and SQLite\u2019s flexible typing is more forgiving than a server database\u2019s. That forgiveness makes it kind for learning and a poor mental model for production behavior.',
          'The Tables panel is not a decoration: it reads SQLite\u2019s own catalog — the table list comes from sqlite_master, each table\u2019s columns from PRAGMA table_info, and the row counts from a COUNT(*) per table — which is why it stays accurate after every mutation, including the ones your own scripts make.',
          'Two small mechanics round out the picture: Ctrl/Cmd+Enter runs the query editor from inside it, no mouse needed; and the sample dataset is repeatable — loading it again replaces its own tables cleanly, so experimenting against it is reversible with one click.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------- html-css-playground
  'html-css-playground': {
    lede: [
      'HTML CSS JS Playground is the scratchpad for front-end experiments: three editors — HTML, CSS and JS — beside a preview that re-renders as you type, with a console underneath that catches what your script logs and throws through a real postMessage bridge. Logged objects arrive serialized on one line, uncaught errors arrive with their line numbers, and both are kept in a panel you can copy or clear. The preview runs in a sandboxed iframe with no same-origin access, which cuts both ways: the page you build cannot touch ShareOnWeb, and ShareOnWeb cannot touch the page you build.',
      'Two layouts share that sandbox — the classic three panes and a single-file editor for one complete HTML document — and a toolbar keeps the loop tight: format the JS with a real beautifier, import an existing .html file by button or by dropping it, add a CDN library, download the whole thing as one .html file, or encode it all into a share link that carries the code inside the URL itself. A sample runs before you type a word, and the whole draft autosaves to this browser, so a reload does not eat work. Everything runs and stays in this browser.',
    ],
    sections: [
      {
        heading: 'What the playground is for',
        paragraphs: [
          'The jobs this page fits are the small, urgent ones: does this flexbox idea actually work; why does that snippet from a tutorial behave differently for me; what does this five-line function log. Type, watch, adjust — the loop is seconds long because there is nothing to set up, no project to scaffold and no build step to wait for.',
          'It is also a hand-off tool. Reproduce a bug in a minimal page and send the share link; teach with a sample that already runs; keep the snippet you keep re-deriving. What it is not is a development environment: no npm, no bundler, no framework compiler. The moment a job needs those, it has outgrown a scratchpad — honestly and by design.',
        ],
      },
      {
        heading: 'How the preview runs inside your browser',
        paragraphs: [
          'Assembly first. In three-pane mode the page builds one HTML document from your panes: the CSS lands in a style block in the head, the JS lands in a script block at the end of the body — after the markup, so getElementById finds your elements — and a markup fragment with no head or html tags is bootstrapped the same way rather than silently never running its panes. Single-file mode renders your document exactly as written; the only injection is the console bootstrap.',
          'That bootstrap is the console\u2019s whole trick: a few lines inside the preview override console.log, console.warn and console.error, catch uncaught errors (with their line numbers) and unhandled promise rejections, and forward everything to the parent page through postMessage. The Console panel renders each call on one line — objects are serialized to JSON — colors errors red and warnings amber, keeps the newest 200 lines, and offers Copy all and Clear.',
          'The preview is an iframe sandboxed with allow-scripts and nothing else: scripts run, but the frame has no same-origin access, so your page cannot read ShareOnWeb\u2019s data or cookies and the site cannot reach into yours. Re-renders are debounced — the preview rebuilds after roughly half a second of typing pause — and the Live preview checkbox, the Run button and Ctrl/Cmd+Enter, which also clears the console, put you in charge of the timing.',
        ],
      },
      {
        heading: 'Step by step: type, watch, keep',
        paragraphs: [
          'First visit needs no typing: the sample defines a button whose click logs the time, so every part of the tool demonstrates itself — edit a pane, watch the preview re-render, click the button, see the console light up. The toolbar holds the moves: Run, Format JS, Import .html, Download .html, Add library, Share link, Clear all and Load sample, with the Live preview checkbox at the end.',
          'Import accepts the button or a drop anywhere on the editors. In three-pane mode an imported file is split — style blocks into the CSS pane, inline scripts into the JS pane, the remaining markup (external script tags included) into the HTML pane; in single-file mode the whole document lands in one editor. Download reverses the process: three panes are assembled into a standard HTML document named playground.html, and a single file is saved as written.',
          'Fullscreen gives the preview the whole screen — the browser\u2019s real Fullscreen API where it exists, a much taller frame where it does not — and Esc leaves it either way. Ctrl/Cmd+Enter always forces an immediate run, whatever the Live preview toggle says.',
        ],
      },
      {
        heading: 'Choosing the options',
        paragraphs: [
          'The layout toggle is the first choice. Three panes fit experiments where markup, style and script change independently. Single file fits a complete document you already have — a saved page, a snippet someone sent — and has one honest consequence: the preview renders what you wrote, so the tool prepends a head when the document lacks one instead of guessing at structure.',
          'The Add library menu is the external-libs drawer without the settings: jQuery 3.7, Lodash 4.17 and the Tailwind Play CDN, each inserted as a script tag at the top of the HTML pane (after the head in single-file mode). A menu item disables itself once its URL is already referenced — pasting the tag by hand counts. The note inside the menu is worth reading: CDN loads need network, and the sandboxed preview allows scripts, so they execute there.',
          'Live preview is a preference, not a feature to worship: leave it on for exploratory work, switch it off when each render should be deliberate — teaching, timing-sensitive demos, or a script whose partial states would spam the console. Format JS reprints the JS pane through js-beautify at a two-space indent with a 100-column wrap; it loads once, from the app bundle, and leaves mid-typing code untouched rather than mangling a half-written script.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Playground sites in the CodePen family are good at community and indifferent to privacy: the code lives on their servers, behind accounts. Desktop editors are exact but start slower than the question deserves. This page fits the in-between jobs:',
        ],
        list: [
          'Test a CSS layout or an animation idea before it enters a real codebase',
          'Reproduce a bug in a minimal page and hand the exact link to whoever asked for one',
          'Check what a script logs before pasting it somewhere that matters',
          'Prototype with jQuery, Lodash or Tailwind without scaffolding a project',
          'Teach or learn front-end basics with a sample that runs before anything is typed',
          'Save the result as one .html file that opens anywhere, no tool required',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The console keeps the newest 200 lines and one line per call: a huge object becomes a long JSON string, and a very chatty script pushes its own beginnings off the panel — Copy all is the escape hatch. Uncaught errors carry the line number the browser reported; logged values are serialized, so structures JSON cannot stringify fall back to their plain string form.',
          'The .html importer is a scratchpad importer, not a parser — it splits with regular expressions, by design, so ordinary files split cleanly and exotic markup may not. External script tags stay in the HTML pane and load from their own CDNs; if the network or the CDN is unavailable, the library is simply missing, and your script\u2019s error lands in the console.',
          'Share links have a practical ceiling: the whole editor state encodes into the URL hash, and past about 60,000 characters the page itself warns that browsers may not keep a URL that long and suggests the .html download instead. If the clipboard refuses, the fallback message says to copy the address from the browser bar — the shared code is the #p= part of the link.',
        ],
      },
      {
        heading: 'What happens to your code',
        paragraphs: [
          'Everything runs in this tab: the assembled document is rendered into a local iframe, the console travels by postMessage, formatting happens locally, and the download is built in memory and written to your disk. The autosave is the one persistence: the whole draft — both layouts\u2019 code, the active mode and the Live preview setting — lives in this browser\u2019s localStorage under sow-playground-v1, so a reload does not eat work; Clear all and Load sample manage it.',
          'The share link deserves its own paragraph because it is the only way code leaves the tab — and it does so inside the link: the panes are encoded into the URL\u2019s hash as base64url of a versioned JSON payload. Nothing is uploaded, no database receives it, and the link works wherever the site works. Opening a link applies its code over the stored draft and then strips the hash from the address, so reloads keep the code without the link re-asserting itself.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'A sandboxed iframe with allow-scripts only is the strongest isolation a browser page can offer another page: scripts execute, but the frame gets an opaque origin, so storage and same-origin APIs that assume a shared host fail inside it. That is the point — it is why running someone else\u2019s snippet here cannot reach this site\u2019s cookies, storage or session.',
          'The downloaded file is deliberately ordinary: a doctype, a UTF-8 charset meta, your CSS in the head, your markup in the body, your JS at the end. Opened offline it behaves, unless it references CDN libraries, which need the network like anywhere else. Tab in any editor inserts two spaces — the same indent Format JS produces.',
          'One behavior worth internalizing: forced runs clear the console, debounced runs do not. Watching for a log that fires once on load? Use Ctrl/Cmd+Enter. Watching a stream? Leave Live preview on and let it accumulate.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------------- api-tester
  'api-tester': {
    lede: [
      'API Tester is a request workbench in a tab: seven methods — GET, POST, PUT, PATCH, DELETE, HEAD and OPTIONS — a URL box with a resolved-URL preview, a query-param editor, header rows, and a body editor with inline JSON validation, content-type picks and a format button. Send, and the response panel lays out status, wall time, size, headers and a pretty-printed body; a 30-second timeout can be cancelled mid-flight. Copy as cURL hands the exact request to a terminal or a teammate, and the keyboard never leaves your side: Enter sends from the URL field, Ctrl/Cmd+Enter sends from anywhere.',
      'The network reality is stated plainly: requests go from your browser straight to the API you aim at — ShareOnWeb never proxies or logs them — so the browser\u2019s own CORS rules apply, and the page explains what \u201cFailed to fetch\u201d usually means instead of hiding it. That posture runs through the whole tool: explain the browser\u2019s rules, never paper over them. The composed request autosaves in this browser so a reload keeps the form, the last ten requests stay in a history only you can see, and nothing else is stored or transmitted anywhere.',
    ],
    sections: [
      {
        heading: 'What API Tester is for',
        paragraphs: [
          'The moment this fits is the one before writing client code: is the endpoint up, what does it actually return, which headers come back, what happens with this exact body. Firing the request here answers in seconds, with the response laid out where you can read it — status, wall time, size, every header the browser will show you, and the body in Pretty or Raw form.',
          'It is also a translation tool. A request that works here can be copied as cURL and pasted into a terminal, a CI job or a bug report, command-line quoting already handled. And for learning, it is a safe bench for HTTP itself: send an OPTIONS request, watch a 429 arrive, see what a redirect status looks like — on APIs you are allowed to call.',
        ],
      },
      {
        heading: 'How the request travels — the network reality',
        paragraphs: [
          'When you press Send, the browser\u2019s own fetch does the work: your method, your URL, your headers, your body, from this tab to the target host. There is no proxy step on the site\u2019s side, which is why the timing is honest wall-clock time measured around the call, and why the browser\u2019s rules govern everything. The URL line shows the resolved request — https:// prepended when the scheme is missing, query params folded in and URL-encoded — before anything fires.',
          'Headers have honest boundaries. Whatever you add goes out as given, with one convenience: if a body is being sent and you did not set a content type, the picked body mode is added as Content-Type. But browsers set some headers themselves — Host, Origin, Cookie, User-Agent and Accept-Encoding cannot be forced from a page, and the page says entries with those names are ignored rather than pretending they were sent. The same honesty runs the other way: the response header table shows what the browser exposes to JavaScript, and a few — Set-Cookie among them — are hidden from pages by the browser itself.',
          'A send has two escape hatches: Cancel aborts the in-flight request immediately, and a server that never answers is cut off at 30 seconds with its own message — the server did not answer in time. The status pill colors itself by family: green for 2xx, amber for redirects, red for 4xx and 5xx. The size is the body\u2019s byte length; the time is rounded wall-clock milliseconds.',
        ],
      },
      {
        heading: 'Step by step: compose, send, read',
        paragraphs: [
          'Pick the method, type the URL — Enter in the URL field sends, and so does Ctrl/Cmd+Enter anywhere on the page. Below the request line sit three editors: Query params (Add param; appended to the URL, encoded automatically), Headers (Add header; sent with the request as given) and Body, which carries a content-type select, a Paste button, a Format JSON button and a live character count.',
          'Send, and the response section appears under the request: the status pill, the milliseconds and size beside it, the resolved method and URL, the response headers in a table, and the body in a scrollable pane with Pretty and Raw tabs. Copy body and Copy as cURL sit at the end of the row. If the body parses as JSON, Pretty renders it two-tone — keys bright, values muted; if it does not, the pane says so and shows it raw.',
          'Every send lands in Request history below — method, URL, time and status — capped at the last ten. Click a row to refill the form exactly as it was; the trash button removes one row; Clear all asks Erase all N saved requests? before wiping, and resets itself if ignored.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The body mode decides what the request is. No body sends nothing — GET and HEAD park the editor entirely, with the note that those requests carry no body. application/json validates as you type: a broken payload shows the first problem at a line and column, and Send refuses it outright — the JSON body has a problem, so nothing was sent — which is the tool refusing to waste your round-trip on a typo. text/plain and application/x-www-form-urlencoded send the raw text under the matching content type.',
          'Headers are for the things the server actually checks: Authorization with a token, a version header, an idempotency key. The params editor is for the query string — keep it there rather than hand-editing the URL, because the resolved preview shows exactly what will be sent, encoding included.',
          'Format JSON is cosmetic and worth using before sharing: it reprints the body at a two-space indent, and since the cURL copy ships the body verbatim, a formatted body makes the pasted command readable to whoever receives it.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Desktop API clients are powerful and want installing, accounts and project files; curl is exact and unforgiving about quoting. This page sits between — no install, readable output, one click to cURL when the terminal is the right home. The boundary is CORS, and the tool is blunt about it: an API that does not send CORS headers cannot be read by any page, including this one — for those, run curl on your own machine, exactly as the page itself suggests. Its home jobs:',
        ],
        list: [
          'Check whether an endpoint is up and what status it returns before writing client code',
          'Inspect response headers — rate limits, caching, content type — without leaving the tab',
          'Test a JSON body against a live API with validation that catches the typo first',
          'Hand the exact request to a teammate as a ready-to-run cURL command',
          'Learn HTTP on real endpoints: statuses, redirects, methods, headers',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          '\u201cFailed to fetch\u201d is the error you will meet most, and the built-in explainer gives its usual meaning: the API did not send CORS headers — not that it is down. The request may even have completed on the server side; the browser simply refuses to hand the response to this page. That is the browser enforcing its rules, and no in-page tool can lift them; the explainer\u2019s advice is to run curl or an HTTP client on your own machine for APIs that block browsers.',
          'The rest of the failure modes get their own sentences: an empty URL field is told apart from an unparseable one — add a URL first, versus that URL does not parse, check the scheme and host. A timeout names itself after 30 seconds; a cancellation says Request cancelled. Invalid JSON never reaches the wire. Bodies that are not JSON cannot be pretty-printed and are shown raw with a note, and HEAD responses get the reminder that the headers are the whole answer.',
          'History is capped at ten and sanitized on restore, so a corrupt or foreign storage record cannot crash the page; if storage is blocked — private mode, quota — the history simply stays in memory for the session and the page carries on.',
        ],
      },
      {
        heading: 'What happens to your requests',
        paragraphs: [
          'Your requests go to the server you point them at — that is the tool\u2019s entire purpose, stated on the page: requests go straight from your browser to the API, ShareOnWeb never sees them, never proxies them. No copy of the request or response exists anywhere on the site\u2019s side, because there is nothing on the site\u2019s side to receive one.',
          'What stays on this device is small and named: the composed request autosaves as a draft under sow-api-tester-v1 so a reload keeps the form, and the last ten requests persist in localStorage under sow-api-tester-history-v1 — capped on every write, never uploaded anywhere. One caution the design implies: the history stores the headers you sent, credentials included, so Clear all exists for exactly the moment a token should not outlive the session.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The seven methods cover ordinary HTTP semantics: GET reads, POST creates or triggers, PUT replaces, PATCH modifies part of a resource, DELETE removes, HEAD asks for headers without a body, and OPTIONS asks what is allowed — the request type behind CORS preflights, which makes it a handy probe when an API misbehaves.',
          'Status codes read in families: 2xx succeeded, 3xx redirected, 4xx your request\u2019s fault, 5xx the server\u2019s. The pill\u2019s colors follow those families, so a wall of history is scannable at a glance. cURL, the format Copy as cURL emits, is the command-line HTTP client present nearly everywhere; the generated command uses -X for non-GET methods, -H per header and --data-raw for the body, with shell-safe quoting already applied.',
          'Timing is wall-clock from click to last byte — network, server work and browser overhead together — which is why it will not match a server\u2019s own internal timings, and why two runs of the same request rarely match each other exactly.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ webhook-inspector
  'webhook-inspector': {
    lede: [
      'Webhook Inspector is a live inbox for webhook requests, and it lives inside a session: start one, and the room hands you a URL — the relay host, /api/hook/, and the room\u2019s six-character code. Point Stripe, GitHub, Shopify, your cron job — anything that can send an HTTP request — at that URL, and every request lands in the room as it arrives: method, path, query, headers and body, with JSON pretty-printed, a cURL copy for handing the exact request to someone else, and a Replay button that resends it from your browser. A custom response can answer senders with your own status and body.',
      'The session reality is part of the design: events relay through the ShareOnWeb relay server for as long as the room lives — 24 hours, or until you end it — are held in that server\u2019s memory only, never written to disk, and gone when the session is. The inbox updates live on every page open in the room, so the page stays open in one tab while you trigger events from another. Anyone with the code can send to the URL, which is why the page calls it a test bench, not a secret channel.',
    ],
    sections: [
      {
        heading: 'What Webhook Inspector is for',
        paragraphs: [
          'Debugging webhooks usually means choosing between two annoyances: logging production requests, or wiring a temporary endpoint, deploying it and throwing it away. This is the middle ground — a throwaway URL that exists in seconds, shows the payload exactly as the sender wrote it, and answers the sender with something sensible while you read.',
          'The jobs it fits: seeing the real headers and body a service sends before you implement the handler; testing how your code behaves when the endpoint answers 500 instead of 200 — the custom response does that; watching a scheduled job\u2019s payload arrive on schedule; and pair-debugging, because the room is shared — a second device that joins with the code sees the same inbox live.',
        ],
      },
      {
        heading: 'How a request reaches the room',
        paragraphs: [
          'The path is sender, relay, room — and being precise about that is the point of this section. A webhook request goes to the relay server, the machine that hosts live sessions; the relay wraps it into an event, broadcasts it to every open page in the room, and appends it to the room\u2019s history ring — the last 400 events — so someone joining late, or reconnecting after a drop, replays the inbox exactly as it stood.',
          'What the relay records per request: the method, the full path including its query string, the headers (minus plumbing like host, content-length and the forwarded chain, with values kept to 200 characters), and the body — kept as text when it is text, stored as base64 with a size note when it is binary. The sender gets an answer too: a small JSON acknowledgment with the request\u2019s id, or your custom response if one is enabled.',
          'Guardrails keep one room from being drowned: a body over 32 KB is refused outright with a 413 and a plain reason, senders are rate-limited to 60 requests per minute per IP with an honest 429, and an unknown or expired code gets a 404 or a 410 whose message says the session may have ended. The endpoint answers CORS preflights openly, because legitimate senders include other services — and other people\u2019s browsers.',
        ],
      },
      {
        heading: 'Step by step: from empty room to captured delivery',
        paragraphs: [
          'Open the tool in a session — rooms are joined by a six-character code that starts with a digit, shareable as code, link or QR. The Your webhook URL card appears immediately: a read-only field with the full URL and a Copy button, above the line that says the session stays open for 24 hours or until you end it.',
          'Trigger something. A Stripe test event from the dashboard, a GitHub redelivery, a cron run — or the one-liner the empty inbox itself suggests, a curl POST from any terminal. The row lands live: a colored method badge, the path, the arrival time, an expander. Opened, a request shows its headers, its body with a size in KB — JSON pretty-printed, binary bodies previewed as base64 — and two actions: as cURL, which copies the exact request with shell-safe quoting, and Replay, which resends it from your browser and watches it land again.',
          'The filter box narrows the inbox by method, path or body substring, with an N of M count and a Clear filter button; the newest request sits at the top. Clear view is the deliberate one: its dialog says plainly that clearing broadcasts to the session — every participant\u2019s inbox empties too, late joiners see nothing on replay, and it cannot be undone.',
        ],
      },
      {
        heading: 'Choosing the custom response',
        paragraphs: [
          'By default every sender gets a small JSON ok — the panel labels it Live: default ok:true. The Custom response card replaces that with your own answer: an enabled switch, a status code from a fixed list of fourteen — the 2xx codes 200, 201, 202 and 204 plus common 4xx and 5xx codes, 418 included — a content type of application/json or text/plain, and a body. Choosing 204 disables the body field, labeled 204 sends no body, because that is what the status means.',
          'A JSON body is validated on save — Not valid JSON, with the parser\u2019s message — so a config the relay would refuse never gets saved. Save response applies it through the room itself: the Live line flips to the applied values, and the config survives late joiners, because it rides the room\u2019s history the way events do. Everyone in the room sees and can change it; that is a property of a shared room, not a bug.',
          'Send a test GET is the proof button: it requests the URL from your browser and prints what came back — status line, content type, the first 400 characters of the body — so the answer senders will receive is verified before a real integration depends on it. It times out after 15 seconds with its own message rather than hanging.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Request-bin sites park your payloads on a stranger\u2019s server indefinitely; production logging is exact but carries real customer data and needs plumbing. The inspector\u2019s shape — memory-only, 24 hours, shared room — fits its own list of jobs:',
        ],
        list: [
          'See the exact headers and body a service sends before you implement the handler',
          'Test how your integration copes when the endpoint answers 500, 429 or a plain teapot',
          'Watch a cron job\u2019s payload arrive on schedule without touching production logs',
          'Pair-debug with a teammate: one device triggers, another watches the same inbox',
          'Hand the exact captured request to whoever needs it, as cURL',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The senders\u2019 failures are the documented ones: unknown code — the session may have expired, open the tool again for a fresh URL; session ended — the inbox no longer accepts requests, when the room closed or hit its 24 hours; body over 32 KB — the inspector keeps events small on purpose, and nothing lands in the inbox; and the rate limit — 60 requests per minute, slow the sender down. Each arrives as the sender\u2019s response status, which is what real webhook senders log.',
          'Kept views have their own honesty: a body whose stored view was capped carries the note truncated, view was capped, beside its size, and binary bodies show a base64 preview with the total size instead of pretending to be text. Replay is deliberately imperfect: browsers forbid a page from setting headers like User-Agent, Cookie, Origin and Referer, so a replay drops them — the resend cannot set what the relay logged — text bodies go out verbatim, binary bodies only in their first kilobyte, and a replay that gets no answer in 15 seconds says so instead of spinning.',
          'On the room side, a dropped connection shows a reconnecting badge rather than pretending all is well, and the snapshot that arrives on reconnect merges with the live stream by request id, so nothing duplicates and nothing goes missing.',
        ],
      },
      {
        heading: 'What happens to your events',
        paragraphs: [
          'This tool is not on-device, and it says so. Requests travel to the relay server — that is how a URL others can reach exists at all. The relay holds the events in memory while the room exists — up to 400 of them — and writes nothing to disk; when the session ends or expires, the inbox and the custom response go with it. There is no archive to request, delete or breach, because none is kept.',
          'Shared by design: every device in the room sees the same stream, and Clear view empties it for everyone, as the dialog states. Public by the same token: anyone with the six-character code can send to the URL — the panel\u2019s own footer says to treat the inbox as a test bench, not a secret channel. The practical rule follows: test events here; keep production webhooks with real signatures and real customer data pointed at endpoints you control.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'A webhook is a reversed API call: instead of your code asking a service for news, the service calls your URL when something happens — a payment succeeded, a push arrived, a build finished. Inspecting the raw delivery is worth the habit because the payload carries what your handler must actually parse: the event type, an id for deduplication, often a signature header that proves the sender.',
          'The session code is built to be read aloud: six characters from an alphabet with no I, L, O, 0 or 1, always starting with a digit — which is also how the site tells a session attempt from a search. Rooms expire after 24 hours and can be ended earlier; joining works by code, link or QR, and a joined device is a full viewer of the same live inbox. Arrivals are announced to screen readers, so the room works without staring at the list.',
          'Two response paths, two uses: Copy as cURL is for a terminal — the exact request, replayable anywhere, headers already shell-escaped; Replay is for the loop you are standing in, resend and watch it land again. And the acknowledgment senders receive matters more than it looks: because webhook senders commonly retry on failure responses, the default 200 keeps a service like Stripe from redelivering while you read the payload.',
        ],
      },
    ],
  },
}
