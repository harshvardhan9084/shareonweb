import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch I — xml-format, yaml-format, toml-format, sql-format,
// capture-groups. Every fact traces to the registry entry or the component
// code.

export const ARTICLES_Q8_I: Record<string, AppArticle> = {
  // ------------------------------------------------------------ xml-format
  'xml-format': {
    lede: [
      'XML Formatter takes a pasted XML document through the four jobs it usually needs. Format re-indents it with 2 or 4 spaces so it can be read, diffed and reviewed. Minify collapses it to one line for shipping. XML → JSON turns the document into plain JSON, and JSON → XML goes back the other way. Attributes come back as @_name keys and comments as #comment, and both survive the trip in either direction. The output is recomputed on every keystroke, so what you are looking at is always the conversion of exactly what is in the box.',
      'Every parse and build runs in this tab with fast-xml-parser — nothing is uploaded. The page is honest about failure as well as success: when the parser cannot read your input, its own error message is shown unchanged, positions included when the parser provides them. A stats line reports bytes in, bytes out and an element count, with a stated cap on how deep the counting goes. Inputs over 2 MB are refused inline rather than half-processed, the result can be copied or downloaded as .xml or .json, and only your mode and indent choices are remembered between visits — the document itself is never stored.',
    ],
    sections: [
      {
        heading: 'What the XML Formatter is for',
        paragraphs: [
          'XML arrives from feeds, API responses, build files and exports, and each arrival suggests a different job. A document you have to read or review wants Format, which turns a wall of angled brackets into an indented tree. A document you are about to ship wants Minify, which strips the indentation back out. A document you want to inspect with scripts or JSON tooling wants XML → JSON. And a JSON object that actually needs to become XML — a generator\u2019s output, a test fixture — wants JSON → XML.',
          'The JSON view has a fixed, documented shape rather than a per-document guess. Attributes become keys starting with @_, text stays under the element\u2019s name, or under #text when a tag carries both text and attributes, and comments land under #comment. The sample button makes the shape concrete: the JSON it fills in is exactly what XML → JSON emits for the XML sample, so the sample doubles as documentation of the conventions.',
          'Because XML allows exactly one root element, JSON → XML wraps an awkward input — an array, a bare value, several top-level keys — in a <root> element and says so above the output. A stats line counts the elements either way, which is a quick way to check whether a conversion came back as empty as it looks.',
        ],
      },
      {
        heading: 'How the conversion works inside your browser',
        paragraphs: [
          'The reader is fast-xml-parser\u2019s XMLParser, configured once and reused by every mode that consumes XML. Attributes are kept and prefixed with @_ so an attribute called id can never collide with a child element called id; whitespace around text values is trimmed; comments are collected under #comment; and values stay strings — the parser is told not to coerce tag values, so 24.50 and 007 remain exactly as written. A leading UTF-8 BOM is stripped before parsing, because spreadsheet-style exports prepend one and parsers choke on it.',
          'Format and Minify are a parse-then-rebuild cycle: the document is parsed into a tree and re-emitted by XMLBuilder. The pretty builder indents by your chosen 2 or 4 spaces; the minified builder emits one line and collapses empty nodes to self-closing tags. XML → JSON runs the same parse and hands the tree to JSON.stringify with your indent. JSON → XML parses the JSON with JSON.parse, decides the root, and builds XML from it.',
          'All of this is recomputed on every keystroke — there is no debounce and no button. One structural decision is worth knowing up front: JSON → XML only uses your object directly as the root when it has exactly one key. Anything else gets wrapped in <root>, and the wrap is reported above the output rather than done silently.',
        ],
      },
      {
        heading: 'Step by step: paste to download',
        paragraphs: [
          'Pick a mode from the four chips — Format, Minify, XML → JSON, JSON → XML. The input label follows the mode: in JSON → XML it reads Paste your JSON, everywhere else Paste your XML. Paste into the box, or press the paste button to read the clipboard, or hit Try a sample to fill a small book catalog you can experiment on.',
          'The output panel appears below as soon as the input parses, updating live as you type. Its header carries a hint describing the current mode\u2019s shape — for the JSON side, that the attributes are @_name keys and comments are #comment — so the conventions stay visible while you read. The stats line shows bytes in, bytes out and the element count, with a note when counting stopped at depth 10 on a very deep document. In JSON → XML, a wrapped input also shows an amber notice explaining that XML allows exactly one root and what the tool did about it.',
          'Copy puts the result on the clipboard; Download saves it as .json after a conversion or as .xml otherwise, named xml-as-json.json, xml-minified.xml or xml-formatted.xml to match the mode. Errors appear in red between the input and the output, verbatim from the parser.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Indent is the only knob on the XML side, and it applies in more places than its label suggests: it sets the indentation Format uses, and it is also the JSON.stringify indent behind XML → JSON. Two spaces is the compact default; four reads better when a document is handed to people. The choice persists in this browser, so the next visit starts where the last one left off.',
          'The mode is the real decision. Format for anything a human will read or that will be diffed; Minify for transport, where every byte of indentation is noise. XML → JSON when the next step in your workflow speaks JSON — a script, a notebook, a viewer. JSON → XML when the JSON is the input and XML is the deliverable — and when it is, prefer an object with a single key, so the document gets the root name you actually want instead of <root>.',
          'Values staying strings is a setting you cannot change and rarely want to: identifiers, prices and dates pass through XML → JSON without being coerced to numbers and mangled. What the tool deliberately does not offer matters too — no attribute renaming, no key sorting, no schema validation. The knobs are few on purpose; everything else is the document, exactly as parsed.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A full IDE formats XML well, but only for files inside a project on a machine where that IDE is installed. Upload-based converters handle the no-install case by shipping your document to someone else\u2019s server, which is a poor trade for anything confidential. Command-line tools like xmllint are capable and scriptable — the better choice when you have them and are already in a terminal. This page fits the remaining space, and these are its home jobs:',
        ],
        list: [
          'Pretty-print a response or export before pasting it into a review or a ticket',
          'Minify a document whose indentation has become most of its size',
          'Peek at an XML payload as JSON when the next tool you will use speaks JSON',
          'Turn a JSON fixture into an XML document, with the one-root rule enforced and stated',
          'Do any of it on a locked-down work machine or a phone, where nothing can be installed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 2 MB cap is enforced before parsing: a longer paste gets a red line saying so — paste less than 2 MB, this tab parses, it does not stream — and nothing is half-processed. Malformed XML surfaces as the parser\u2019s own error, shown unchanged in red, with character positions when the parser reports them; a mismatched closing tag or a stray character will name its location rather than be silently repaired.',
          'Two stats-side facts prevent confusion. The element count walks the parsed tree to depth 10 and stops there, saying so in the stat line when it did — a very deep document shows a partial count, labelled, rather than a quietly wrong number. And Format rebuilds the document from the parse tree, so the indentation you get back is the builder\u2019s, not your input\u2019s — that is the point of the mode, but it means whitespace-only differences against the original are expected.',
          'In JSON → XML, the <root> wrapper is not a bug but the one-root rule at work. If the wrapper surprises you, feed the mode an object with a single key and that key becomes the root element directly. Errors on the JSON side are handled the same way as XML errors: the message JSON.parse throws is shown unchanged, character position included when it reports one.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Parsing and building run entirely in this tab with fast-xml-parser. Nothing is uploaded — the browser\u2019s network tab will show nothing but the page itself. The privacy note on the page names the exact storage key, sow-xmlformat-settings-v1, and what is in it: only your mode and indent choices.',
          'The pasted XML or JSON lives in the page\u2019s memory and nowhere else. It is not written to storage, not sent anywhere, and it disappears when you close the tab. That is the whole privacy model, and it is checkable rather than promised.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The @_ prefix is not decoration: it keeps attributes and child elements in separate namespaces of the JSON object, so an element with an id attribute and an id child cannot produce two id keys. A tag that carries both attributes and text gets its text under #text — the sample\u2019s price element shows this, @_currency beside #text. Comments travel under #comment, and the builder is configured with the same comment property as the reader; that pairing is what keeps a comment a comment, because without it a re-emitted comment would come back as a literal <#comment> element.',
          'Minify collapses empty nodes to self-closing tags, so <tags></tags> comes back as <tags />. The one-root rule means JSON → XML refuses nothing — arrays and bare values are wrapped, not rejected — and the wrap is stated. The BOM strip runs before every parse, so text copied straight out of a UTF-8 export parses instead of failing on its first invisible character.',
          'The element count counts every object key and array item in the parsed tree, recursing to depth 10; deeper levels are skipped and the cap is reported. That makes the number a labelled estimate rather than a guaranteed total on deeply nested documents — which is exactly what the stat line\u2019s parenthetical is for.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ yaml-format
  'yaml-format': {
    lede: [
      'YAML Formatter gives a pasted document three ways out. YAML → JSON turns it into JSON for scripts and inspectors. JSON → YAML goes the other way, writing a block-style document with your indent. Format parses the YAML and re-emits it with 2 or 4 spaces of indentation and long lines wrapped at 100 columns, so a ragged config comes back even. All three run on the yaml library entirely in this tab, and the output updates live as you type — there is no button to press.',
      'Errors are passed through, not paraphrased: the yaml library\u2019s parse errors carry the exact line and column, and that text is what appears in the alert box. A stats line reports bytes in, bytes out and a node count, capped at depth 10 and labelled when it stops there. Inputs over 2 MB are refused inline. One trade-off is stated where you will see it: Format is a parse-then-emit cycle, so comments in the pasted document are not preserved on re-emit — the output hint repeats that on every Format result.',
    ],
    sections: [
      {
        heading: 'What the YAML Formatter is for',
        paragraphs: [
          'YAML is the format of CI pipelines, container compose files, deployment manifests and values files, and the jobs this page serves follow from that. A file copied out of a repository with inconsistent indentation wants Format. A config you need to inspect in a script or a JSON viewer wants YAML → JSON. A JSON payload that must become a config file wants JSON → YAML. The conversions are live, so the loop is short: paste, look, copy.',
          'The tool is a formatter and converter, not an editor: it does not complete snippets, manage secrets or deploy anything. What it does do is tell the truth about the document — whether it parses, exactly where it fails if it does not, how many nodes it holds, and what the chosen mode does to it before you take the result away.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Parsing is the yaml library\u2019s job, and that choice shows on real documents: anchors and aliases, multi-line block strings and flow style — the { brace } kind — are handled by the parser rather than by a hand-rolled reader that would fold on the first edge case. A leading UTF-8 BOM is stripped first, because spreadsheet-style exports prepend one and parsers choke on it.',
          'The two conversion modes are one parse and one emit each. YAML → JSON hands the parsed tree to JSON.stringify with your indent. JSON → YAML parses the JSON — a failure there is reported as Invalid JSON followed by the JSON parser\u2019s own message — and passes the tree to the yaml library\u2019s stringifier with your indent and a 100-column line width. Format is the same parse-and-emit pair applied to YAML input: the document comes back re-indented and re-wrapped by the emitter.',
          'Everything recomputes on every keystroke. There is no debounce, no queue and no server round trip; the only work is the parse and the emit, in this tab.',
        ],
      },
      {
        heading: 'Step by step: paste to result',
        paragraphs: [
          'Pick a mode from the three chips — YAML → JSON, JSON → YAML, Format — and set the indent with the select beside them: 2 spaces or 4. The input label follows the mode: Paste your JSON in JSON → YAML, Paste your YAML otherwise. Paste, or press the paste button, or hit Try a sample to fill a small deploy config and, in the reverse mode, its JSON twin.',
          'The output appears below as soon as the input parses and follows your typing. Its hint line states what the current mode does — JSON.stringify with your indent on the JSON side; the yaml library\u2019s emitter with your indent and the 100-column wrap on the YAML side; and, on Format, the reminder that comments are not preserved on re-emit. The stats line shows bytes in, bytes out and the node count, with the depth-10 note when it applies.',
          'Copy puts the result on the clipboard; Download saves it as .json or .yaml — yaml-as-json.json, json-as-yaml.yaml or yaml-formatted.yaml, named for the mode. Parse errors appear in red above the output, in the library\u2019s own words, line and column included.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Indent applies to all three modes: the JSON.stringify indent in YAML → JSON, and the block indentation the yaml emitter writes in JSON → YAML and Format. Two spaces is the default and matches most house styles; four is there for documents people will read closely. The choice persists in this browser.',
          'The 100-column wrap is fixed, and it is worth understanding: lines longer than 100 columns are folded by the emitter in the two modes that write YAML, so a long URL or a long string may come back spanning several lines. If you need the exact original line breaks, Format is not the mode for that document — it is the only mode that takes YAML in and rewrites its text.',
          'Mode choice follows the destination. YAML → JSON for anything downstream that speaks JSON. JSON → YAML when the JSON is fixed and the YAML is the deliverable. Format when both ends are YAML and the goal is a consistent tree. The comments caveat belongs to the last one only: the yaml library does not round-trip comments, so a reformatted document comes back without them — which is why the hint says so on every Format output.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Editors with a YAML language server reformat in place and keep comments; yq and jq are the scripting tools of choice and belong in any pipeline you run more than twice. Those are the better tools when you have them. This page fits the gap beside them:',
        ],
        list: [
          'Check whether a suspicious config even parses before blaming the deploy',
          'Read a manifest as JSON when you want to script against its structure',
          'Turn a JSON payload into a readable block-style config file',
          'Even out the indentation of a file assembled by hand or by three different generators',
          'Do it on a locked-down machine or a phone, where nothing can be installed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'YAML is whitespace-sensitive, and that is where most failures come from. A value indented one space less than its siblings is either a parse error or a silently different structure, depending on where it sits; the first case shows up as the library\u2019s own error with the exact line and column, and the second case is exactly why the node count and the JSON view exist — convert and look. Tabs are not legal YAML indentation at all; a tab in the wrong place is an error, shown unchanged.',
          'The 2 MB cap refuses longer inputs inline with the same wording as the other data tools here: paste less than 2 MB — this tab parses, it does not stream. Invalid JSON in JSON → YAML is reported with the Invalid JSON — prefix and the JSON parser\u2019s message, so you know which side failed.',
          'Two quiet facts keep expectations straight: comments are not preserved through Format, by the library\u2019s design rather than an oversight — the output hint states it; and the node count walks to depth 10 and stops there, labelled in the stat line, so a deeply nested document shows a partial count rather than a wrong one.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Parsing and re-emitting run entirely in this tab with the yaml library. Nothing is uploaded; the network tab will show nothing but the page. Only the mode and indent choices persist in this browser, under the key sow-yamlformat-settings-v1, which the privacy note on the page names.',
          'The pasted YAML or JSON is never stored and never leaves the tab; close it and the content is gone. Configs frequently contain secrets — tokens, keys, passwords — which is precisely why the parse happens on your device instead of on an upload form.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Anchors and aliases are resolved by the parser, so a document that uses &anchor and *alias converts with the resolved values in place — the JSON view shows the structure, not the anchoring. Multi-line strings, quoted scalars and flow-style collections are handled by the same library, which is also why the errors can be trusted: the line and column in a parse error point at real syntax, in the library\u2019s own terms.',
          'The JSON side of YAML → JSON is plain JSON.stringify, so the output is exactly the parsed tree with your indent — no key sorting, and no type coercion beyond YAML\u2019s own scalar rules: an unquoted 3600 is a number, an unquoted true is a boolean, and quoted values stay strings.',
          'Node counting walks every object key and array item in the parsed tree to depth 10, capped and labelled. And the download names match what the modes actually produce — .json for the JSON side, .yaml for the YAML side — so files landing in one folder read themselves.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ toml-format
  'toml-format': {
    lede: [
      'TOML Converter moves a document between TOML and JSON, either direction, live in this tab on smol-toml. Paste TOML and get pretty-printed JSON with 2-space indent; paste JSON and get a TOML document written as [table] sections. Parse errors carry line and column and reach you unchanged. The output follows your typing — there is no convert button, because the conversion has already happened by the time you look.',
      'One wrinkle is handled out loud instead of silently: TOML has no null, so null values in the JSON are removed before conversion, and the page counts every one it dropped. The count matters because dropping is a real edit — a null removed from an object takes its key with it, and a null removed from an array shifts every element after it down a position, which the note under the output says plainly when it happens. Inputs over 2 MB are refused inline, and nothing you paste is uploaded or stored.',
    ],
    sections: [
      {
        heading: 'What the TOML Converter is for',
        paragraphs: [
          'TOML is the language of Cargo.toml, pyproject.toml and many application configs, and JSON is the language of scripts and APIs. The gap between them is this page. TOML → JSON when you want to inspect or script against a config without setting up a toolchain. JSON → TOML when a JSON export — from an API, a generator, another tool — needs to become a config file a person will edit by hand.',
          'The tool is a converter, deliberately narrow: two directions, no reformat mode, no schema checking. What it promises is precision at the edges, the places where converters quietly lose data. Nulls are counted, not dropped in silence. A JSON root that is not an object is refused with an explanation, because TOML documents are named tables and an array cannot become one. Parse errors name their line and column.',
        ],
      },
      {
        heading: 'How the conversion works inside your browser',
        paragraphs: [
          'Both directions run on smol-toml, a TOML parser and stringifier that executes in the browser. TOML → JSON is parse then JSON.stringify with a fixed 2-space indent. JSON → TOML is JSON.parse — failures there arrive prefixed Invalid JSON — followed by a root check: the parsed value must be an object, and anything else, including a bare JSON null as the whole document, is refused with the message that TOML documents are named tables.',
          'Before the JSON reaches the stringifier, the tool walks the whole tree and removes every null. This pre-pass exists because of how the library behaves without it: object nulls are dropped silently, which would hide a change to your data, and nulls inside arrays throw, which would fail the conversion outright. Stripping first, counting as it goes, turns both into one honest, visible edit.',
          'The stringifier writes nested objects as their own [table] sections rather than inline braces, so the output reads like TOML a person would write. A UTF-8 BOM is stripped before either parser sees the input. Everything recomputes on every keystroke, in this tab.',
        ],
      },
      {
        heading: 'Step by step: paste to download',
        paragraphs: [
          'Pick a direction — TOML → JSON or JSON → TOML. The input label follows it: Paste your TOML or Paste your JSON. Paste, or use the paste button, or hit Try a sample to fill a small build profile; in the JSON → TOML direction the sample JSON carries a null on purpose, so the null handling is visible the moment you convert.',
          'The converted document appears below, live. The stats line shows bytes in, bytes out and a key count with the depth-10 note when it applies — and, when any were removed, a count of nulls dropped, split out if some were inside arrays. Beneath that sits the amber note in full: TOML has no null, the values were dropped before conversion, and a null dropped from an array shifts every element after it.',
          'Copy takes the result; Download saves it as toml-as-json.json or json-as-toml.toml. Errors — TOML parse failures with line and column, the Invalid JSON message, the root-object refusal — appear in red above the output, in the words shown, not paraphrased.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'There is one setting: the direction. That is the tool\u2019s shape, not an omission — the JSON side is emitted with a fixed 2-space indent, and the TOML side is written by smol-toml\u2019s stringifier, whose layout is [table] sections with = assignments. Neither emitter exposes an indent option here, and a knob that did nothing would be worse than no knob.',
          'The decisions that matter are in the data, not the UI. If your JSON carries nulls, decide before converting whether dropping them is acceptable — the tool counts and reports, but it will not invent replacement values. If the JSON root is an array, restructure it into an object first; a TOML document needs named tables. And if a null inside an array is positional data, remember the shift: what was element 3 becomes element 2, and anything downstream that indexes by position will notice.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Python\u2019s tomllib answers most TOML questions in a few lines, and CLI converters script well; those win when you are already in a terminal with the file on disk. This page fits the rest of the week:',
        ],
        list: [
          'Read a Cargo.toml or pyproject.toml as JSON on a machine with no toolchain installed',
          'Turn an API\u2019s JSON response into a config file draft',
          'Check what a null-heavy JSON export becomes before committing the conversion',
          'Verify a TOML file parses at all, with line-and-column errors when it does not',
          'Do it on a phone or a locked-down work laptop, where nothing can be installed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 2 MB cap refuses longer inputs inline — this tab parses, it does not stream. TOML parse failures surface with the line and column smol-toml reports, unchanged. JSON failures arrive as Invalid JSON — followed by JSON.parse\u2019s own message, so you always know which direction failed.',
          'The root refusal is exact and non-negotiable: the JSON root must be an object — TOML documents are named tables, and arrays and bare values cannot become a TOML document. A whole-document JSON null is refused by the same check.',
          'Null handling is the main source of surprises, and all of it is reported: the dropped count in the stats line, the array-shift note beneath it. If a converted document is missing keys, check the count first — a dropped null and a never-present key look identical in TOML, because both are simply absent.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Parsing and stringifying run entirely in this tab with smol-toml — nothing is uploaded, and the browser\u2019s network tab will show nothing but the page itself. Only the direction choice persists in this browser, as sow-tomlformat-settings-v1; the privacy note on the page names the key.',
          'The pasted TOML or JSON is never stored and never leaves the tab. Configs are where credentials live — registry tokens, database URLs, signing keys — and the design keeps them on the device: there is no upload endpoint for this tool to use.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'TOML organizes data as named tables, which is why the JSON root must be an object and why nested objects become their own [table] sections in the output. The inverse holds on the TOML side too: a TOML file\u2019s tables arrive in JSON as nested objects, one level per table heading.',
          'Null is the one JSON value TOML cannot express, and the tool\u2019s answer is removal plus arithmetic: the count tells you how many values vanished, and the array note tells you when positions moved. Everything else passes through — empty strings stay empty strings, zero stays zero, booleans stay booleans. Only null means absence here.',
          'Key counting walks the parsed tree to depth 10 and says so when it stops, so the keys stat is a labelled estimate on deeply nested documents. And the two download names — toml-as-json.json, json-as-toml.toml — encode the direction, which matters when several converted files land in one folder.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------- sql-format
  'sql-format': {
    lede: [
      'SQL Formatter re-indents a pasted query in one of six dialects — standard SQL, PostgreSQL, MySQL, SQLite, MariaDB or BigQuery — with 2 spaces, 4 spaces or tabs of indent, and keywords either uppercased or left exactly as you wrote them. The work is done by the sql-formatter library, and the formatted result appears about a quarter-second after you stop typing, computed in this tab. The page holds no state beyond your panel choices: paste, watch the query come back even, copy it or download it as a .sql file.',
      'Two promises hold throughout. Formatting changes whitespace and keyword casing and nothing else — the library never rewrites a query\u2019s meaning, and the text of your literals is not touched. And failure is shown, not guessed: when the library cannot parse the input, its own error message, position info included, appears unchanged under a line saying exactly what it is. Inputs over 2 MB are refused with a suggestion to split the script, and nothing is uploaded — there is no upload code on this page at all.',
    ],
    sections: [
      {
        heading: 'What the SQL Formatter is for',
        paragraphs: [
          'Queries arrive flattened. An ORM logs a one-line monster; a colleague sends a query pasted through a chat window; a forum answer is a single paragraph with semicolons in it. Reading such a query means holding the join order, the where clauses and the aggregation in your head at once. The formatter splits it into an indented shape — each clause on its own line, conditions nested under their operators — so the structure is visible instead of inferred.',
          'It is a formatter, not an execution tool: it does not connect to a database, produce a plan or repair a broken query. Its value is the two minutes it removes from every read-through, on any machine, with no install and no account — plus the dialect switch, which lets the same query be laid out under the grammar your engine actually speaks.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The engine is the sql-formatter library. On each run it tokenizes the input under the selected dialect\u2019s grammar and re-emits it with the chosen layout; formatting is whitespace and casing only, so the tokens themselves — table names, literals, operators — pass through untouched. The dialect decides which keywords and constructs the formatter recognizes, which is why the same text can lay out differently under PostgreSQL and BigQuery.',
          'The page debounces at 250 ms: your keystrokes reset a timer, and the library runs when you pause — inside the timer callback, never during typing — with the timer cancelled on every change and on unmount. The formatted text is state, so the panel does not re-tokenize per keystroke; the quarter-second delay is the deliberate trade that keeps typing smooth.',
          'When the library cannot parse the input, it throws with its own message and position. The page shows that text as-is in a red box, with a caption underneath: this is the formatter library\u2019s own parse error, passed on unchanged. No friendly paraphrase stands between you and the real error.',
        ],
      },
      {
        heading: 'Step by step: paste to download',
        paragraphs: [
          'Set the panel first, left to right: the Dialect select — Standard SQL, PostgreSQL, MySQL, SQLite, MariaDB, BigQuery — the Indent chips, 2 spaces, 4 spaces or Tab, and the Uppercase keywords switch. Paste the query, or press the paste button, or hit Try a sample to fill a flattened customers-orders aggregate you can watch unfold.',
          'About a quarter-second after you stop typing, the Formatted panel fills. Its header counts characters in, characters out and the resulting line count, so you can see how much the query grew — indentation is real characters, and a one-liner becomes many lines by design. Copy puts it on the clipboard; Download .sql saves it as formatted-query.sql.',
          'Errors replace the panel: the library\u2019s message, in red, with the caption about it being passed on unchanged. Fix the offending spot — the message points at it — and the panel returns. The panel choices persist in this browser, so the next visit starts with your dialect, indent and casing already set.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Dialect first: it decides which grammar the formatter applies. A query written for one engine can carry keywords or functions another does not know, and formatting under the wrong dialect risks odd line breaks around constructs it does not recognize. Standard SQL is the sensible starting point for dialect-neutral queries; pick your engine when the query is written for it.',
          'Indent is a team decision more than a technical one. Two spaces keeps deeply nested queries from wandering off the screen; four spaces reads airier; Tab matches a codebase that uses tabs, and the Tab option emits real tab characters. The choice changes whitespace only.',
          'Uppercase keywords is on by default — SELECT, WHERE, JOIN in caps, the convention many teams use to separate keywords from identifiers at a glance. Turn it off to preserve the casing you wrote. Either way the change applies to keywords; identifiers and string literals keep their text. All three choices persist together as one settings entry in this browser.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Database GUIs and editor extensions format SQL in place and are the right daily driver when you have them installed and licensed. A CLI formatter belongs inside a repo\u2019s lint pipeline. This page fits the space beside them:',
        ],
        list: [
          'Read a flattened query from a log, a chat message or a ticket without installing anything',
          'Format a query on a locked-down work machine, where extensions cannot be added',
          'Lay a query out under a different dialect\u2019s grammar before sending it to that engine',
          'Tidy a shared snippet before it goes into documentation or a code review',
          'Format once on a phone, where no IDE exists at all',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 2 MB cap exists because re-tokenizing that much SQL in one tab would stall the page; the refusal says so and suggests splitting the script into pieces. Formatting is not validation against a live server — no connection is made — and it is not repair: a query with a genuine syntax error comes back as the library\u2019s parse error, position included, until the text is fixed.',
          'The quarter-second delay is the debounce at work, not the page hanging: keep typing and the timer keeps resetting; stop, and the result lands. If the output looks unchanged right after a settings change, that is the same timer — a brief pause brings it current.',
          'Casing resolves to two modes: uppercase rewrites keyword casing; preserve leaves every token as written. If preserved output still shifts spacing around your identifiers, that is the layout pass re-flowing whitespace — the tokens themselves are never renamed. The download is plain text, .sql, with no metadata attached.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Formatting runs in this tab with the sql-formatter library; the privacy note on the page states plainly that there is no upload code on this page at all. Queries are among the most sensitive text people paste — they reveal schema names, business rules and sometimes credentials in connection strings — and none of it leaves the device.',
          'Only the panel choices persist: dialect, indent and keyword casing, under the key sow-sqlformat-settings-v1. The SQL text itself is never written to storage; it lives in the tab and disappears when the tab closes.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The six dialects are not cosmetic: the library carries per-dialect grammars, so dialect-specific syntax is recognized where it exists. When a query is portable, Standard SQL lays it out without engine-specific assumptions; when it is not, the engine\u2019s own dialect keeps its constructs from being misread.',
          'Keyword casing is one setting with two values, upper and preserve, handed straight to the library. The sample query shows the default result shape: a flattened aggregate over customers and orders comes back with each clause — select, from, join, where, group by, having, order by, limit — on its own line, conditions indented beneath their operators.',
          'The 250 ms debounce is a fixed part of the page, chosen to keep typing smooth on long queries; it is not configurable, and it does not change the output — only when the output appears. Between the debounce, the unchanged error passthrough and the whitespace-and-casing guarantee, the tool\u2019s contract is narrow on purpose: it moves characters, and nothing else.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------- capture-groups
  'capture-groups': {
    lede: [
      'Capture Groups answers the question every regex author eventually asks: what does this pattern actually capture? Give it a pattern and test text, and every match becomes a row in a table — its position in the text, the full match, every numbered group from $1 onward and every named group — so you can see at a glance what each group holds and where it comes up empty. The table is the point: not one highlighted match, but all of them, countable and exportable.',
      'The matching is JavaScript\u2019s own RegExp engine, run entirely in this tab. The g flag is always on so the table lists every match; the i, m and s checkboxes pass straight to the engine; and the x free-spacing flag is emulated locally and labelled as emulated, because JavaScript has no x flag. Results stop honestly at 5000 matches with a note to refine the pattern, test text is capped at 200 KB, and the whole table exports as JSON or CSV. Nothing is uploaded.',
    ],
    sections: [
      {
        heading: 'What Capture Groups is for',
        paragraphs: [
          'A pattern that works is not the same as a pattern whose groups land where you think. Writing a log parser, an extractor for webhook payloads, a scraper for fixed-format lines — the failure mode is always the same: the match fires, but group 3 is empty, or the timestamp swallowed the level, or a named group never appears. This page lays every match out as a row so the group contents are checkable before the pattern ships into code.',
          'It is a bench for one pattern against one body of text: paste the pattern, paste representative input — real log lines serve better than tidy examples, since real logs carry the spacing quirks — and read the table. The live match count, the capture-group total and the named-group total in the stats line tell you immediately whether the pattern does what you meant. When it does, export the rows as JSON or CSV and they become test fixtures.',
        ],
      },
      {
        heading: 'How the matching works inside your browser',
        paragraphs: [
          'The pattern is compiled with JavaScript\u2019s own RegExp constructor with your chosen flags — which means the behavior you see here is the behavior the same pattern will have in the JavaScript of your application, backtracking quirks included. The g flag is fixed on so the run collects every match rather than the first; i, m and s are the checkboxes; and if the pattern does not compile, the engine\u2019s own error text appears.',
          'The capture count is measured, not guessed: the tool compiles a probe of the pattern with an empty alternative appended, matches it against an empty string, and reads the group count off the result. The match loop then walks the text with exec, recording each match\u2019s position, full text, numbered groups and named groups. Zero-length matches — patterns that can match empty strings — are stepped past explicitly and not counted as rows, so a pattern that matches nothing but empties honestly reports zero matches.',
          'The x flag is the one exception to pass-through. JavaScript has no free-spacing flag, so the tool emulates it by stripping unescaped whitespace and # comments outside character classes before compiling. The checkbox is labelled emulated on purpose: the emulation is the honest core of PCRE\u2019s extended mode, not an exact clone, and exotic constructs can behave differently.',
        ],
      },
      {
        heading: 'Step by step: pattern to table',
        paragraphs: [
          'Paste a pattern into the Pattern box — the label notes that capture groups written with (?<name>…) get named columns. Choose flags below it; the g checkbox is already ticked, disabled and labelled always on, because a table of every match is the point of the page. Paste the test text into the Test text box, or press Try a sample to load five log lines with a pattern that pulls out timestamp, level, area and message as named groups — the sample also ticks m, since the pattern anchors to line starts.',
          'The Matches table fills live. Its stats line reads, for the sample, five matches, four capture groups, four named. Columns run #, Position, Full match, then $1 onward for every numbered group, then one column per named group. A group that did not participate in a match shows —; an empty-string capture shows "" so it is distinguishable from nothing at all.',
          'When the table is right, take it with you: Copy JSON puts the rows on the clipboard, JSON downloads capture-groups.json, and CSV downloads capture-groups.csv with a UTF-8 BOM so spreadsheet applications open it cleanly. If the run stopped early, both the stats line and a red note say it stopped at 5000 matches and suggest refining the pattern.',
        ],
      },
      {
        heading: 'Choosing the flags',
        paragraphs: [
          'The four checkboxes map to engine behavior. i makes matching ignore case. m makes ^ and $ match at every line break rather than only at the text\u2019s ends — the flag most log-line patterns need. s makes the dot match newlines, which matters when a record spans lines. Flag choices persist in this browser, so a bench setup survives a reload.',
          'x — free-spacing (emulated) is for patterns too dense to read: with it on, whitespace in the pattern is ignored and # starts a comment running to the end of the line, outside character classes, so a pattern can be laid out and annotated. Because the emulation strips characters before compiling rather than changing the engine, treat it as a readability aid for your own patterns, not as a PCRE compatibility layer.',
          'g stays on and says so. Its disabled checkbox exists so nobody wonders why only one match came back: the table is defined as every match, and the flag row keeps that contract visible. If you need first-match-only behavior, read row one — the exports carry all rows regardless.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'regex101 is the deeper debugger: step-through matching, an explanation sidebar, several regex flavors. It is the better tool when you are learning a pattern\u2019s mechanics or writing for a non-JavaScript flavor. A browser console answers one-off questions with zero setup. This page holds its own ground between them:',
        ],
        list: [
          'See every match\u2019s groups at once, in a table, instead of one match at a time',
          'Check a pattern against dozens of real log lines and export the results as fixtures',
          'Verify named-group columns before wiring the names into code',
          'Distinguish empty captures from missed captures at a glance — "" versus —',
          'Run it on a locked-down machine or a phone, with nothing installed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The test text cap is 200 KB; a longer paste is refused inline with the reason — matching that much on the main thread would stall the page — and the advice to trim it first. The match loop stops at 5000 matches, on purpose, with the note stopped at 5000 matches — refine the pattern in both the stats line and a red alert. A pattern that matches everywhere is a pattern that needs anchoring, not a bigger table.',
          'A pattern that compiles but matches nothing reports exactly that: the pattern compiles but matched nothing in this text. A pattern that matches only empty strings also reports zero rows, because zero-length matches are skipped rather than counted — a deliberate choice, since counting them would produce an endless table of nothing.',
          'Invalid patterns surface the engine\u2019s own error under Invalid regular expression —. If a pattern works here but fails in your code, compare flags first: g is always on here, and a missing m or s in the application is the usual explanation for a mismatch. Table cells truncate long captures for display only; the JSON and CSV exports carry the full values, so export rather than squint.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The pattern compiles and runs against your text entirely in this tab; nothing is uploaded. The privacy note names the exact storage key, sow-capturegroups-settings-v1, and what it holds: the flag checkboxes and nothing else. Pattern and test text are never stored.',
          'That matters more here than on most tool pages, because the text people paste into a regex bench is frequently real data — user records, tokens in log lines, customer emails. It all stays in the tab, and it is gone when the tab closes. Exports are assembled locally and handed to your disk as files.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Numbered groups are counted by opening parenthesis: the first ( in the pattern is $1, the second $2, and a non-capturing (?:…) group takes no number. The table\u2019s group columns come from the measured count, so optional groups that did not participate still get a column — showing — for that match — and the numbering matches what $1 means in replacement strings and match results.',
          'Named groups written (?<name>…) do double duty: they occupy their numbered position among the $ columns and also get a column of their own under their name, because the engine reports them both ways. The stats line counts named groups separately, and the CSV carries both the group_N columns and the name columns.',
          'The CSV layout is fixed: match_index, position, full_match, then group_1 through group_N, then the named columns; cells containing commas, quotes or newlines are quoted with doubled quotes, unmatched groups export as empty cells, and the file starts with a UTF-8 BOM for spreadsheet compatibility. The JSON export keeps null for unmatched groups instead, since JSON can say null directly — each export encodes absence the way its format can.',
        ],
      },
    ],
  },
}
