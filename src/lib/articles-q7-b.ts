import type { AppArticle } from '@/lib/article-types'

// Q7 long-form batch B — regex, password, hash, encrypt. Depth pattern:
// what it is, how it works in this tab, step-by-step, choosing settings,
// when it beats installed software, honest limits, where your content goes,
// details worth knowing. Every fact traces to the registry entry or the
// component code.

export const ARTICLES_Q7_B: Record<string, AppArticle> = {
  // ------------------------------------------------------------------ regex
  regex: {
    lede: [
      'Regex Studio is a live workbench for regular expressions: type a pattern, paste a test string, and every match lights up in place, with a table underneath listing the position, the line, the matched text and what each capture group caught. A replace preview shows the substitution before you ship the pattern into real code, and a library of ready-made patterns seeds the common jobs — e-mail addresses, URLs, ISO dates, hex colors, IPv4, duplicate words, times, HTML tags.',
      'Nothing here is simulated. The matches come from the very same JavaScript RegExp engine this browser runs for every web page, so what you see is exactly what your code will do. Invalid patterns are caught and explained instead of crashing the page, a watchdog stops runaway patterns before they can freeze the tab, and every part of the syntax is explained in plain English. Everything stays in this tab: your logs, your tokens and your test data go nowhere.',
    ],
    sections: [
      {
        heading: 'What a regex tester is for',
        paragraphs: [
          'A regular expression finds text by shape instead of by literal words: every e-mail address in a log file, every ISO date in a document, every doubled word in a draft, every line that does not fit the format you expect. Written as a pattern, the shape becomes a few dozen characters a program can apply to any amount of text.',
          'The hard part is that a pattern rarely says what you meant the first time. Quantifiers over-eat, a dot swallows a whole line, an unescaped bracket breaks everything, and the one case you forgot is the one your data contains. Iterating against real code is slow; iterating in your head is impossible. A tester gives you a scratchpad where each idea is checked in seconds against the exact text you care about.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The engine is the browser\u2019s own RegExp, compiled fresh from your pattern and flags on every keystroke. There is no translation layer, no dialect switch, no approximation: the highlighting, the group table and the replace preview all come from the same constructor your JavaScript code would call.',
          'The matching itself runs outside the page\u2019s rendering path, in a throwaway Web Worker with a 1.5-second budget and a watchdog. That matters because of catastrophic backtracking — a pattern like (a+)+$ against a long string of a\u2019s multiplies its work exponentially. The watchdog terminates the worker, the tab stays responsive, and you get a message saying the pattern is too slow rather than a frozen page.',
          'Two more guards run on every test. Zero-length matches are stepped past explicitly, so a pattern like /a*/g — which can match nothing at all — cannot wedge the engine in an infinite loop. And matching stops at 20,000 matches with a note to refine the pattern, instead of silently chewing through a huge input.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Type the pattern between the slashes at the top and tick the flags beside it. Paste or type the test string below — a paste button reads your clipboard in one tap. Matches highlight in place the moment you type, and the count sits beside the heading.',
          'Under the highlighted text, the match table lists every hit: its number, its start\u2013end position, its line, the matched text, and its capture groups — $1, $2 and named groups as $<name>, with \u2205 marking a group that matched nothing on that pass. The first 200 rows are shown; the highlighting itself keeps going for the whole string.',
          'The token breakdown above the test string splits the pattern itself into chips, each captioned in plain English — digit, word boundary, quantifier, capturing group — and clicking a chip shows the long explanation. When the pattern is invalid, the engine\u2019s own complaint is surfaced in readable form instead of a crash, so a stray bracket takes seconds to find.',
          'At the bottom, the pattern library loads a working pattern with a sample string in one click — the IPv4 seed rejects 999.1.1.1 by construction, the ISO date seed rejects a 13th month — and the cheatsheet nearby collects the whole syntax on one screen.',
        ],
      },
      {
        heading: 'Choosing the flags',
        paragraphs: [
          'The six toggles beside the pattern are the standard JavaScript flags. What each one changes:',
        ],
        list: [
          'g — global: find every match, not just the first. In the replace preview it is the difference between replacing all occurrences and only the first.',
          'i — ignore case, so Ada, ADA and ada all match.',
          'm — multiline: ^ and $ anchor to the start and end of every line, not just of the whole string.',
          's — dot matches newlines, so . can cross line breaks.',
          'u — unicode mode, so the pattern works in code points rather than code units — it matters with emoji and non-Latin scripts.',
          'y — sticky: match only at the lastIndex the engine is holding, an advanced flag for tokenizers.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Trial and error in a console works, but it mixes testing with whatever page the console is attached to, and each attempt is a line of code. Other online testers do the job, but many want accounts, run on servers, or wrap your patterns in advertising. This page runs the engine locally: paste production logs, tokens or customer rows and nothing leaves the tab, because there is nothing to send them to.',
          'One honest boundary: this is JavaScript semantics, deliberately. If your pattern will run in PCRE, Python or .NET, most of it transfers — classes, quantifiers, groups, lookaround — but those engines have features JavaScript lacks, such as recursive patterns and possessive quantifiers, and a few defaults differ. Treat the result here as the working draft and re-test in the target language when the target is not JavaScript.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 1.5-second budget is the headline limit, and the message tells you exactly that: the pattern is too slow for this input, so refine it or shorten the test string. A pattern that is merely slow per match is stopped between iterations, keeping the matches found so far; a pattern stuck inside one catastrophic backtracking loop is killed by the watchdog. Either way the tab survives.',
          'If the table seems short, remember it shows the first 200 rows and the count at the top is the real total. If a match is missing, check the flags first — most \u201cwhy does it only find one\u201d moments are a missing g — then look at greediness: switch a quantifier to its lazy form, *? instead of *, and watch the match shrink. The token breakdown names every quantifier as greedy or lazy, so the diagnosis is one click away.',
          'Invalid patterns never crash anything: the error line quotes the engine\u2019s complaint, and the token breakdown flags structural slips such as a stray closing parenthesis even while the pattern is still broken.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Your pattern and test string autosave to this browser\u2019s local storage — a draft under the key sow-regex-v1 — so a reload or an accidental tab close keeps your work. That draft lives on this device only; it is never transmitted anywhere. Clear all wipes it, along with the flags and the replacement.',
          'Share links work the same offline way: the pattern, flags, test string and replacement are encoded into the URL itself, after a #r= marker, and the link lands on your clipboard. Whoever opens it decodes the state locally; no server holds a copy, and a malformed or foreign link is ignored rather than trusted. If the clipboard cannot be reached, the page says so and points you at the browser bar instead of pretending it worked.',
          'You can verify all of this in the browser\u2019s network tab: matching, replacing and sharing produce no requests, because there is nothing on the page that knows how to send one.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Greedy and lazy: * (0 or more), + (1 or more), ? (0 or 1) and ranges like {2,5} all grab as much as the rest of the pattern allows. Add a trailing ? — *?, +?, ?? — and the same quantifier takes as few as possible. The classic bug is <.*> eating to the last > on the line when you wanted <.*?> to stop at the first.',
          'Classes and positions: [abc] matches one character from the set, [^abc] one character outside it, and ranges like a-z work inside. The shorthands \\d, \\w and \\s cover digits, word characters and whitespace — note that \\w includes the underscore, which is why it is great for identifiers and wrong for people\u2019s names. Anchors match positions, not characters: ^ and $ pin the ends of the string (or of every line with m), and \\b is the edge between a word character and anything else.',
          'Groups and reuse: plain parentheses capture and spend a $N slot; (?:\u2026) groups without capturing; (?<name>\u2026) captures with a name you can reuse as $<name> in a replacement or \\k<name> in the pattern; and \\1 re-matches the exact text group 1 caught, not the pattern inside it — which is how the duplicate-word pattern works. Lookaround — (?=\u2026), (?!\u2026), (?<=\u2026), (?<!\u2026) — checks what is ahead of or behind the current position without consuming any of it.',
        ],
      },
    ],
  },

  // --------------------------------------------------------------- password
  password: {
    lede: [
      'The Password Generator turns real cryptographic randomness into strong passwords and passphrases. Set a length and a character mix, or switch to a word-based passphrase you can type on a TV remote, and copy the result straight into your password manager. The randomness comes from crypto.getRandomValues — the browser\u2019s cryptographic source, the same one it trusts for its own security internals — never from the predictable Math.random that games and animations use.',
      'Every password is built on this device, the moment the page loads or you move a control. Nothing is transmitted, nothing is stored: close the tab and the passwords it showed are gone for good, which is exactly the behavior a password should have.',
    ],
    sections: [
      {
        heading: 'Why a generated password',
        paragraphs: [
          'Reused and guessable passwords are behind most account takeovers: one breached site leaks a password that opens three more accounts. A generated password has no meaning, no pattern and no reuse — its only job is to be one possibility among so many that no attack can try them all, and the strength meter on this page states that number directly, in bits.',
          'The page is deliberately small. It generates, it estimates strength while you generate, and it copies. It does not want an account, it does not remember you, and it never asks what the password is for — because it does not know and does not need to.',
        ],
      },
      {
        heading: 'How the randomness works',
        paragraphs: [
          'Characters are drawn with crypto.getRandomValues. One subtlety matters here: converting a random 32-bit number into a character with a plain remainder would slightly favor the first characters of the alphabet. This generator uses rejection sampling — it discards the overshoot — so every character in the pool is exactly equally likely, with no bias to exploit.',
          'The generator also guarantees its own promises: if you switch digits on, the password contains a digit. One character is drawn from each enabled class first, the rest of the length is filled from the combined pool, and the whole result is shuffled with a Fisher\u2013Yates shuffle driven by the same cryptographic source — so the guaranteed characters never sit predictable at the front.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'The page greets you with a fresh 18-character password, capitals, digits and symbols included. Copy it with the button beside it; the copy icon briefly becomes a checkmark. Change any setting and a new batch generates immediately — there is no submit step.',
          'Set the length with the slider, from 8 to 64 characters. Toggle capital letters, digits and symbols to match what the account allows. Bulk-generate up to ten at once — a set of Wi-Fi passwords for guests, or test accounts for a staging site — and press Regenerate when you want a completely new set.',
          'The strength line under the results reads like \u201c114 bits of entropy — Excellent\u201d, with a bar that fills to match. It updates as you change the settings, so you can see exactly what each toggle buys before you copy.',
          'Switch to Passphrase and the controls change to match: a word-count slider from 3 to 8, a separator box, and toggles for the inserted number and for capitalizing each word. The results keep the same list-and-copy shape, so nothing about the workflow moves — only the shape of what you copy does.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Length dominates everything. The math is bits = length \u00d7 log2(pool size), and the meter computes it live from the same pools the generator draws from. With all classes on and look-alikes avoided, the pool is 80 characters — about 6.3 bits per character — so 18 characters lands around 114 bits. The meter\u2019s bands are Weak below 55 bits, Decent from 55, Strong from 75 and Excellent from 100.',
          '\u201cAvoid look-alikes\u201d trades a few bits for legibility: it drops l and o from lowercase, I and O from capitals and 0 and 1 from digits, so a password read off paper or a phone screen cannot mistake a 1 for an l. Leave it off when only a password manager will ever type the password — the wider pool is worth marginally more there.',
          'The symbols pool is !@#$%^&*()-_=+[]{};:,.?/ — 24 characters chosen to pass most site forms. Sites that reject certain symbols are exactly why the toggle exists: drop the class instead of fighting the form.',
          'Passphrase mode draws 3 to 8 words from a fixed list of 180 short, common words, joins them with your separator (up to 3 characters, a hyphen by default), optionally capitalizes them, and can insert a two-digit number at a random position. Each word carries about 7.5 bits, so four words plus the number lands near 39 bits — the meter will honestly call that Weak. Passphrases buy typability, not maximal strength: push to 6\u20138 words when you need more than memorable.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A password manager\u2019s built-in generator is the right daily tool — it types straight into the vault. This page covers the moments around it:',
        ],
        list: [
          'You are on a machine where you cannot install anything — a work PC, a library terminal, a friend\u2019s laptop',
          'You need a typeable passphrase for a TV remote, a console or a printed Wi-Fi card',
          'You need ten passwords at once for accounts a form makes you create one by one',
          'You want to see the entropy math change as you turn the knobs, rather than trust a colored bar',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Nothing is saved, so refreshing the page re-rolls every password. Copy before you leave — the bulk list exists precisely so one visit can cover several needs. Even the option toggles reset on reload; there is no settings entry remembering them.',
          'The meter scores the generator\u2019s own output from the same pools it draws from; it does not score a password you type in by hand. The separate Password Strength tool does that — and when it finds your phrase too weak, its suggestion appears here, delivered through this browser\u2019s sessionStorage and erased the moment it is read.',
          'Site rules are the usual friction: length caps, banned symbols, required classes. The slider and toggles cover the common cases — up to 64 characters, any mix of classes — and the one-character-per-class guarantee means the result always satisfies the boxes a form ticks. If copy fails because the clipboard is blocked, the page says so and asks you to select and copy by hand rather than pretending.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'This is a zero-persistence tool. The passwords exist in this tab\u2019s memory and nowhere else: not transmitted, not logged, not stored — no draft, no history, no account. There is no upload code on the page, so there is nothing a network tab can show you; nothing leaves the device at any point.',
          'Closing the tab releases the memory and the passwords are unrecoverable, by design. That is the feature: a tool that cannot leak your password is a tool that never had anywhere to leak it to. The one cross-tool path is the strength-checker handoff mentioned above — a single suggestion in this browser\u2019s sessionStorage, cleared the moment this page consumes it.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Entropy in one line: each bit doubles the number of guesses an attacker must try. Lowercase letters alone give about 4.7 bits per character; the full mixed pool here about 6.4; the look-alike-free pool about 6.3. An 8-character lowercase password is roughly 38 bits — Weak — and even 8 characters over the full mixed pool is about 51, still Weak on this meter. That is why the slider starts at 8 and defaults to 18.',
          'Why Math.random is banned: its output is a predictable sequence seeded from the clock — fine for shuffling a card game, fatal for passwords, because an attacker who knows roughly when a value was generated can narrow the search enormously. crypto.getRandomValues is a cryptographic random number generator built for exactly this job.',
          'Modulo bias, briefly: a 32-bit random number does not divide evenly by, say, 26, so taking remainders favors the first letters slightly. Rejection sampling throws away the excess range before taking the remainder, which restores perfect uniformity. Fisher\u2013Yates is the standard unbiased way to shuffle. None of these details are visible in the output — that is the point: the output is just a password, and the guarantees live underneath.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------------- hash
  hash: {
    lede: [
      'Hash & Verify computes the MD5, SHA-1, SHA-256 and SHA-512 checksum of any file or any piece of text, then compares them against the hash the publisher published. That comparison is the difference between \u201cthe download finished\u201d and \u201cthe download arrived exactly as it left\u201d: corrupted in transit, truncated, or swapped by something hostile — the hash will tell you.',
      'Everything runs on this device. The SHA digests come from the browser\u2019s own crypto engine, MD5 from a compact implementation running in the tab, and files are read in 8 MB slices so an ISO-sized download does not freeze the page. No byte of the file ever leaves your machine.',
    ],
    sections: [
      {
        heading: 'What a checksum is for',
        paragraphs: [
          'A hash is a one-way function: it reads any input — a one-line note or a 4 GB disk image — and produces a fixed-length fingerprint, 32 hexadecimal characters for MD5, 64 for SHA-256. The input cannot be recovered from the fingerprint, and the fingerprint changes completely if even one byte of the input changes. Same file, same hash, on any device, computed by any correct tool.',
          'Verification is a two-sided ritual. The publisher computes the hash of the file and publishes it — on the download page, in a SHA256SUMS file, in a release note. You hash your copy and compare. Match, and the bytes you hold are the bytes that left, bit for bit. No match, and something changed between there and here: a broken download to retry, or a file you should not trust.',
          'The page is built around that ritual: all four digests at once, in the hex form publishers use, with a paste box that answers \u201cmatch or not\u201d in plain words.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'SHA-1, SHA-256 and SHA-512 are computed by crypto.subtle.digest — WebCrypto, the browser\u2019s native engine. MD5 is a different story: Web Crypto deliberately does not offer MD5, so a compact, standard implementation of it runs in the tab instead. The output is the same 32 characters every other correct MD5 tool produces.',
          'Files never load whole. The reader walks the file in 8 MB slices, hashes each chunk incrementally, and yields to the interface between slices, so the page holds one chunk in memory at a time and a 2 GB disk image hashes as smoothly as a thumbnail. Text is UTF-8 encoded before hashing and updates as you type, which makes it handy for tokens, config values and keys you want to fingerprint without a terminal.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Pick the source — a file or text. Drop the file: any type works, ISO, ZIP, APK, whatever the publisher published a checksum for. The digest rows appear with the algorithm name, its digest size in bytes, the hex string, and a copy button per row.',
          'The Compare chips choose which algorithms sit in the comparison — untick what you do not need; the ticked set is the one thing this page remembers between visits. A Wrap toggle lets long digests break across lines on a narrow screen instead of truncating.',
          'Now paste the publisher\u2019s hash into the expected-checksum box. Case is ignored and stray spaces at the ends are trimmed; the input must be 32 to 128 hexadecimal characters, and anything else gets a gentle hint (MD5 = 32 chars, SHA-256 = 64\u2026). The verdict is explicit: \u201cMatch — the file is exactly what was published\u201d, or \u201cNo match with any of the four hashes. The file differs — do not trust it blindly.\u201d',
        ],
      },
      {
        heading: 'Choosing the algorithm',
        paragraphs: [
          'You do not have to guess which algorithm the publisher used: the verify box compares your paste against all four computed digests at once, so the match is found whichever it was. The chips control the display, not the verdict. What each digest is worth:',
        ],
        list: [
          'MD5 — 16-byte digest, 32 hex chars. Broken for security: collisions can be crafted. Still the only thing some legacy publishers list; fine for catching accidental corruption, never a basis for trusting an untrusted source.',
          'SHA-1 — 20-byte digest, 40 hex chars. Deprecated for security too, but common in older release notes.',
          'SHA-256 — 32-byte digest, 64 hex chars. The modern default; prefer it whenever a publisher offers it.',
          'SHA-512 — 64-byte digest, 128 hex chars. Same family, bigger digest; computed here only for files up to 64 MB.',
        ],
      },
      {
        heading: 'When this beats the command line',
        paragraphs: [
          'The command line does this job well — sha256sum on Linux and macOS, certutil -hashfile on Windows — and it remains the right tool above the sizes this page accepts. What the terminal assumes, though, is a shell and a local file, and plenty of real moments have neither:',
        ],
        list: [
          'A phone or tablet, where the ISO or APK sits in the downloads folder and no terminal exists',
          'A locked-down work machine where you cannot install or run anything',
          'A quick fingerprint of a token or string, without opening a shell',
          'A teaching moment, where seeing all four digests side by side shows what \u201csame file, same hash\u201d means',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The caps are stated, not silent. A file above 2 GB is refused with a message that names sha256sum and certutil for the job. SHA-512 above 64 MB is left out of the comparison with the reason shown — Web Crypto offers no streaming form of it, and holding a giant file whole just for one digest is a poor trade. If the device cannot give the reader enough memory, a readable error asks you to try a smaller file.',
          'A no-match verdict has ordinary causes worth ruling out before panic: the publisher\u2019s hash belongs to a different version or build of the file; the file was repacked or re-encoded after hashing; the hash you pasted was for a different variant. The verdict itself does not know which — it only knows the bytes differ.',
          'And a match has a boundary every verifier should know: it proves the file matches the hash, not that the hash is honest. If the site serving the file were compromised, the published hash could have been replaced along with it. When the stakes are high, get the expected hash from a channel separate from the download — a signed release page, a mirror, a second source.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The page remembers exactly one thing between visits: which algorithm chips you ticked, in a settings entry named sow-hash-settings-v1. That is deliberate — re-ticking a half-ticked compare set on every visit is wasted time, and the choice reveals nothing about what you hashed.',
          'Everything else is session-only. The file is read into the tab\u2019s memory, hashed in slices, and dropped; the text and the expected checksum live in the page\u2019s fields and nowhere else; nothing is written to storage and nothing is sent anywhere. There is no upload code on the page at all, which you can confirm by watching the network tab while a large file hashes: no requests, just the digest rows filling in.',
          'Close the tab and the memory is released. There is no copy of your file on any server to request deletion of, because there was never a server.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'A hash is not encryption. Hashing is one-way and keyless — you cannot recover the input, and you cannot decrypt a hash, only compare. Encryption is reversible with the key, which is a different job for a different tool (the Encrypt tool on this site does that one).',
          'Hex encoding is a display choice: digests are 16\u201364 raw bytes, and hexadecimal doubles the length — 16 bytes become 32 hex characters. Lowercase is the convention publishers mostly follow, but the verify box trims and lowercases your paste, so either case works.',
          'Why all four at once: publishers pick different digests for different eras and reasons, and re-running a hash per algorithm on a 2 GB file is a waste of your time. One pass produces all of them, and the incremental design means the extra digests cost the same single read.',
          'Avalanche is the property that makes the ritual meaningful: change a single bit anywhere in the input and roughly half of the output bits flip. Two nearly identical files therefore have completely different fingerprints, which is exactly what lets a one-character difference in a 4 GB image announce itself.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- encrypt
  encrypt: {
    lede: [
      'Encrypt locks a file or a piece of text behind a password using AES-256-GCM — the authenticated cipher browsers use to protect TLS traffic — and hands you back a .enc file or a Base64 block you can paste into a chat. Only the password opens it. The key is stretched from your password with PBKDF2-SHA256 at 310,000 iterations, and it never leaves this tab.',
      'This is real encryption, not an encoding: without the password, the contents are computationally unrecoverable. The page is also honest about the price — there is no password recovery, so a lost password means lost data — and a wrong password refuses to decrypt instead of producing garbage.',
    ],
    sections: [
      {
        heading: 'What it is for',
        paragraphs: [
          'The everyday cases: a document that will travel through someone else\u2019s mail server, a scanned ID that has to be emailed, a recovery phrase or API key that needs to cross a chat app, a folder of photos an upload form insists on receiving. Encrypt first, and the transport stops mattering — the file that arrives is unreadable without the password you agreed on separately.',
          'Text mode exists for the secrets that are naturally text: paste the note, get a Base64 block, send it like any other message. The recipient pastes it back into this page, types the same password, and reads the original. No account is involved on either end; the shared secret is the password you agreed on out of band.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Everything runs on WebCrypto, the browser\u2019s native cryptography engine. Your password is fed through PBKDF2-SHA256 — a key-derivation function that hashes it 310,000 times, mixed with a fresh random 16-byte salt — and the result is a 256-bit AES-GCM key that the engine marks non-extractable: no script, including this page\u2019s, can read the key back out. It exists only inside the crypto engine for the duration of the operation.',
          'Every operation also gets a fresh random 12-byte IV, so encrypting the same file twice with the same password produces two different containers. GCM is an authenticated mode: the ciphertext carries a tag checked during decryption, which is why a wrong password — or a single flipped bit anywhere in the file — fails with an error instead of decrypting to garbage.',
          'One environment requirement, stated rather than glossed: Web Crypto needs a secure context, so the page must be served over HTTPS. If the browser is not offering it, the page tells you encryption is unavailable rather than falling back to something weaker.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Choose Files or Text, then the direction. To encrypt a file: drop it — any type — type a password twice (a mismatch is flagged before the button becomes available), and press Encrypt file. A file named <name>.enc downloads, and the confirmation line reports both sizes. The container-details panel underneath shows the algorithm and key-derivation parameters, with the salt and IV behind a Show toggle.',
          'To decrypt: drop the .enc, type the password it was encrypted with, press Decrypt file, and the original file comes back under its original name. A wrong password is not guessed at; the page reports \u201cWrong password, or the file is damaged\u201d and downloads nothing.',
          'Text mode works the same way with a paste box instead of a drop zone. Encrypting shows the container as Base64 with a character count; copy it or download it as a .txt. Decrypting accepts the Base64 with line breaks and spaces included — they are stripped — and restores the original text. Copy everything, in text mode, puts a labeled block on your clipboard: algorithm, parameters, salt, IV and the container itself.',
        ],
      },
      {
        heading: 'The container, byte by byte',
        paragraphs: [
          'There are no cipher knobs to fumble — one documented container, deliberately. Every operation, file or text, writes the same layout, and the page prints it:',
        ],
        list: [
          'Bytes 0\u20134 — the magic letters KENC1, which identify the format',
          'Byte 5 — the format version, currently 1',
          'Bytes 6\u201321 — the PBKDF2 salt, random, fresh every operation',
          'Bytes 22\u201333 — the AES-GCM IV, random, fresh every operation',
          'Bytes 34 onward — the ciphertext itself',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Services that \u201cencrypt files online\u201d usually want an account and always want the file — on their servers, for the duration. This page has no upload code at all, so the encrypted result is produced without the plaintext ever having anywhere to go.',
          'Password-protected ZIPs are the other habit worth examining: the encryption quality depends on the tool that made them, some rely on old crackable algorithms, and some unzip apps quietly ignore the password. Here the cipher is the browser\u2019s own AES-256-GCM and the authentication is built in.',
          'Fair comparison, the other direction: GPG or age remain the better workflow for large files, many files at once, or key-based setups — the page itself points you there at the 256 MB cap. For one file, on a machine with nothing installed, or for a secret inside a chat message, this page is the shorter path.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The hard limit is 256 MB, because the whole file is held in this tab\u2019s memory. The refusal message says exactly that and names age and GPG for bigger jobs. The harder limit is the password: there is no recovery, no reset, no hint. Lose the password and the data is gone — that is what encryption that actually works costs.',
          'The strength meter helps you avoid the weakest failure mode. It estimates entropy from the character classes your password uses — 26 lowercase, 26 capitals, 10 digits, 33 others — and checks the password against a built-in list of the most common breached passwords, including the usual substitutions, so passw0rd and p@ssword are recognized and called very weak no matter what the math says. A reused phrase deserves the same suspicion: if it is used anywhere else, assume it is already known, and the page says so beside the meter.',
          'Refusals you might meet, all deliberate: a file that does not start with the KENC1 magic is refused with an explanation naming the other tools\u2019 formats; a container from a newer format version is refused with nothing decrypted; encrypting an .enc file again is allowed but flagged, because a second layer is rarely what you want; an empty password is refused outright.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Zero persistence, concretely. The password, the plaintext, the derived key and the decrypted result exist in this tab\u2019s memory and nowhere else. There is no upload code on the page, so no request can carry any of it; there is no draft, no history, no settings entry — even the mode resets when you reload. Close the tab and every trace is gone.',
          'The salt and IV you can reveal in the details panel are the exception that proves the rule: they live inside the container header itself, because decryption requires them, and knowing them reveals nothing. The password never appears in the container in any form.',
          'What happens next is yours to control: the .enc file downloads to your disk, the Base64 sits on your clipboard, and the plaintext original stays exactly where it was. Delete it, keep it, or encrypt it again — the page has no opinion and no record.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Key derivation is the piece most people have never met: passwords make poor keys because humans pick memorable ones from a small space. A KDF like PBKDF2 burns CPU on purpose — 310,000 SHA-256 rounds here — so every guess an attacker tries costs the same 310,000 rounds. That is what turns \u201cbillions of guesses per second\u201d into a much slower hunt.',
          'The salt defeats precomputation: because it is fresh and random for every operation, an attacker cannot prepare a table of password-to-key mappings that works across containers, and two people encrypting with the same password still get different keys. The IV defeats repetition: with a fresh 12-byte value per operation, identical plaintexts produce different ciphertexts — and GCM\u2019s security depends on that value never repeating with the same key, which the fresh random draw delivers in practice.',
          'Authenticated encryption is why the error message can be so confident: GCM\u2019s tag is computed over the ciphertext with the key, so any wrong password or any tampering breaks the check during decrypt. And the non-extractable key is a small property with a large consequence: the AES key is born inside the crypto engine and dies there, invisible to every script on the page.',
          'Last distinction, the commonest confusion: Base64 is an encoding, reversible by anyone; encryption is reversible only with the key. The text mode output is both at once — a Base64 rendering of an encrypted container — so it travels through any chat or email intact and still gives up nothing without the password.',
        ],
      },
    ],
  },
}
