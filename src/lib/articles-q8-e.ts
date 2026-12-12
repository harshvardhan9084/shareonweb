import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch E — totp, hmac-signer, shamir, hex-view. Depth pattern:
// what it is, how it works in this tab, step-by-step, choosing settings,
// when it beats installed software, honest limits, where your content goes,
// details worth knowing. Every fact traces to the registry entry or the
// component code.

export const ARTICLES_Q8_E: Record<string, AppArticle> = {
  // ------------------------------------------------------------------- totp
  totp: {
    lede: [
      'The 2FA Code Generator turns a two-factor secret into the code a site asks for at sign-in. Paste an otpauth:// enrollment URI or a bare base32 secret, and the page shows the live six- or eight-digit code, a countdown bar to its expiry, the true next code, and a scannable enrollment QR for carrying the account to another device. Several accounts can sit side by side in one session, each with its own countdown, and a demo forges a complete enrollment to watch before trusting the page with anything real.',
      'Every code is computed in this tab by the browser\u2019s own WebCrypto engine, using the same RFC 6238 arithmetic an authenticator app runs — which is why the numbers match: for the same secret and the same clock, the math is the math. The storage story is short, deliberately: accounts live in component state, a reload wipes every one, and only two defaults persist — the digit count and the period new accounts start with — neither containing a secret. This page does time-based codes only; counter-based HOTP is refused by name, because it is a different scheme, not a broken paste.',
    ],
    sections: [
      {
        heading: 'What a 2FA code generator is for',
        paragraphs: [
          'When a site offers two-factor authentication, enrollment hands your authenticator a shared secret, usually by QR code, and from then on every sign-in wants the current code — a short number that changes each time step and that the server re-computes from the same secret. A generator simply holds the secret and shows the number. The math is public and small — a hash, a counter, a few bytes of arithmetic — and needs no particular app, account, or server.',
          'A web page fills the role at moments an app cannot: the phone is charging in another room while you sign in on the desktop; a locked-down work machine where nothing installs; an exported secret to check against the codes the site expects; a teaching moment where the countdown and next code explain what the number is. The demo account, forged from 160 random bits, makes the cycle inspectable without a real secret.',
          'The honest framing: for daily two-factor, an authenticator app remains the better home — it persists, survives reloads, and quietly corrects for clock drift, which this page cannot. Treat this page as the on-demand second device, not the permanent one.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The paste box accepts two shapes. A whole otpauth://totp URI — the format authenticator apps export — is parsed by hand: issuer and label from the path (percent-decoded, split at the first colon), algorithm, digits and period from the query, secret= required. A bare secret goes through a hand-written RFC 4648 base32 decoder — alphabet A\u2013Z and 2\u20137, five bits a symbol, bytes assembled most-significant-first. Spaces, dashes and lowercase are stripped first, missing padding is tolerated, and an invalid character reports its exact position — \u201cposition 12\u201d beats \u201cbad input\u201d.',
          'Then RFC 6238, as written: time divided by the period gives a counter, encoded as an 8-byte big-endian integer; WebCrypto computes HMAC over it with the URI\u2019s hash — SHA-1 default, or SHA-256 and SHA-512 where the URI names them — under a key imported as raw bytes; and RFC 4226 dynamic truncation turns the MAC into a code: the last nibble picks an offset, four bytes form a 31-bit number with the top bit masked, and a modulo by 10 to the power of digits leaves the code, zero-padded. The next code is computed at counter+1, so the rollover preview is the real value. The math matches the RFC\u2019s Appendix B vectors.',
          'A 250-millisecond tick keeps the countdown smooth; codes recompute only when a window actually rolls over.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Paste into the box labeled \u201cPaste an otpauth:// URI or a base32 secret\u201d; the paste button reads the clipboard in one tap. Multiple lines add multiple accounts at once, and spaces, dashes and lowercase are stripped before decoding. Add account commits the paste; any failing line names its reason while the good lines still load.',
          'The live card shows the featured account: its name, a line reading SHA-1 \u00b7 6 digits \u00b7 every 30 s — marked \u201cfrom the URI\u201d when the URI set them — and a Copy code button carrying the raw digits. The code renders large and grouped, with \u201cExpires in N s\u201d and a draining bar beneath, and \u201cNext:\u201d previewing the code that follows.',
          'Digits (6 or 8) and Period (30 s or 60 s) sit on the card as chips, with the page\u2019s note that a server expects its own values — match the enrollment if one exists. Below, \u201cAccounts in this session\u201d lists every loaded account with its countdown; click one to feature it or remove it with the trash button. Ten accounts fit in a session.',
          'The QR card says what it is: \u201cEnroll the same secret on another device.\u201d The code is drawn on a canvas in this tab, with the plain URI and grouped base32 secret beside it. The warning is explicit — anyone who sees the QR, or photographs it, can generate your codes — so show it only to the device you are enrolling.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Every knob that matters was decided by the server at enrollment; the page surfaces what the URI declared and lets you override the rest:',
        ],
        list: [
          'Digits — 6 or 8. The RFC defines both; most enrollments use 6. The length must match what the server expects, or the sign-in form rejects the paste before the math matters.',
          'Period — 30 s or 60 s on the picker. A URI may declare any whole-second period from 1 to 120, and the account ticks on that window; the picker covers the values enrollments use.',
          'Algorithm — read from the URI, never guessed. SHA-1 is the RFC\u2019s original variant and what most enrollments name; SHA-256 and SHA-512 are accepted when named; anything else is refused with the reason.',
          'Defaults — the digit and period you last picked persist as starting values for accounts whose URI is silent; a manual override retires the \u201cfrom the URI\u201d note, because your values are the ones that count now.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'An authenticator app is the right home for daily two-factor, and nothing here argues otherwise. What a page offers that an app does not: nothing to install, which matters on locked-down machines; a second screen when the phone is elsewhere; and an inspectable implementation — countdown, next code, enrollment QR and grouped secret visible at once — for checking an exported secret or seeing what an app does.',
          'Against a command-line TOTP tool, the math is identical; the terminal prints a number and stops, while this page shows the window it lives in — how long it survives and what replaces it. Against other web generators, the difference is storage: many keep your secret server-side; this one wipes its state on reload.',
          'One boundary stated plainly: a shared or borrowed computer is a poor home for a live enrollment secret. A code is a shared secret displayed in the clear — the page never claims otherwise — and the QR is that secret in disguise. The demo exists so the mechanics can be learned on random bytes.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Refusals are named, not guessed: an invalid base32 character reports its position; a zero-byte secret is rejected; a URI without secret=, an unknown otpauth type, digits other than 6 or 8, a period outside 1\u2013120 seconds, and an algorithm WebCrypto does not offer here all come back with the reason. HOTP gets its own explanation: counter-based is a different scheme that shares truncation but not the counter.',
          'The commonest real failure is a clock, not a paste: the page says so in its footnote — the codes assume this device\u2019s clock is right. If a server rejects codes while the math is faithful, the usual culprit is drift — authenticator apps correct for it, a web page cannot. Fix the clock, or compare a few codes against a working app.',
          'Operational caps, all deliberate: ten accounts per session — adding more says \u201cThat would exceed 10 accounts — remove one first.\u201d A reload wipes every account; that is the privacy design, not a bug. A QR can fail to draw on an unusually long URI: \u201cCould not draw the QR — the URI may be too long.\u201d',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The secret lives in component state and nowhere else. It is never written to storage, never sent anywhere, and a reload — or the trash button beside an account — removes every trace. The one key the tool writes, sow-totp-settings-v1, holds exactly two numbers: the digit and period defaults for future accounts. No secret, no label, no URI ever reaches it.',
          'There is no upload code on the page. The QR is drawn on a canvas locally; the copy button uses your clipboard; the demo secret is generated on-device. One nuance, stated because it is true: the QR renderer loads as a script chunk when first needed — code arriving, not data leaving.',
          'What the page cannot protect against is the screen itself: the code is displayed in the open because that is its job, and anyone watching it, or photographing the enrollment QR, learns what it shows. The page warns about the QR and leaves the rest to the room you are sitting in.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'TOTP and HOTP are siblings: both hash a counter and apply the same truncation, but HOTP advances its counter on each event while TOTP derives it from the clock — a time window stands in for events. That is why a HOTP URI is refused by name rather than converted: with no event counter, the page could only produce wrong answers.',
          'Base32 is why secrets survive travel: thirty-two unambiguous symbols — capitals and the digits 2\u20137 — carry five bits each, so a secret crossed by line wrapping, case mangling or stray dashes still decodes, and the RFC-permitted padding is optional. The decoder rebuilds the bytes most-significant-first and tolerates a partial final symbol.',
          'Dynamic truncation turns the hash into a human-scale number: the MAC\u2019s last nibble chooses a starting byte, four bytes form a 31-bit integer (the top bit masked so the sign cannot interfere), and a modulo by 10 to the power of digits leaves the code. Every conforming authenticator performs the same steps — the whole reason the numbers here match the ones on your phone.',
          'The SHA-1 default is a compatibility fact, not an oversight: RFC 6238 defined its variants over SHA-1 and most enrollments still name it, while SHA-256 and SHA-512 serve services that use them. The page never invents a hash — it takes the one the URI declares.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ hmac-signer
  'hmac-signer': {
    lede: [
      'HMAC Signer computes RFC 2104 keyed signatures live as you type, entirely in this tab — the debugging bench for API authentication. Type the message and the key, pick a hash — SHA-1, SHA-256, SHA-384 or SHA-512, all through the browser\u2019s WebCrypto engine — and the digest appears in hex, Base64 and Base64url at once, each with a copy button, alongside byte counts for both inputs. The key auto-detects its encoding and states the reason it decided, with a one-click override.',
      'The page is honest about the two things tools like this usually oversell. The compare card folds every byte pair into one accumulator before a single branch — better than a naive loop, and still not a guarantee of true constant-time comparison, which JavaScript cannot promise; the page says so instead of insinuating it. And storage is split by sensitivity: the key is never written anywhere under any setting, the message drafts to this browser only while \u201ctreat as secret\u201d is off, and flipping that toggle deletes the stored draft on the spot.',
    ],
    sections: [
      {
        heading: 'What HMAC signing is for',
        paragraphs: [
          'HMAC is a checksum with a key baked in: the message and a shared key produce a fixed-length digest; the same key over the same bytes reproduces it exactly, and anything altered — one bit, one trailing newline — or any wrong key produces a different one. APIs sign request payloads so the server can verify the sender holds the key; webhook providers sign each callback so your receiving code can tell genuine events from forgeries; and when a client\u2019s signature is rejected, someone has to find out why.',
          'That debugging is the job here. Recompute the signature your code should produce, see it rendered in the encoding your API speaks, paste the expected digest from the documentation, and get a plain match or mismatch — with the byte counts that expose the classic culprit, a trailing newline the API counted and you did not. It is a bench, not a production verifier: the checking that guards a live server belongs in that server\u2019s code.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The HMAC construction is two hashes: an inner hash over the key mixed with one fixed pad followed by the message, and an outer hash over the key mixed with a second fixed pad followed by the inner result. WebCrypto performs all of it — the page imports the key as raw, non-extractable bytes, calls sign, and formats the MAC. No crypto is hand-rolled here; the hand-written part is the byte plumbing, hex and Base64 and Base64url per RFC 4648, written out because the built-ins throw opaque errors and Base64url has no built-in at all. Decode failures name a position.',
          'The key\u2019s encoding is detected, not assumed. A string is read as hex or Base64 only when its charset and length genuinely allow it and it carries binary-looking evidence — digits or +/= or -_ characters, or enough length that text is unlikely; anything else reads as plain UTF-8, which is what RFC 4231\u2019s ASCII key strings like \u201cJefe\u201d mean. The reason appears under the field, and short letter-only strings that fit both alphabets are treated as text with the override one click away.',
          'The digest recomputes on every keystroke, debounced briefly so typing stays smooth. The message is read as UTF-8 bytes; the key as the chosen encoding. Nothing in the pipeline touches the network.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'The Message box asks for \u201cthe exact bytes your API signs — including any newlines\u201d, with a paste button. Underneath sits the \u201cTreat as secret (stop persisting)\u201d switch and a status line spelling out which mode is active — drafting to this browser, or memory only.',
          'The Key field is masked like a password, with a show/hide eye beside it and its own paste button. As you type, a line reports the assumption — \u201cAssumed hex — every character is 0\u20139a\u2013f and the length is even\u201d, or the UTF-8 reading with its reason — and Override chips force Auto, hex, base64, base64url or UTF-8 text. While the field is empty, the page states its rule plainly: the key is never saved — typed once, kept in this tab\u2019s memory.',
          'Hash chips (SHA-1, SHA-256, SHA-384, SHA-512) and Output chips (Hex lowercase, Base64, Base64url) sit in their own card. The digest card then shows the headline digest under the title HMAC-SHA256 digest — with the byte-count line \u201cmessage: N bytes \u00b7 key: M bytes\u201d — and a table listing all three encodings of the same digest, marking the one shown above and offering a copy on each.',
          'The compare card asks for the \u201cExpected digest — paste from your API docs\u201d and reads it liberally — hex first, then Base64url, then Base64 — naming which reading it used. The verdict line answers Match or No match with the arithmetic attached: how many bytes were compared, or where the lengths diverge, and the reminder that a trailing newline is the classic culprit. A sample button loads the RFC 4231 test vector, filling the key \u201cJefe\u201d and its message; the digest computes live, and the compare box stays empty for your own expected value.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Four choices govern the output, and one of them governs storage:',
        ],
        list: [
          'Hash — SHA-256 is the default; the four hashes produce 20, 32, 48 and 64-byte digests respectively. The algorithm must be the one your API names: identical bytes under a different hash are a different signature.',
          'Output encoding — hex lowercase is what documentation usually prints; Base64 is what headers often carry; Base64url is the unpadded, URL-safe variant. All three are computed from the same bytes every time — the chip only chooses which one headlines.',
          'Key encoding — Auto reads hex, Base64, Base64url or UTF-8 and shows why it decided. Override when a text key happens to look like Base64, or when a short hex key reads as text; a wrong reading silently produces a valid-looking but different digest.',
          'Treat as secret — off, the message drafts to this browser so a reload keeps it; on, typing stays in memory only and the stored draft is deleted the moment the toggle flips.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'The openssl command line computes HMACs faithfully and belongs in scripts and CI. A browser page wins where the terminal is absent — phones, tablets, locked-down machines — and in three small ways everywhere: decode errors that name a position instead of an opaque complaint; all three output encodings side by side, because APIs disagree about which one they print; and a built-in RFC test vector that shows the page computing a known-correct digest before you trust it with a real one.',
          'The fair boundaries, stated here as the page states them: verification code belongs in your server, using the language\u2019s native timing-safe compare — this comparison is a debugging convenience, not a side-channel guarantee. And a production key typed into any page is a decision to weigh: here it never touches storage, but the device and the screen are part of the threat model either way.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The trailing newline is the classic failure, which is why the byte counts sit beside the digest and why the mismatch note names the culprit outright: the API signed a body that ended in a line break, and the paste here did not. Same visible text, different bytes, different signature.',
          'Decode refusals are specific: an odd-length hex string is told it needs two characters per byte; a dangling Base64 character, padding that appears before the end of the data, and invalid characters anywhere all report their position. An empty key is refused with the reason — WebCrypto rejects zero-length keys, as the RFC requires a key — and a combination WebCrypto itself refuses surfaces the engine\u2019s message verbatim.',
          'On the compare side, the expected digest must be hex, Base64 or Base64url — anything else gets \u201cnot recognizable as hex, Base64 or Base64url — check what your API returned\u201d. A mismatch has ordinary causes to rule out in order: the key read under the wrong encoding, the wrong hash selected, or the message changed in transit. When the lengths already differ, the note says so before bytes are compared.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The key is the sensitive half, and it is treated accordingly: never stored under any setting, typed once into a masked field, held in this tab\u2019s memory only. The show/hide toggle exists so the value can be checked without remaining on screen.',
          'The message is the other half, and its persistence is conditional by design. While \u201ctreat as secret\u201d is off, the text drafts to this browser under sow-hmac-signer-message-v1, about half a second after typing; while it is on, that key is deleted — including on restore, where a stored draft is removed instead of brought back. The expected digest is session state only, never persisted. Control choices — hash, output encoding, key-encoding override, the toggle — persist under sow-hmac-signer-settings-v1.',
          'Nothing is uploaded: signing runs against the WebCrypto engine in this tab, and you can confirm the quiet by watching the network panel while a digest recomputes.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The double-hash construction is not decoration. Hashing key and message together naively is vulnerable to length-extension: an attacker who saw one digest can compute the digest of key plus message plus their own suffix without knowing the key. HMAC\u2019s inner and outer pads — fixed constants in RFC 2104, mixed into the key before each hash — close that door, which is why every API that signs with a keyed hash uses this construction.',
          'Base64 and Base64url encode the same bytes with different alphabets: + and / in the standard form, - and _ in the URL-safe one, which drops the padding to survive inside tokens and query strings. That is also why the same digest legitimately looks different in different documentation, and why this page shows all three rather than asking you to convert.',
          'Constant-time comparison is a countermeasure against timing leaks: a loop that bails out at the first differing byte runs faster the earlier the difference is, and that timing can leak how much of a digest an attacker guessed. Folding every byte pair into one XOR accumulator and branching once removes the early exit. JavaScript still cannot promise what native constant-time APIs do — hence the page\u2019s caveat, and the rule that live verification belongs in your server\u2019s verify call.',
          'RFC 4231 exists so implementations can prove themselves: its vectors publish messages, keys and expected digests. The sample here is its second case — key \u201cJefe\u201d, message \u201cwhat do ya want for nothing?\u201d — and the expected hex is deliberately not prefilled, so the tool verifies your pasted values rather than appearing to verify itself.',
        ],
      },
    ],
  },

  // ----------------------------------------------------------------- shamir
  shamir: {
    lede: [
      'Secret Split takes a text secret — a password, a recovery phrase, an API key — and splits it into Shamir shares, any K of which restore it while fewer than K reveal nothing at all. Not \u201chard to crack\u201d: nothing, in the information-theoretic sense, even with unbounded computing power. Choose 2\u201312 shares and a threshold, and the page hands back K-of-N base64 strings that you store yourself, in different places, so that losing some is survivable and stealing some is not enough.',
      'The math runs in this tab, hand-written: GF(256) polynomial evaluation with every random coefficient drawn from crypto.getRandomValues, and each share carrying a version byte, its index and a CRC32 so a damaged paste is caught by name at combine time. Nothing is saved — the secret, the shares and the combine box are component state, wiped by a reload; only the slider defaults persist. The one irreversibility is stated on the page and repeated here: lose K of N shares and the secret is gone forever.',
    ],
    sections: [
      {
        heading: 'What secret splitting is for',
        paragraphs: [
          'A secret written down once is a single point of failure: one fire, one theft, one forgetful drawer, and it is gone — while a dozen photocopies lower the loss risk and raise the theft risk in the same stroke. Shamir splitting separates the two: N shares spread the secret across places, and the threshold K decides how many pieces are enough. Losing up to N\u2212K of them is survivable; an attacker who gathers fewer than K holds usable nothing.',
          'The shapes are everyday ones: 2-of-3, one share per drawer, two to restore; 3-of-5 among people, where no single person can act alone; a high threshold for a secret whose theft matters more than its loss, a low one where the reverse is true. The demo round trip exists for the first minute: it splits a built-in demo secret with your current settings, shuffles a random K-subset into the combine box, and restores it in front of you — the mechanics proven before any real secret is typed.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The arithmetic lives in GF(256), the field of bytes: numbers 0\u2013255 where addition is XOR and multiplication follows the AES polynomial x^8 + x^4 + x^3 + x + 1 (0x11d), with log and exp tables making every multiplication a lookup. The construction is Shamir\u2019s from 1979: for each byte position of the UTF-8 secret, a polynomial of degree K\u22121 whose constant term is that byte and whose other coefficients are fresh random bytes from crypto.getRandomValues — never Math.random.',
          'Share x carries y = f(x), evaluated by Horner\u2019s method, for x = 1 through N — and x is never 0, because a share at 0 would be the secret itself. The share string is base64 of a version byte (1), the threshold K, the index x, the y bytes, and a CRC32 — the IEEE 802.3 polynomial — over everything before it, appended big-endian. An L-byte secret makes L + 7-byte shares.',
          'Combine validates each line by name — base64 shape, version, checksum, duplicate index, sets that disagree — then rebuilds every byte position by Lagrange interpolation at x = 0. The interpolating polynomial through K points is unique, which is why extra shares beyond K are welcome: they only add redundancy. Restored bytes are validated as strict UTF-8 by a hand-written checker, so a failure names the exact byte offset and value instead of printing garbage.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Two chips choose the mode, Split or Combine. Above them sit the sliders the modes share: \u201cShares (N): 3\u201d — how many share strings get generated — and \u201cThreshold (K): 2\u201d — how many are needed to restore, with the caption noting that losing more than N \u2212 K loses the secret forever. K cannot exceed N; the sliders enforce it.',
          'In Split, the \u201cSecret to split\u201d box takes any text up to 2048 bytes — the placeholder names the candidates: a password, a recovery phrase, a key — with a paste button beside the label. The button reads \u201cSplit into N shares (need K)\u201d. The result header reports the outcome — \u201c3 shares of a 37-byte secret — K = 2\u201d — and each share lists as \u201cShare 1 of 3 — index x = 1\u201d with its own copy button. The footer says the important thing: these strings are the whole protection — store them yourself, in different places.',
          'In Combine, the box asks for the shares \u201cone per line (order does not matter)\u201d, a live count tracks the pasted lines, and the Combine button does the work. When fewer than K valid shares are in, the status says exactly what is missing: \u201cShares so far carry K = 3 — 2 valid shares pasted, need 3. Paste 1 more.\u201d Rejections list each problem line by line; success shows the text under \u201cRestored — the shares reconstructed the secret byte for byte\u201d, with a copy button.',
          'The demo button, \u201cRun the demo round trip\u201d, chains all of it: split, a crypto-random Fisher\u2013Yates shuffle, the first K shares pasted into the combine box, and the restored string shown — visibly identical to the demo secret it came from.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The threshold is the whole design decision. K decides the theft side: a thief must collect K shares, so higher K resists collusion and curious housemates. N decides the loss side: more shares in more places, so more can burn without taking the secret along. The binding constraint is yours — losing more than N \u2212 K shares loses the secret forever, so K must never exceed what your storage habits can reliably keep.',
          'The defaults are 3 shares, threshold 2 — one loss tolerated, two places needed to restore — persisted under sow-shamir-settings-v1 as the sliders\u2019 starting point. Share size does not depend on K: each share carries one y byte per secret byte plus 7 bytes of header and checksum, so a 2048-byte secret makes 2055-byte shares at any threshold.',
          'What does not exist here is worth naming: no encryption of the shares, no password around them, no server escrow. The shares are inert text whose entire protection is the threshold mathematics plus wherever you keep them — the tool enforces nothing after the strings are in your hands.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Paper is the incumbent, and it fails both ways at once: one copy is fragile, many copies are exposed. Splitting is the only everyday scheme that lowers both risks together — fewer than K pieces, wherever they leak from, say nothing. An encrypted vault lowers theft but concentrates loss and compromise in one vendor, one password, one account; shares have no vendor and no account, and the math they rest on is printed on the page, not promised.',
          'Fair comparisons, the other direction: a password manager remains simpler for secrets used daily, and this page is not the tool for files — the cap is text up to 2048 bytes, because a browser tab is the wrong place to split whole documents. And splitting does not make a secret safe, only distributed: two shares under the same mattress are a threshold of one with extra steps.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Every rejection names itself, line by line: a line that is not valid Base64; one too short to be a share; a version byte that is not 1 — \u201cnot produced by this tool (it writes version 1)\u201d; an index of 0, refused because a share at 0 IS the secret; a CRC32 failure — \u201ca character changed somewhere on the way here\u201d; a K outside 2\u201312; a duplicate index — \u201cpasting it twice adds nothing\u201d; sets that disagree on K; payload lengths that differ, meaning a mixed or corrupt set.',
          'The strangest failure has its own honest message: when checksums pass and the shares agree with each other but the bytes fail strict UTF-8 decoding, the page reports the failing byte offset and names the two possibilities — the shares are consistent, but they do not belong to the same split, or the original secret was never UTF-8 text. It will not guess between them.',
          'The standing limits: the 2048-byte cap, stated with its reason; whitespace inside pasted share strings is stripped, so copy-paste wrapping survives; and the CRC32 is a checksum, not a signature — it catches accidental damage, not deliberate tampering, and nothing binds a share to a person. Above all, the irreversible one: K of N gone means the secret is gone, and neither this page nor any page can bring it back.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The payload never touches storage. The secret, the generated shares and the combine box live in component state only — a reload wipes all three — and the sole key the tool writes, sow-shamir-settings-v1, carries the two slider defaults and nothing else. The demo secret is a literal demo string, safe to run on any machine.',
          'Randomness is local: crypto.getRandomValues draws every coefficient, and the demo\u2019s shuffle uses the same source. There is no upload code on the page; copies go to your clipboard and stop there. Storing the shares — the actual backup — is your job, which is why the share list ends by saying so.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The ban on index 0 is the construction speaking: a polynomial\u2019s value at 0 is its constant term, and the constant term is the secret byte. A \u201cshare\u201d numbered 0 would therefore print the secret outright — so real shares start at 1, and the combine step refuses a 0 on sight.',
          'Lagrange interpolation is the restore, and its intuition is school geometry: two points determine exactly one straight line; K points determine exactly one polynomial of degree K\u22121. The secret is the polynomial\u2019s value at 0, rebuilt as a weighted sum of the shares\u2019 y values — weights derived only from the x indices. Every extra share beyond K agrees with the same curve: redundancy, never ambiguity.',
          'The security claim is stronger than cryptography\u2019s usual one. AES says \u201cno key, no plaintext, in feasible time\u201d — a computational promise resting on hardness assumptions. Shamir\u2019s scheme is information-theoretic: K\u22121 shares leave every possible secret equally likely, so there is nothing to compute, ever. Nothing on the page can be \u201cbroken\u201d to reveal a partial secret, because the information simply is not there.',
          'GF(256) in one breath: keeping arithmetic inside a byte is what makes shares byte-sized, and the field\u2019s rules deliver it — XOR as addition, multiplication folded by the AES polynomial into log space, where it becomes addition mod 255. The same field does duty inside AES itself, which is why the polynomial carries that name.',
        ],
      },
    ],
  },

  // --------------------------------------------------------------- hex-view
  'hex-view': {
    lede: [
      'Hex Viewer opens any file and shows what it actually is: an offset column, sixteen bytes per row grouped 8+8, and an ASCII gutter where printable characters appear and everything else is a middle dot. A signature table names the format the leading bytes claim — PNG, PDF, ZIP, ELF and more — stating the exact evidence; PNG and JPEG get real structure walks with checksums verified; and a per-64-KB-block entropy strip paints where a file is repetitive and where it is compressed or encrypted.',
      'Every byte is parsed in this tab. The file is read once into a typed array, and every panel — dump, signature, search, stats — reads from that array; nothing is uploaded, and there is no upload code on the page. The dump renders a moving window around your scroll position rather than the whole file, so a 50 MB file never becomes 50 MB of DOM. Only two choices persist between visits: your search mode and your offset mode.',
    ],
    sections: [
      {
        heading: 'What a hex viewer is for',
        paragraphs: [
          'Extensions lie, and apps refuse. A download that should be a PDF but will not open, a file recovered from a damaged disk, a blob with no name at all — the first bytes answer what the filename cannot. The signature panel names the format from the evidence at the front of the file and words its confidence honestly: \u201cstrong match: bytes 0-7 are the PNG signature exactly\u201d, or a good match with the reason it is only good.',
          'A hex view is also the way to see inside a format instead of through it: readable strings standing out in the ASCII gutter, a hex pattern hunted to its offset, the layout of a file format learned by walking one. The built-in sample makes that concrete — a tiny valid PNG assembled byte by byte in this tab, signature, chunks, checksums and all — so the first rows you read belong to a file whose construction you can watch happening.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The read path is one pass: the dropped file becomes an ArrayBuffer once, held as a typed array, capped at 50 MB with the reason named — the whole file lives in this tab\u2019s memory, and the cap keeps that honest. Everything else is derived from the array: no re-reads, no streaming, no second copy.',
          'The dump renders a window, not the file. It starts at 512 rows; scrolling near either edge grows it by 256 rows, capped at 4,096; growing upward is anchored so the bytes under your pointer do not shift. The status line states the position plainly — \u201cWindow: rows 0\u2013512 of 12,417 (offsets 0x00000000\u20130x00002000). Scroll near an edge to load more rows.\u201d A 50 MB file is never mounted as DOM.',
          'The signature layer is a table of hand-written magic-byte checks whose confidence is worded from the evidence, never a bare percentage. For the two container formats worth walking without a library, real structure follows: PNG chunks are walked with each CRC-32 verified and IHDR dimensions decoded; JPEG markers are named — APPn, quantization-table counts, SOF dimensions — and the walk stops at SOS, where entropy-coded pixels begin. Every other recognized format\u2019s panel stands alone, and the page says so rather than inventing structure.',
          'The stats are one sweep: distinct byte values of 256, zero-byte count, and Shannon entropy per 64 KB block — H = \u2212\u03a3 p\u00b7log\u2082 p, the formula shown on the page. Search runs on the byte array itself, a first-byte skip keeping the scan usable on 50 MB files, with a 200-match list cap that announces itself when it stops.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop a file onto \u201cDrop any file to read its bytes\u201d — the hint underneath states the deal: one file up to 50 MB, parsed entirely on this device, larger files refused by name. Or press \u201cTry a sample PNG (built in this tab)\u201d and watch the signature panel and PNG walk light up on a file with no origin outside the page.',
          'The dump surface carries the controls. \u201cJump to offset\u201d takes hex or decimal — an Input mode switch chooses, a 0x prefix is always hex — and Jump lands on the row with a brief highlight. \u201cStart over\u201d clears in two steps, asking \u201cClear this dump and the parsed panels?\u201d before it wipes.',
          'Search sits under the dump: Find toggles between \u201cHex bytes\u201d and \u201cASCII text\u201d, the input placeholder shows the shape of the query — \u201c89 50 4E 47\u201d or \u201cIHDR\u201d — and \u201cFrom offset (hex)\u201d sets where the forward scan starts. \u201cSearch forward\u201d lists the matches as offset chips, each one a link that lands on those exact bytes; the result line reports how many were found, the needle\u2019s length in bytes, and whether the 200-match cap stopped the list.',
          'The signature panel reads as three rows — Detected format, What it means, Confidence — and, for PNG and JPEG, a table of chunks or markers whose offset cells are dotted-underline links back into the dump. The byte stats close the page: Total bytes, Distinct byte values of 256, Zero bytes, and Entropy whole file in bits per byte, above the entropy strip whose blocks each carry their own value on hover.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Two choices persist, and both are about how you read rather than what the file is. Offset input mode — Hex or Decimal — sets how \u201cJump to offset\u201d parses bare numbers; whatever the mode, a 0x prefix is always read as hex, so 0x1A0 means the same thing in either.',
          'Search mode — Hex bytes or ASCII text — sets what the query means. A hex pattern is pairs of hex digits with spaces, commas, colons and dashes ignored, so \u201c89 50 4E 47\u201d and \u201c89504E47\u201d are the same needle. ASCII text is encoded as UTF-8 bytes and matched exactly: case-sensitive, whole bytes, no partial-word fuzz.',
          'Both modes ride in sow-hex-view-settings-v1, the only key the tool writes. The file content never does — that is the split the privacy line draws: reading choices persist, bytes do not.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Desktop hex editors — HxD on Windows, Hex Fiend on macOS — remain the right tools for editing bytes, files beyond 50 MB, and side-by-side diffs; they are installed software with more reach. The command line\u2019s xxd and od do quick dumps inside scripts. What this page offers is the gap those leave: nothing to install, so it runs on a phone, a tablet, or a locked-down machine; and analysis a raw dump does not give you — signature detection with worded confidence, CRC-verified PNG chunks, JPEG marker walks, block entropy — with zero risk of writing, because it cannot write.',
          'Read-only is the boundary, stated as one: no editing here, by design. For deep format work — carving partitions, patching binaries — the desktop editors go further. For \u201cwhat is this file, and what is inside it\u201d on whatever device is at hand, this is the shorter path, and the sample button makes it a thirty-second lesson in how files are built.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Caps are named, not silent. Above 50 MB the refusal quotes the size and the reason: the whole file is held in a typed array in this tab\u2019s memory. A file the browser refuses to read surfaces that too — the viewer reports it could not be read rather than showing an empty dump.',
          'No signature match is not an error, and the panel says exactly that: bytes 0 onward did not match any of the 24 signatures this page knows — the dump and the byte stats still work for any file. Likewise a walker that stops early reports where and why: a chunk header claiming more bytes than the file has, a JPEG byte that is not 0xFF where a marker belongs, the first-64-chunks list cap, or SOS ending the headers.',
          'Search has edges worth knowing: it runs forward from the From offset, so reaching earlier bytes means lowering the offset and searching again; the list holds 200 matches and announces when it stopped there; ASCII search is exact and case-sensitive; and a malformed hex pattern gets the rule back — \u201cHex pattern needs pairs of hex digits (0-9, A-F), optionally separated by spaces\u201d.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The file is read once into a typed array and parsed there; the page\u2019s own privacy line puts it plainly — no network code exists on this page. The dump, the signature walk, the search and the stats all read the same in-tab bytes. There is no server copy to delete, because there was never a server.',
          'The only storage the tool touches is sow-hex-view-settings-v1: your search mode and offset mode. File contents never persist — not the bytes, not the name, not the analysis. \u201cStart over\u201d clears the dump and every parsed panel after a confirmation; closing the tab releases the memory entirely.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Offsets count from 0: the first byte is offset 0, and a row spans sixteen of them, which is why row 1 starts at 0x10. Hexadecimal is the tradition because two hex digits describe one byte exactly — the offset column, the byte cells and the match chips all speak it; the decimal input mode is the translation layer for when a tool or a document quoted decimal.',
          'The ASCII gutter is the strings view. Bytes 0x20\u20130x7e render as themselves; everything else — control bytes, high bytes, padding — becomes a middle dot. Runs of dots against runs of text is how structure reads at a glance: headers, lengths and checksums punctuate, while prose and URLs appear almost intact. The exact ASCII search complements the gutter; there is no separate strings extractor — what the gutter shows is the extraction.',
          'Entropy is the density of surprise: H = \u2212\u03a3 p\u00b7log\u2082 p over the byte frequencies of each 64 KB block, 0 bits per byte for constant bytes and 8 for uniform. Text and structured files sit mid-range; compressed or encrypted regions push toward 8; runs of padding sink toward 0. The strip is a shape and the numbers are the evidence — hover a block for its value, as the caption says.',
          'Endianness is why bytes are not always numbers: a multi-byte value stored big-endian reads left-to-right, little-endian reversed. PNG writes its lengths big-endian; many Windows and ZIP fields are little-endian; the dump shows file order and leaves interpretation to the format — which is exactly why the PNG walker can verify each CRC while the signature panel claims only what the leading bytes prove.',
        ],
      },
    ],
  },
}
