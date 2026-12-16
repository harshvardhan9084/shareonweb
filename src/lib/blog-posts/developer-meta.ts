// Developer-meta fragment of the blog corpus: the developer bench, the intent
// search, the catalog organization, and the web-syntax cheat sheet. Types come
// from ../blog-types; src/lib/blog.ts assembles the sorted POSTS array.

import type { BlogPost } from '../blog-types'

export const developerMetaPosts: BlogPost[] = [
  {
    slug: 'the-developer-bench',
    title: 'The developer bench: paste, inspect, move on',
    description:
      'JSON, regex, SQL, APIs, JWTs, webhooks and test data — the tools I keep open in tabs, with their real engines and honest guards.',
    date: '2026-12-02',
    readingMinutes: 6,
    intro:
      'Half the tools on this site exist because I needed them while building the other half. The [developer shelf](/themes/developer) and its neighbor [Data & Formats](/themes/data) are that working set, cleaned up and given pages: paste the thing, inspect it, transform it, get back to work. Nothing you paste here leaves the tab — which matters most when the thing you are inspecting is a token or a customer record. A bench is not a toolbox; it is the small set of things within arm\u2019s reach for the jobs that interrupt real work. Every one of those interruptions has the same shape: something arrived in a format, and I need to see what is inside it before I can think again.',
    sections: [
      {
        heading: 'What belongs on the bench, and why',
        paragraphs: [
          'The bench has to answer a short list of recurring jobs: format something unreadable, diff two versions of something, test a pattern, run a query, decode a token, check a schedule, undo an encoding. Those cover most of what interrupts a working day — a payload that arrived minified, a config that stopped parsing, a pattern you cannot eyeball, a cron line somebody else wrote. Anything that answers one of those jobs belongs within reach; anything else is a project, not a bench tool. Here is the set, job by job.',
          'JSON first, because everything is JSON. [JSON Formatter](/json) formats, validates and minifies — with the exact error position, because "line 1" is not an answer. [JSON Diff](/json-diff) compares two documents as a readable list or a JSON Patch; [JSON Schema Tool](/json-schema) infers a draft-07 schema from a sample or validates against one; [JSON to TypeScript](/json-to-ts) turns a document into clean interfaces, one per distinct shape; and [CSV & JSON Studio](/csv) plus [JSON to CSV](/json-to-csv) / [CSV to JSON](/csv-to-json) handle the tabular border with a real RFC 4180 parser — quoted fields, CRLF, honest line-and-column errors.',
        ],
      },
      {
        heading: 'The format zoo',
        paragraphs: [
          'XML, YAML, TOML, delimited text, markdown tables, SQL text: the shapes a config file or an export arrives in, which is why the bench keeps converters beside the inspectors. [XML Formatter](/xml-format) pretty-prints, minifies and converts XML to JSON and back; [YAML Formatter](/yaml-format) converts either direction with your indent; [TOML Converter](/toml-format) counts the dropped nulls out loud; [Delimiter Swap](/delimiter-swap) moves delimited text between comma, semicolon, tab, pipe and space; [Markdown Table Tool](/markdown-table) round-trips pipe tables to CSV, TSV, JSON or HTML; and [SQL Formatter](/sql-format) re-indents live in six dialects.',
        ],
      },
      {
        heading: 'Regex, with a worker and a budget',
        paragraphs: [
          'A pattern that works in your head and fails in production is a weekly event; pattern testing belongs on the bench. [Regex Studio](/regex) tests JavaScript regex with highlighted matches, group tables, replace preview and a pattern library — running in a worker with a stated budget, so a catastrophic pattern cannot hang your tab. [Capture Groups](/capture-groups) lays out every match\u2019s groups in one table. The guardrails are the feature: the tools name their caps (a 20,000-match stop among them) instead of pretending regex always terminates.',
        ],
      },
      {
        heading: 'SQL, APIs, tokens and webhooks',
        paragraphs: [
          '[SQL Playground](/sql-playground) runs a real SQLite database in the tab — schema, queries with Ctrl/Cmd+Enter, CSV exports, nothing to install; the database is memory-only and the page says so, with a Download .sqlite button for the artifact. [API Tester](/api-tester) fires requests from your browser and is honest that CORS is CORS — it explains the browser\u2019s rules instead of pretending to bypass them. [JWT Inspector](/jwt) decodes a token, reads its claims with expiry in your local time, and verifies signatures in-tab. [Cron Studio](/cron) parses an expression into plain English and previews its next fire times. [Webhook Inspector](/webhook-inspector) is the one session tool on the bench: a live inbox that shows incoming requests as they arrive, headers and body, with the room\u2019s 24-hour truth stated on the page.',
        ],
      },
      {
        heading: 'Test data and encodings',
        paragraphs: [
          '[ID Generator](/uuid) makes UUID v4, UUID v7 and ULID in bulk plus an inspector that decodes what an ID carries. [Fake Data Studio](/fake-data) and [Relational Data](/relational-data) generate realistic-looking, guaranteed-fake test records — reproducible from a seed — and [Placeholder Text Studio](/lorem) does filler the same honest way. The encodings sit beside them: [URL Encode & Parse](/url-encode) with errors that name the exact broken %XX, [HTML Entities](/html-entities), [Binary & Hex Text Converter](/binary), and [Hex Viewer](/hex-view) for the bytes under it all.',
        ],
      },
      {
        heading: 'A debugging walk, end to end',
        paragraphs: [
          'Take a real morning: a payment provider\u2019s webhook keeps failing, your endpoint logs say "rejected", and nobody can say why. Start by catching the request instead of guessing at it. Open [Webhook Inspector](/webhook-inspector), start a session, get the webhook URL it hands you, and point the provider\u2019s test event at it. The request lands as it arrives — method, headers and body, the JSON pretty-printed — and the first question, what they actually sent, is closed.',
          'The body looks like JSON; your server disagrees. Paste it into [JSON Formatter](/json) and the error comes back with a line and a column — a trailing comma after the amount field, invisible in the log, obvious on the page. The header carries a bearer token; copy it into [JWT Inspector](/jwt) and the claims land in a table with the expiry in your local time: the token expired an hour before the retry, a story the "rejected" line never told.',
          'Now reproduce it on purpose. The provider retries on a documented schedule; paste the cron line into [Cron Studio](/cron) and it answers in plain English — "every 5 minutes" — with the next fire times, so you know exactly when the next attempt lands. Then fire the same request yourself with [API Tester](/api-tester): when a response is blocked, the tool explains the browser\u2019s CORS rules instead of pretending them away — the difference between a blocked request and a mystery. Catch, format, decode, schedule, reproduce — five tools, one loop, and nothing you pasted left the tab.',
        ],
      },
      {
        heading: 'What a bench in a tab cannot do',
        paragraphs: [
          'The ceiling is real and worth naming. Nothing on the bench installs packages: the [SQL Playground](/sql-playground) runs a real SQLite engine, but a memory-only one — schema in, queries out, CSV export — with no extensions and no server on the other side of it. The bench cannot run servers or daemons for you either; the closest it comes is the webhook inbox, which listens for you while the tab is open.',
          'The engines are the browser\u2019s own. Regex means JavaScript regex — most patterns port cleanly, the exotic ones may not. HTTP requests obey the browser\u2019s rules, CORS included, and the tool says so rather than promising otherwise. Persistence is per-page and stated where it exists — the bench is for the work in front of you, not for archiving it. Those limits are the trade for the bench\u2019s one unbreakable property: what you paste stays in the tab. For a token, a customer record, or a dump of real user data, that trade is the whole point.',
        ],
      },
      {
        heading: 'Where I test what I build, and what the bench pairs with',
        paragraphs: [
          'The [HTML CSS JS Playground](/html-css-playground) is where quick frontend experiments run — three panes, live preview in a sandboxed frame, a console bridge for your script\u2019s logs, run on demand. When the experiment touches data formats, the bench above catches the output; that loop is most of my working day, and now it is yours too.',
          'It pairs with the rest of the catalog more tightly than it looks. The crypto half — HMAC signatures for API debugging, 2FA codes from your own secret, checksums to verify a download — lives on [the security shelf](/themes/security), and [the security post](/blog/the-security-shelf) walks that shelf. [Your browser is a real computer](/blog/your-browser-is-a-real-computer) is the why a tab can run SQLite at all; [Install it, keep it offline](/blog/install-it-keep-it-offline) keeps the bench working when the network is not; and when you cannot remember which shelf a tool lives on, type the job into the search box — [the search post](/blog/search-that-matches-what-you-meant) is about why that lands.',
        ],
      },
    ],
  },
  {
    slug: 'search-that-matches-what-you-meant',
    title: 'Search that matches what you meant',
    description:
      'The search box rebuilt on intent phrases and TF-IDF cosine similarity — type the job in your own words and get the tool, not a keyword lottery.',
    date: '2026-12-08',
    readingMinutes: 5,
    intro:
      'A tool catalog is only as good as its front door, because nobody browses a whole catalog looking for the one they need — they type what they are stuck on and hope. So I rebuilt the search box around two ideas: every tool is described by the phrases a stuck person would actually type, and ranking weighs meaning rather than exact words. Type "make my picture smaller" and you land on [Image Toolkit](/image) — no page of that tool ever says "picture".',
    sections: [
      {
        heading: 'Intents, not keywords',
        paragraphs: [
          'Every tool in the registry carries intents — the phrases people actually type when stuck: "send files without uploading", "compress video resolution", "check jwt expiration", "every 5 minutes cron". The search matches against those first, which is why a want gets you a tool instead of a word-frequency contest. I wrote about how strictly that rule is enforced in [How a tool ships](/blog/how-a-tool-ships) — a candidate tool with no honest intent does not ship.',
          'The distinction is worth stating plainly, because it outlives any one implementation. Keyword matching asks which pages contain the letters you typed and hands the count back as a ranking. Intent matching asks which page is the answer to the sentence you would say to a colleague. The gap between those two is where catalog searches die: you type the human word ("picture") and the docs use the product word ("image"), and no amount of keyword counting bridges a vocabulary you were never told. Intents exist to bridge that gap — written in the human\u2019s vocabulary, then matched against yours.',
        ],
      },
      {
        heading: 'The index is built from the registry, one tool at a time',
        paragraphs: [
          'Every tool\u2019s registry entry already lists its intents; the search index is assembled from exactly that data, one tool at a time. A tool becomes a bag of weighted words: the name counts most, the intent lines and the tagline next, the description and the feature list after that. Each word is then tempered by how common it is across the whole catalog — a word that appears on every page ("online", "converter") carries almost no information, so it almost stops counting.',
          'The index is built in your browser, on the first query of a visit, and it is deterministic — no randomness, no clock — so the same query answers the same way on every visit. Nothing is tuned per visitor; the ranking a query earns is the ranking the registry gives it.',
        ],
      },
      {
        heading: 'The ranking, briefly and honestly',
        paragraphs: [
          'Under the hood the query and the tools are scored with TF-IDF and cosine similarity across names, taglines, intents and descriptions — the same similarity math search engines grew up on, computed in your tab as you type. Exact intent hits outrank near matches; words that appear everywhere (tool, file, convert) weigh almost nothing; and the result list renders inline on the page you are already on, each result a direct action rather than a detour to a results page.',
          'Two quiet pieces make the vocabulary bridge work. Query words get their synonyms at half strength — type "picture" and "image" rides along at half weight, so the product word still wins when it is genuinely there. And words are stemmed lightly on both sides — "photos" meets "photo" — while function words ("the", "my", "for") are dropped entirely. Exact phrase and exact-name matches earn a stated bonus on top of the similarity score, which is why a query that quotes an intent line dead-on is hard to beat.',
        ],
      },
      {
        heading: 'Some queries, and where they land',
        paragraphs: [
          'The proof is in the queries. Each of these is the top result the engine returns — some land through an exact intent phrase, some through the synonym bridge, and none of them is hand-ranked:',
        ],
        listStyle: 'plain',
        list: [
          '"make my picture smaller" — [Image Toolkit](/image): the page never says "picture"; the synonym bridge carries it.',
          '"turn my video into a gif" — [GIF Studio](/gif).',
          '"contact card qr" — [vCard & QR](/vcard).',
          '"send files without uploading" — [Share](/share): an intent line, quoted almost exactly.',
          '"compare two json files" — [JSON Diff](/json-diff).',
          '"what is my screen resolution" — [Screen Info](/screen-info): an intent line, word for word.',
        ],
      },
      {
        heading: 'Reachable three ways',
        paragraphs: [
          'The box is the one primary object on [the home page](/) — press / or s and it is focused. Every search also has a crawlable address like [/search/pdf](/search/pdf) or [/search/qr](/search/qr), so a search is a link you can keep and send. And when you type a slug that does not exist, the 404 does not dead-end: it offers the same search plus the nearest real tools, because "the page you wanted does not exist" should still get you somewhere.',
          'The two styles of landing both matter. "What is my screen resolution" wins because the intent line was written the way a person actually types it; "make my picture smaller" wins because the ranking can meet you in your vocabulary instead of the docs\u2019. A catalog that handles only one of the two keeps failing the visitors who type the other way.',
        ],
      },
      {
        heading: 'What search deliberately does not do',
        paragraphs: [
          'It does not watch you. The scoring runs in your tab; the query is not stored by the search itself — the one place a query exists is the address of the results page, and that exists so a search can be shared and reopened. Nothing accumulates a profile of what people look for, because the search has nowhere to put one.',
          'It does not pretend. When the top score sits below the honest-match bar, the results page relabels the count — "nearest" instead of "matches" — so a weak hit is announced as a weak hit rather than dressed up as a win. When nothing matches at all, the page says so and hands you two doors: request the tool, or browse the catalog.',
          'It does not guess past what you typed. There is no spell-correction: stem the words, bridge the synonyms, and if the key word is misspelled the bridge can simply fail — at which point the honest empty state is the feature. And it searches the catalog, not your device: nothing on a results page reads your files.',
        ],
      },
      {
        heading: 'What good search changes',
        paragraphs: [
          'It changes who the site is for. A person who has never heard of "ffmpeg" still types "turn my video into a gif" and lands on [GIF Studio](/gif); a person who has never heard of "vCard" types "contact card qr" and lands on [vCard & QR](/vcard). The vocabulary you need is the one you already had — that is the whole standard, and it is why I keep writing intents before I write components.',
        ],
      },
    ],
  },
  {
    slug: 'how-the-catalog-is-organized',
    title: 'How the catalog is organized (and why I rebuilt it)',
    description:
      'Eighteen categories derived from the tools themselves — not from an old theme list — with every tool in exactly one shelf and the counts summing to the catalog.',
    date: '2026-12-09',
    readingMinutes: 5,
    intro:
      'For most of this site\u2019s life, the shelves were inherited — category names left over from an earlier structure, stretched thinner as the catalog grew. When the inherited names stopped holding the catalog honestly, I threw them away and rebuilt every shelf from the tools themselves: every tool listed, read one by one, clustered by the job a person names when the tool is what they need. Eighteen categories came out of that pass, and every tool lives in exactly one.',
    sections: [
      {
        heading: 'Shelves are job sentences, not taxonomies',
        paragraphs: [
          'A taxonomy sorts tools by what they are made of — codecs here, parsers there, everything with a canvas somewhere else. A visitor does not think in codecs; a visitor arrives with a job, vocabulary first: "merge two pdfs", "send this to my phone", "clean up this scan". So each shelf here is a job sentence — the thing a person says out loud when the tool on it is what they need — and the shelf holds whatever answers that sentence, regardless of the technology underneath.',
          'That rule decides the borderline cases the same way every time. When a tool could sit on two shelves, it gets the one whose job sentence a stuck person would actually say: the batch image converter lives with the images because the job is "fix these pictures", and the scanner\u2019s text extraction lives with documents because the job is "clean up this scan". The job names the shelf; the technology follows.',
        ],
      },
      {
        heading: 'The tour, shelf by shelf',
        paragraphs: [
          '[Share & Meet](/themes/live) leads — the live rooms with their six-character codes, the site\u2019s difference. Then the daily media jobs: [Images](/themes/images), [Video](/themes/video), [Audio](/themes/audio), [PDF](/themes/pdf). The paper trail follows: [Files & Scans](/themes/documents), [View & Read](/themes/viewers). Then the benches: [Data & Formats](/themes/data), [Developer Tools](/themes/developer), [Design & Diagrams](/themes/design), [Text & Writing](/themes/text). The converters and counters: [Converters](/themes/converters), [Calculators](/themes/calculators). And the last four: [Security & Privacy](/themes/security), [QR & Barcodes](/themes/codes), [Work & Business](/themes/business), [Everyday Helpers](/themes/everyday), plus [AI Tools](/themes/ai) where a model is genuinely in the loop.',
        ],
      },
      {
        heading: 'Why rebuilt instead of renamed',
        paragraphs: [
          'Renaming the old shelves would have kept their mistake: categories drawn from what the site was, not what it is. The rebuild started from zero — the old names carried zero context into it — and the clustering only had one input: each tool\u2019s name and its one-line description, the same lines you see on [the theme pages](/themes). Where a tool could live on two shelves, it got the one whose job sentence a stuck person would actually say out loud.',
        ],
      },
      {
        heading: 'The counts are derived, so they cannot drift',
        paragraphs: [
          'Every number you see about the shelves is computed from one registry — the single list every tool lives in. A shelf page\u2019s headline counts the tools filed under it, computed at render time; the related-shelf badges on every shelf page run the same arithmetic, and the category counts on a results page run it again. Because a tool lives in exactly one shelf, the shelf counts add up to the catalog by construction.',
          'That derivation is why the counts can never drift: there is nothing to keep in sync. Move a tool to a different shelf and the old shelf\u2019s count drops, the new one rises, and the badges follow — automatically, because none of those numbers were typed by hand anywhere. The alternative is how most catalogs rot: a hand-written count that was true the day it was typed and slowly became a lie. I would rather the number be computed than remembered.',
        ],
      },
      {
        heading: 'Why some shelves are deliberately thin',
        paragraphs: [
          'Some shelves carry eight tools where others carry more than fifteen, and the thinness is a verdict, not an omission. A shelf is thin when its jobs are already covered — padding it would mean two tools for one job, and two tools for one job is how catalogs rot. The working rule is derived-not-duplicated: a tool is judged by the job it covers, not the number it moves, and a candidate that duplicates an existing job is rejected no matter how easy it would be to write.',
          'The clearest worked example is [The thin shelves: six tools, one rejection](/blog/q7-the-thin-shelves): a page-number stamper and a metadata editor for PDFs, a Roman-numeral converter, a transfer-time calculator, a color-blindness check for your own images, and an honest answer to "what is my screen resolution" — six tools that each went to a shelf that genuinely lacked the job, and one candidate (a second gradient generator) rejected precisely because the job was already covered. The rejection is the part worth reading first; it is the rule that keeps every shelf shaped like a shelf instead of a heap.',
        ],
      },
      {
        heading: 'Every shelf carries its own honesty',
        paragraphs: [
          'Each category page opens with a first-person intro about how I group these tools and when to reach for them. Under it sits a data-flow sentence computed from the same registry: how many of the shelf\u2019s tools open live sessions between devices, how many run entirely on your own device, and — where it applies — how many make one named server stop. Because that sentence is derived from the tools actually filed on the shelf, it cannot flatter anyone: when a shelf\u2019s tools make a server stop, the count says so on the shelf.',
          '[AI Tools](/themes/ai) is the shelf where this honesty matters most, and its intro says it plainly: ten of the eleven tools make the stated gateway stop, and the one that does not runs its model entirely on your own device. A shelf that cannot say its own privacy sentence honestly does not get one that lies.',
        ],
      },
      {
        heading: 'Three doors in',
        paragraphs: [
          'The shelves are linked from [the footer](/), [the sitemap](/sitemap), every tool page\u2019s breadcrumb, and each shelf\u2019s hand-picked related shelves — the mesh that makes every tool reachable from several angles. As a visitor, work the doors in the order your certainty allows. If you know the job in your own words, type it into the search box — the fast door, and [the search post](/blog/search-that-matches-what-you-meant) explains why it usually lands. If you know the shelf, browse it — the shelf pages are short, first-person, and every card says in one line what runs where.',
          'If you know neither, [the sitemap](/sitemap) lays every shelf and page out flat, and the footer repeats the mesh on every page. The point of three doors is that no single failure strands you: search miss, take the shelf tour; shelf miss, take the sitemap; and every dead end still ends in the feature-request box, which is where the strongest arguments for what to build next come from.',
        ],
      },
    ],
  },
  {
    slug: 'web-syntax-cheat-sheet',
    title: 'A web-syntax cheat sheet for Python and Kotlin developers',
    description:
      'HTML, CSS and JavaScript as a syntax-first reference for someone who already codes — structure, selectors, the DOM, events and async, with every snippet runnable in a tab.',
    date: '2026-12-10',
    readingMinutes: 8,
    intro:
      'A friend who codes in Python and Kotlin asked me for web syntax without the lectures: syntax, one-line descriptions, examples. This post is that cheat sheet, tidied up. It assumes you already know what a variable, a function and a class are — so it maps the web trio onto what you know and skips the concepts you already own. One habit before anything else: keep the [HTML CSS JS Playground](/html-css-playground) open in a second tab and run every block as you read it, because web syntax is muscle memory, not reading.',
    sections: [
      {
        heading: 'How to use a cheat sheet: read, break, fix',
        paragraphs: [
          'A cheat sheet read cover to cover evaporates within the week; one worked through with your hands stays. The loop has three beats. Read a block and say what you expect it to do. Run it — the [HTML CSS JS Playground](/html-css-playground) runs on demand and shows your script\u2019s logs through its console bridge. Then break it on purpose: point a selector at an element that does not exist, misspell a property, drop an await, add one closing tag too many. Read the error. Fix it. Run it again.',
          'The break teaches more than the clean run does. Syntax you have only seen working is syntax you cannot debug; the first "Unexpected token" after a stray comma should happen on purpose, with the answer one move away, so the pattern files itself under "known" instead of "scary". Three habits keep the loop honest: change one thing at a time, because two changes make two mysteries; keep each snippet small, because a small failure names its cause and a big one hides it; and read the console from the bottom, where the newest line lands.',
        ],
      },
      {
        heading: 'HTML — structure',
        paragraphs: [
          'HTML defines the elements and structure of a page. Tags come in pairs (mostly), nest like your XML, and the browser builds a tree from them — the DOM, which gets its own section below. If you know XML, you already know the shape; the difference is that browsers forgive errors instead of rejecting them.',
        ],
        code: [
          '<!DOCTYPE html>       <!-- declares HTML5 -->\n<html>                <!-- root element -->\n<head>                <!-- metadata: title, charset, styles -->\n  <title>My Page</title>\n  <meta charset="UTF-8">\n</head>\n<body>                <!-- everything visible -->\n  Hello World!\n</body>\n</html>',
        ],
        list: [
          '<h1>…<h6> — headings, h1 largest · <p> — paragraph · <br> — line break · <hr> — horizontal rule',
          '<b>/<strong> — bold / important · <i>/<em> — italic / emphasized · <small>, <mark>, <sub>, <sup>, <u>, <s>',
          '<span> — inline container · <div> — block container · <section>, <article>, <header>, <nav>, <footer> — semantic containers',
          '<a href="page.html"> — link (add target="_blank" for a new tab) · <img src alt> — image',
          '<ul>/<ol>/<li> — lists · <table><tr><th><td> — tables · <dl><dt><dd> — description lists',
          '<details>/<summary> — expandable block, zero JavaScript',
        ],
      },
      {
        heading: 'Forms — the input half of HTML',
        code: [
          '<form>\n  <input type="text" placeholder="Name">\n  <input type="password">\n  <input type="email">\n  <input type="date">\n  <input type="color">\n  <input type="file">\n  <input type="range">\n  <textarea placeholder="Message"></textarea>\n  <select>\n    <option>India</option>\n    <option>USA</option>\n  </select>\n  <button type="submit">Submit</button>\n</form>',
        ],
        list: [
          'Every input type above is a real widget the browser draws for you — checkbox, radio, number included.',
          'Forms are where Python/Kotlin habits help most: think of a form as a struct literal the user fills in.',
        ],
      },
      {
        heading: 'CSS — styling',
        paragraphs: [
          'CSS controls appearance, positioning, colors and animation. The grammar is one rule shape — selector, property, value — and everything else is learning which selectors exist and which properties matter. The page that shows you generated CSS while you move sliders is [CSS Style Studio](/css-tools): gradient, box-shadow and border-radius with the exact code copied out.',
        ],
        code: [
          'p { color: red; font-size: 20px; }   /* every <p> */\n.box { padding: 20px; }               /* class="box" */\n#box  { margin: 10px; }               /* id="box" */\ndiv p { color: gray; }                /* p inside div */\ndiv > p { font-weight: bold; }        /* direct child only */\ninput[type="text"] { border: 1px solid; }\np:hover { opacity: 0.8; }             /* on hover */',
        ],
        list: [
          'Box model: width/height, padding (inner), margin (outer), border, border-radius, box-sizing: border-box.',
          'Display: block, inline, inline-block, none · flex (with justify-/align-items, gap) · grid (with grid-template-columns: repeat(3, 1fr)).',
          'Position: static, relative, absolute, fixed, sticky — plus top/right/bottom/left and z-index.',
          'Text: font-family, font-size, font-weight, line-height, letter-spacing, text-align, text-transform.',
          'Motion: transition: all 0.3s ease · transform: scale(1.2) · @keyframes + animation.',
          'Responsive: @media (max-width: 600px) { … } — and units: px, %, rem, em, vw, vh.',
        ],
      },
      {
        heading: 'JavaScript — the language, mapped to what you know',
        paragraphs: [
          'JavaScript controls behavior. Coming from Kotlin: let is a var, const is a val, and the type lives in the value, not the name. Coming from Python: f-strings become template literals, and None becomes null or undefined — null is deliberate emptiness, undefined is "never set".',
        ],
        code: [
          'let x = 10;          // mutable (Kotlin: var)\nconst y = 20;        // read-only (Kotlin: val)\nlet name = "John";\nlet flag = true;     // no separate Integer vs Double — all Number\nlet empty = null;    // deliberate "no value"\nlet later;           // undefined — declared, never assigned\n\n`Hello ${name}`      // template literal (Python: f"Hello {name}")',
        ],
        listStyle: 'plain',
        list: [
          'Loose vs strict: == compares with coercion, === without — use === and never think about it again.',
          'Truthiness: 0, "", null, undefined, NaN are falsy — everything else is truthy.',
        ],
      },
      {
        heading: 'Functions, arrays, objects',
        code: [
          'function greet(name = "Guest") { return `Hello ${name}`; }\nconst add = (a, b) => a + b;      // arrow, implicit return\n\nconst arr = [10, 20, 30];\narr.push(40);                     // add at end\narr.map(x => x * 2);              // transform  (Python: list comp)\narr.filter(x => x > 10);          // keep some\narr.reduce((a, b) => a + b, 0);   // fold       (Kotlin: reduce)\narr.includes(20); arr.indexOf(20); arr.slice(0, 2); arr.join(",");\n\nconst user = { name: "John", age: 20 };\nuser.name;  user["age"];  user.age = 21;\nObject.keys(user);  Object.values(user);  Object.entries(user);\nlet { name, age } = user;         // destructuring (Kotlin: componentN)',
        ],
        listStyle: 'plain',
        list: [
          'The spread ...arr copies arrays and objects one level deep — the idiom you will use daily.',
          'for (const item of arr) walks values; for (const key in obj) walks keys.',
        ],
      },
      {
        heading: 'The DOM — selecting and changing elements',
        paragraphs: [
          'The DOM is the tree the browser builds from your HTML, and JavaScript reads and rewrites it live. querySelector takes any CSS selector — the same selectors from the CSS section above, now doing double duty.',
        ],
        code: [
          'const box = document.querySelector(".box");   // first match (CSS selector)\nconst btn = document.getElementById("btn");\ndocument.querySelectorAll("p");               // all matches\n\nbox.textContent = "Hello";                    // text only, safe\nbox.innerHTML = "<b>Hello</b>";               // parses HTML — only with trusted input\nbox.style.color = "red";\nbox.classList.add("active");  box.classList.toggle("open");\n\ndocument.body.appendChild(newDiv);            // create + attach\ndiv.remove();                                 // detach',
        ],
      },
      {
        heading: 'Events — the listener pattern',
        paragraphs: [
          'Events are the listener pattern you already know, wired to every element:',
        ],
        code: [
          'btn.addEventListener("click", () => {\n  box.textContent = "Button clicked!";\n});\n// the everyday events: click, dblclick, input, change, submit,\n// keydown, keyup, mouseover, scroll, resize, load',
        ],
      },
      {
        heading: 'Async — fetch, promises, await',
        paragraphs: [
          'This is the part that differs most from Python and Kotlin, and the part that matters most in the browser: everything network-shaped is asynchronous, and the syntax for waiting is async/await — same words as Python\u2019s, different runtime.',
        ],
        code: [
          'async function getData() {\n  const response = await fetch("https://example.com/data");\n  const data = await response.json();\n  console.log(data);\n}\n\nsetTimeout(() => console.log("1 second"), 1000);\nsetInterval(() => console.log("tick"), 1000);\n\nPromise.resolve("done")\n  .then(r => console.log(r))\n  .catch(e => console.log(e))\n  .finally(() => console.log("finished"));\n\ntry { risky(); } catch (error) { console.log(error.message); }\n  finally { cleanup(); }',
        ],
      },
      {
        heading: 'Classes and the comparison table',
        code: [
          'class Person {\n  constructor(name) { this.name = name; }\n  greet() { return `Hello ${this.name}`; }\n}\nconst p = new Person("John");\nclass Dog extends Animal { bark() {} }   // inheritance',
        ],
        listStyle: 'plain',
        list: [
          'Variable — Python x = 10 · Kotlin val x = 10 · JavaScript const x = 10.',
          'Mutable — x = 20 · var x = 20 · let x = 20.',
          'Function — def add(): · fun add() · function add() (or const add = () => {} ).',
          'Lambda — lambda x: x · { x -> x } · x => x.',
          'Null — None · null · null (plus undefined, which Python and Kotlin do not have).',
          'Dictionary — {} · mapOf("a" to 1) · {a: 1}.',
        ],
      },
      {
        heading: 'Each language, one line',
        paragraphs: [
          'Three sentences compress the whole sheet, and they are worth memorizing before any tag. HTML is structure: a tree of elements that says what things are, built by a browser that forgives errors and makes a page anyway. CSS is appearance: a cascade of rules in which the more specific selector wins — specificity and the box model are most of the skill. JavaScript is behavior: one thread and an event loop, so nothing waits in line — async/await is syntax for queuing work, same words as Python\u2019s, different runtime.',
          'When a snippet stops making sense, name which of the three jobs it is doing. Confusion is almost always a job mix-up: structure edited with CSS, appearance chased with JavaScript, behavior expected from HTML. Naming the job usually names the fix.',
        ],
      },
      {
        heading: 'The practice loop',
        paragraphs: [
          'Read the block, paste it into the [HTML CSS JS Playground](/html-css-playground), break it, fix it. When the exercises start producing data, the rest of this site is the practice rig: [JSON Formatter](/json) for the fetch responses, [Regex Studio](/regex) for the pattern drills, [SQL Playground](/sql-playground) when you want a database under the same roof. The order I would learn in: HTML tags and forms, CSS selectors and the box model, JS variables and functions, the DOM and events, arrays and objects, then async — and remember the one-line summary of the whole stack: HTML is structure, CSS is appearance, JavaScript is behavior.',
        ],
      },
      {
        heading: 'What to learn next',
        paragraphs: [
          'The sheet is a floor, and the next steps are already on this site. Fetch responses are JSON, so break real documents in [JSON Formatter](/json) until the error positions stop surprising you. User input needs patterns, so drill them in [Regex Studio](/regex) with live matches and group tables. Data wants a home, so run real queries in [SQL Playground](/sql-playground) — a database in the tab. [The developer bench](/blog/the-developer-bench) is the map of all of it, in the order a working day demands.',
          'Two essays explain the ground you are standing on: [Your browser is a real computer](/blog/your-browser-is-a-real-computer) is the why everything here runs without installing anything, and [Install it, keep it offline](/blog/install-it-keep-it-offline) keeps the playground working when the network is bad. After that the loop never changes — read, break, fix — at whatever scale the next problem arrives.',
        ],
      },
    ],
  },
]
