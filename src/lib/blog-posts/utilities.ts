// Utilities-shelf posts, expanded. Substance mirrors the originals in blog.ts;
// every claim mirrors actual component behavior and every link resolves
// against the registry. Voice: I (Harsh Vardhan) to you, the visitor.

import type { BlogPost } from '../blog-types'

export const utilitiesPosts: BlogPost[] = [
  {
    slug: 'move-files-phone-to-laptop',
    title: 'Send files between your phone and laptop without a cable',
    description:
      'The USB cable, the chat app that compresses everything, the cloud queue: what a six-character room replaces, and how to run one in under thirty seconds.',
    date: '2026-11-24',
    readingMinutes: 5,
    intro:
      'Every way of moving a file between your phone and your laptop asks for something first: a cable you have to find, an account you have to sign into, a chat app that quietly compresses your photos, or an upload queue that holds your files on somebody else\u2019s server until both devices check in. I built [Share](/share) because none of those should be necessary for a two-device job. You open the same room on both devices, and things you send arrive while you are still holding the phone.',
    sections: [
      {
        heading: 'Why the ordinary routes weigh so much',
        paragraphs: [
          'A cable turns a two-device job into a ritual: find the cable with the right ends for the two ports you happen to own, unlock the phone, tap the trust prompt, work out which of the two file browsers shows which storage, and remember which direction this particular cable allows. For a nightly backup of everything, the cable is the right tool. For "send these three photos over", the ritual is the job.',
          'A chat app asks both devices to run it, then quietly recompresses your photos on the way through, caps what a file may weigh, and leaves the message thread as the only copy. A cloud drive asks each side to sign in and starts an upload that finishes on its own schedule; the file sits on somebody else\u2019s server until both devices have checked in, and the folder you made for one trip keeps syncing long after the trip. Each route installs a dependency that outlives the job. A two-device transfer deserves a route made of exactly two devices.',
        ],
      },
      {
        heading: 'How a room runs',
        paragraphs: [
          'Open [Share](/share) on both devices — or open it on one and scan the QR code it shows with the other\u2019s camera, which pairs them in one shot. Each room carries a six-character code, and that one code does everything the room can do: text, files and folders live side by side inside the same session, so you never juggle a second code for a second job. Paste a link on your phone and it lands on your laptop; drag in photos and they arrive instantly; hand over a whole folder and its structure survives, ready to download back as one ZIP.',
        ],
      },
      {
        heading: 'Signaling versus content',
        paragraphs: [
          'Two browsers cannot simply shout at each other; they have to discover each other first. WebRTC — the browser\u2019s built-in peer-to-peer plumbing — begins with an exchange of connection candidates: the addresses and routes each device might be reachable on. That introduction is signaling, and it is the one thing a room needs from outside. [Share](/share) passes those envelopes through a small relay, along with the room state itself — the code, who has joined, what is waiting to be picked up.',
          'Once both devices hold each other\u2019s candidates, they usually shake hands on a direct line, and the file crosses the short way, in 256 KB chunks, device to device. When the network refuses a direct line — some office NATs, some hotel Wi-Fi, a VPN in the middle — the relay becomes the fallback pipe and the content rides through it in small batches instead. Either way, the relay keeps nothing once the room is gone: rooms expire on their own after 24 hours even if you forget about them. That is the whole storage policy, and it is short enough to check.',
        ],
      },
      {
        heading: 'A worked example: photos off a phone, mid-trip',
        paragraphs: [
          'Here is the whole job as it actually runs. You are at the end of a travel day with forty photos on your phone and your laptop open on the desk. On the laptop, open [Share](/share) — a room appears with its six-character code and a QR beside it. On the phone, open the same page and scan that QR with the camera; the phone joins the room in one shot, no typing.',
          'Pick the photos on the phone and send them — they start arriving on the laptop while you are still holding the phone, with progress shown per file. In the same room, paste the hotel\u2019s Wi-Fi password into the text lane so it lands on the laptop too. When the last file arrives, download everything from the laptop — a folder of them comes back as one ZIP with names intact — and close both tabs.',
          'Total ceremony: two page loads and one camera scan. Nothing was uploaded to a drive, nothing was recompressed by a chat app, nothing waits for a sync to finish, and nothing remains anywhere once the rooms close. The reverse direction works identically — pick files on the laptop, send, save them on the phone.',
        ],
      },
      {
        heading: 'The limits, stated plainly',
        listStyle: 'plain',
        list: [
          'Files ride at up to [50 MB each](/share) — a folder of larger videos is a job for splitting first, which [File Workshop](/file-tools) does with checksums you can verify after rejoining.',
          'Both devices need the room open; nothing is stored for a device that arrives later.',
          'The transfer is live, not queued — progress shows per file, and content vanishes when the room ends.',
          'Network conditions decide the pace: a direct peer-to-peer line runs at local-network speed, while a relayed fallback — office NATs, captive hotel Wi-Fi, some VPNs — sends every byte the long way and feels like it.',
          'A locked phone screen is the usual cause of a stalled transfer; both devices need to stay awake for the minutes the job takes.',
        ],
        paragraphs: [
          'The big-file boundary behaves the same way as the rest of the room: the per-file cap is enforced with a message rather than a silent failure, and chunking means a slow network shows up as a slower progress bar, never as a mangled file. Keep both ends awake, give a weak signal a little patience, and the job finishes with the bytes it started with — verify a folder round-trip any time by comparing checksums in [Hash & Verify](/hash).',
        ],
      },
      {
        heading: 'The same code opens the other rooms',
        paragraphs: [
          'The six-character code is the site\u2019s whole model for two-device work, so the same shape covers the rest of the live shelf: [Call](/call) opens video and voice rooms in one click, [Screen Share](/screen) shows your screen or theirs, [Notepad](/notepad) edits one document together live, [Present](/present) drives slides from your phone, and [Canvas](/canvas) draws on one whiteboard from every device in the room. All of them live in [Share & Meet](/themes/live), and all of them discard everything when the room ends.',
        ],
      },
      {
        heading: 'What this replaces',
        paragraphs: [
          'I reach for a room instead of a cable when I am on the couch with both devices in reach; instead of a chat app when the photos must arrive un-compressed; instead of a cloud folder when the file is private and the job is one trip, not ongoing sync. If the job is one file in one direction, the room is open, closed and forgotten before the cloud app finishes its first upload bar. And because rooms are opened by URL, the habit pairs cleanly with [installing this site as an app](/blog/install-it-keep-it-offline) — both devices keep the door one tap away.',
        ],
      },
    ],
  },
  {
    slug: 'use-shareonweb-without-a-mouse',
    title: 'Use ShareOnWeb without a mouse',
    description:
      'Every navigation on ShareOnWeb is reachable from the keyboard: single keys, two-letter jumps, the command palette, and a shortcuts sheet you can open with ?. The full map, with the reasoning.',
    date: '2026-11-30',
    readingMinutes: 5,
    intro:
      'A tool site gets used in the middle of other work — hands already on the keyboard, mid-thought. Reaching for the mouse to open a converter is friction you feel a hundred times a day. So the whole chrome of ShareOnWeb answers to standard keys, no custom hardware, no browser extension.',
    sections: [
      {
        heading: 'The core keys',
        list: [
          '/ or s — focus the search box on the home page ("what do you want to do?").',
          't — jump to the tool catalog.',
          'm — open the menu (the hamburger in the header).',
          '? — open the keyboard shortcuts sheet.',
          'g then h — Discover (home). g then s — My Sessions. g then c — Help Center.',
          'Ctrl K or ⌘K — the command palette: start [any tool](/themes), join a session by code, or jump to any page.',
        ],
        paragraphs: [
          'Single keys and the g-sequences only fire when you are not typing in an input, so they never fight with the tools themselves. Escape closes whatever you opened — menu, palette, dialog — in the order you opened it.',
        ],
      },
      {
        heading: 'Standard semantics everywhere else',
        paragraphs: [
          'The rest is deliberately boring: Tab and Shift+Tab walk through every control, and the focus ring is always visible — never suppressed. Enter and Space activate. The hamburger menu is a real panel: it traps focus while open, returns it to the button when closed, and locks page scroll so arrow keys page through the menu, not the page behind it.',
          'The first Tab on any page lands on a skip link — "Skip to content" — so keyboard and screen-reader users do not wade through the header on every view change.',
        ],
      },
      {
        heading: 'How focus is managed, and who it is for',
        paragraphs: [
          'Focus is the keyboard\u2019s cursor, and where it sits is managed rather than left to chance. The skip link is the first Tab stop on every page: press Enter on it and you are at the main content, past a header that would otherwise cost a dozen Tab stops of preamble on every view. The hamburger menu behaves like a room with walls — while it is open, Tab cycles inside the panel instead of wandering the page behind it, page scroll is locked so the arrow keys page the menu rather than the document, and closing it hands focus back to the button that opened it, so your next Tab starts from a sensible place.',
          'The visible focus ring serves two readers at once. A sighted keyboard user reads the ring to know where the next Enter will land. A screen-reader user gets something less visible but more important: the site walks in document order with real buttons, real links and real inputs — exactly the structure assistive tech narrates — so focus lands on something shaped like a control, in an order that matches the page\u2019s reading order. Keyboard-first and screen-reader-first turn out to be the same discipline: keep the focus predictable, and never move it without handing it back.',
        ],
      },
      {
        heading: 'Why not more single keys?',
        paragraphs: [
          'Because a tool site is full of inputs: session codes, [JSON](/json), [cron expressions](/cron), [text to diff](/diff). Every extra single-key shortcut is a chance to swallow a character you meant to type. The palette (Ctrl K) covers the long tail — it can do everything the single keys can, and it is the one shortcut worth building into muscle memory.',
          'The palette is the shortcut that teaches the rest. Open it and start typing — it reaches every tool and page on the site, joins a session by code, and opens the shortcuts sheet itself, which makes it a superset of t, m and the g-sequences. Memorize one chord and everything else is discoverable on demand instead of memorized at all: type a fragment of a name, read the matches, press Enter. That discoverability is exactly why the single-key set stays short — the keys carry the few moves worth reflexes, and the palette carries everything else.',
        ],
      },
      {
        heading: 'A keyboard-only lap: search, tool, export',
        paragraphs: [
          'Take the lap end to end. You land on the home page with the file you want converted already in your downloads. Press / — the search box focuses. Type what you want, in the words you would say out loud, and press Enter; the matches come back as tool cards. Tab to the right one, press Enter, and the tool page opens.',
          'Inside the tool, Tab walks the working order: the file input, the options, the run button, the export. Enter on the input opens the operating system\u2019s own file picker — no custom widget to learn — Enter again on the run button, and the export sits within a Tab or two of it, because output is what you leave with. Nothing in that lap needed a pointer, and nothing needed a site-specific key beyond the first /.',
          'The same lap works from anywhere: Ctrl K, type the tool\u2019s name, Enter, and you are on the page. And the guard from the first section holds the whole way — single keys only fire outside inputs, so the moment focus sits in a text field, every letter you type lands in the text where it belongs. Pressing t inside a [JSON](/json) document edits the JSON; it does not teleport you to the catalog.',
        ],
      },
      {
        heading: 'Common mistakes',
        listStyle: 'plain',
        list: [
          'Pressing ? while focus is in an input types a question mark — the shortcuts sheet opens from the page level, which is the same guard that protects every other single key.',
          'Expecting Escape to undo work: Escape closes panels in the order you opened them — menu, palette, dialog — and leaves your finished export alone.',
          'Fighting the focus trap in an open menu: Tab cycling inside the panel is deliberate; press Escape first and focus returns to the button that opened it.',
          'Sending g then h while filling a form: the sequence only fires between fields, and Escape brings you back if a jump lands while your mind was still in the form — finish one mode before starting the other.',
        ],
      },
      {
        heading: 'Where the keyboard pays off most',
        paragraphs: [
          'Two neighbors make the keyboard stronger. The first is [search that matches what you meant](/blog/search-that-matches-what-you-meant): the box matches the job you name rather than keywords, so the lap from want to tool is short — type it, Enter, Tab, Enter. The second is [how the catalog is organized](/blog/how-the-catalog-is-organized): shelves group tools so the walk from a shelf page to the tool page is a few Tabs, which is what makes the skip-link-plus-Tab routine feel like walking rather than hunting.',
          'The mouse remains welcome; the keyboard simply never demands it. That is the whole design: every control reachable by Tab, every destination reachable by a chord, and one sheet — the ? sheet — that writes the map down for whenever your memory is shorter than your hands.',
        ],
      },
    ],
  },
  {
    slug: 'qr-codes-that-earn-their-ink',
    title: 'QR codes that earn their ink',
    description:
      'Wi-Fi codes, UPI payments, contact cards, print-safe barcodes and DataMatrix — generated with contrast checks and error-correction levels explained, all on-device.',
    date: '2026-12-01',
    readingMinutes: 5,
    intro:
      'A QR code on a poster, a menu, an invoice or a shop window is doing a job, and most generators treat it as decoration. The [codes shelf](/themes/codes) treats it as output that has to work when a stranger\u2019s camera meets your print quality — so the tools check contrast, explain error correction, and draw everything locally. Nothing you are encoding for a poster or a payment ever visits a server here.',
    sections: [
      {
        heading: 'QR Studio, the anchor',
        paragraphs: [
          '[QR Studio](/qr) covers the everyday set — links, Wi-Fi passwords, contact cards and UPI payments — with center logos, contrast checks and batch ZIP export, all on-device. The parts I care most about: the contrast check refuses color combinations a scanner might choke on before you print them, and the error-correction levels are explained rather than hidden behind letters — the same ECC levels every QR tool has, finally labeled with what they trade.',
        ],
      },
      {
        heading: 'What a QR code actually is',
        paragraphs: [
          'Strip the jargon and a QR code is a grid of squares — modules — that a camera reads as bytes. The grid\u2019s size is called the version: version 1 is 21 modules on a side, and each version up adds four modules per side, so more payload means a bigger grid. For a fixed print size, a bigger grid means smaller modules — which is the real reason a short link prints crisper than a long URL stuffed with parameters. Shorten the payload and you shorten the grid.',
          'Three larger squares sit in three of the four corners: the finder patterns, which the camera uses to locate the symbol and work out its orientation — the reason a code scans at whatever angle it is photographed from. Larger versions also carry a smaller alignment pattern in the fourth region to help the decoder correct perspective. Around the whole symbol sits the quiet zone: a blank border, four modules wide by convention, that gives the camera a clean edge between ink and background. The tool\u2019s quiet-zone slider counts in modules for exactly this reason, and the present mode — one projector-scale code with a generous margin — leans on the same principle so the symbol stays readable from across a room.',
        ],
      },
      {
        heading: 'Error correction, level by level',
        paragraphs: [
          'A QR code carries redundancy on purpose: a slice of the grid can be smudged, torn or covered, and the decoder rebuilds the payload from the surviving codewords. The slice is chosen when the code is drawn, as one of four levels — labeled in [QR Studio](/qr) with what they trade: L tolerates 7% damage, M tolerates 15%, Q tolerates 25% and is the minimum for overlaying a logo, H tolerates 30% and is the best choice under one.',
          'The trade is size: higher error correction spends more of the grid on redundancy, so the same payload needs a bigger version, which at a fixed print size means smaller modules. When each level earns its keep: L for a clean screen, where every module renders pixel-perfect; M for the everyday print, which is why it is the default here; Q when a center logo eats part of the grid or the surface expects scuffs; H for the places ink goes to suffer — shop windows, stickers, equipment labels, anything a thumb will rub. Add a logo at L or M and the tool argues with you, pointing you at H before the printer makes the argument expensive.',
        ],
      },
      {
        heading: 'What goes inside, and why print fixes it',
        paragraphs: [
          'The payload is whatever bytes you choose, and [QR Studio](/qr) covers the everyday set: a link, plain text, a Wi-Fi join (the standard WIFI: string, with the semicolons, commas, colons and quotes inside a password escaped so odd characters survive), a contact card, a UPI payment, an email as a mailto:, a phone number as a tel: — spaces stripped, and a leading + with the country code so the code works abroad. [vCard & QR](/vcard) handles the same contact job with a downloadable .vcf beside the code.',
          'The bytes are the whole story. A QR code is static: a camera decodes exactly what was encoded, with nothing looked up at scan time. Print a link and that link is what opens — reorganize the page behind it whenever you like, and the ink still points where it pointed. That permanence is a feature once you expect it: pick the payload as if the printer had already run, prefer a destination you control — a page of yours that can outlive the poster — and treat every printed code as a commitment. The ink does not get edits.',
        ],
      },
      {
        heading: 'Beyond QR: the other 2D and linear codes',
        paragraphs: [
          'Labels and tickets need other symbologies: [Barcode Studio](/barcode) draws scannable Code 128 and EAN-13 barcodes as crisp SVG or print-safe PNG with checksum validation; [DataMatrix Studio](/datamatrix) and [Aztec Studio](/aztec) draw their symbols in-tab with the bwip-js engine — scale, colors, rectangular shapes and error correction, honestly labeled. [GTIN Check](/gtin-check) validates check digits stepwise and decodes GS1 element strings with hand-written parsers, for the product-code side of the work.',
        ],
      },
      {
        heading: 'Reading codes, not just drawing them',
        paragraphs: [
          '[Barcode Reader](/barcode-reader) decodes codes from images in this tab — QR in every browser, more formats when your browser ships the BarcodeDetector API, and the page tells you which engine is running. The reverse direction matters exactly as much: you photograph a code on a delivery slip and need the text inside it.',
        ],
      },
      {
        heading: 'The contact and calendar pair',
        paragraphs: [
          '[vCard & QR](/vcard) turns a contact into a .vcf download and a scannable QR — share a contact without anyone typing it. [Calendar Links & .ics](/calendar-link) makes one event produce Google, Outlook and Yahoo links plus a real .ics download. Both exist because typing details from a poster into a phone is exactly the friction codes were invented to remove.',
        ],
      },
      {
        heading: 'The print test',
        paragraphs: [
          'The shelf\u2019s standard is simple: a code that fails at the printer has failed at the tool. So before you export, the tools show the checks — contrast, quiet zone, size — that make the difference between a code that scans from across the room and one that only scans from a screenshot. If you are coding for a shop window, start at [QR Studio](/qr), pick the ECC level for outdoor wear, and let the contrast check argue with your color scheme before the printer does.',
          'A few field numbers make the checks concrete. Keep a printed code at least 2×2 cm — smaller survives on a screen, never on a wall. Aim for 3:1 contrast or better between modules and background, and let the tool\u2019s contrast check win any argument with your palette before the laminate does; prefer matte surfaces, because glossy laminate eats contrast. Scale distance with size: what scans from a screenshot will not scan from across the street, which is why the present mode draws one projector-scale code with an oversized quiet zone for walls people read from a distance. And when the code you are printing is the door into a two-device room — the QR a [file-transfer session](/blog/move-files-phone-to-laptop) shows for pairing — the same rules apply with a friendlier margin, because the person scanning is holding the camera a hand-span away.',
        ],
      },
    ],
  },
  {
    slug: 'the-security-shelf',
    title: 'The security shelf: the crypto math runs on your device',
    description:
      'AES-256-GCM encryption, real-random passwords, checksums, 2FA codes, HMAC, Shamir shares and metadata scrubbing — done locally, with the limits named.',
    date: '2026-11-29',
    readingMinutes: 6,
    intro:
      'Security is the one shelf where the architecture is not a preference — it is the feature. Encrypting a file on a website means trusting that site with the plaintext or the key; hashing a password on a website means sending the password. So the whole [security shelf](/themes/security) is built the other way: the sensitive thing never has to leave your hands, and the honest limits are printed on the page instead of hidden in a footer.',
    sections: [
      {
        heading: 'Encrypt and generate',
        paragraphs: [
          '[Encrypt](/encrypt) password-encrypts files or text with AES-256-GCM right in the tab — the key never leaves it. The page also says what the container is not: it opens only here, not with GPG, because inventing a format means owning that fact out loud. [Password Generator](/password) draws from your browser\u2019s crypto-quality randomness (crypto.getRandomValues, rejection-sampled) for passwords and passphrases, and [Password Strength Analyzer](/password-strength) shows the real math on a password you already use — entropy, patterns, crack time — with its own pool-and-penalty engine, not a borrowed library.',
        ],
      },
      {
        heading: 'Encryption and hashing are different promises',
        paragraphs: [
          'The two words answer different questions. Encryption is reversible by design: hand the key back and the ciphertext becomes the plaintext again. What makes [Encrypt](/encrypt) safe is the math around that key — AES-256-GCM, with the key stretched from your password by 310,000 rounds of PBKDF2-SHA256 and a fresh random salt and IV for every operation, so the same password never produces the same bytes twice. A wrong guess simply fails the authentication check.',
          'Hashing is the one-way sibling: any input in, a fixed-length fingerprint out, and no key that runs it backwards — the right tool for "are these two things identical?", since a download matches its published checksum or it does not. Jobs split that way: confidentiality is encryption\u2019s, integrity is hashing\u2019s, and GCM sits in the useful middle, encrypting and authenticating in one pass so a flipped bit fails loudly instead of decrypting into plausible garbage.',
        ],
      },
      {
        heading: 'Verify what you downloaded',
        paragraphs: [
          '[Hash & Verify](/hash) computes MD5 and SHA checksums for any file or text — verify a download in seconds — and [Batch Checksums](/hash-file-batch) checksums every file in a pile or folder, exporting sha256sum-compatible lists you can verify anywhere. The honest MD5 note: it is computed with a hand-written local implementation, and the page says what MD5 is and is not still safe for — collision-finding against MD5 is practical, so it is ruled out for signatures; matching a download needs only damage detection.',
        ],
      },
      {
        heading: 'Password entropy, in plain numbers',
        paragraphs: [
          'Entropy is a count of surprises in bits; every bit doubles the guesses an attacker must make. The character pool sets the per-character budget: 26 lowercase letters is about 4.7 bits a character; add uppercase, digits and the symbol set and the pool widens to roughly 95 characters, about 6.6 bits each. So: eight lowercase letters carry about 38 bits; eight characters drawn from every class, about 52; sixteen lowercase letters, about 75. Per keystroke, length beats classes — doubling the length of a lowercase password outruns sprinkling two symbols into a short one.',
          'The honest part is the framing. [Password Strength Analyzer](/password-strength) prints crack time at two attacker speeds — 100 guesses a second against a throttled web login, 100 billion a second against a stolen password database and serious GPUs — assuming an average-case attack over genuinely random characters. At 52 bits that is about six hours against the offline rig and hundreds of thousands of years against the throttled login; at 75 bits, about six thousand years even at the rig. Those are ceilings for random strings; real passwords are not random — which is why the engine applies penalties on top of the pool math: a common-list password collapses toward instant, a reversal or keyboard walk hands a large slice of the bits back, and past 128 bits the table caps itself — at either speed that is effectively uncrackable, so the printed numbers are a floor.',
        ],
      },
      {
        heading: 'The 2FA and API bench',
        paragraphs: [
          '[2FA Code Generator](/totp) computes RFC 6238 codes from any otpauth URI or base32 secret — in this tab, saved nowhere, which is the entire point of a 2FA helper. [HMAC Signer](/hmac-signer) produces WebCrypto HMACs in every encoding for API debugging and is honest about the one thing it cannot guarantee (constant-time behavior in a browser). [Secret Split](/shamir) splits a secret into K-of-N Shamir shares over GF(256) — checksummed, on-device, saved nowhere — with the caveat stated: the checksum catches damage, not tampering.',
        ],
      },
      {
        heading: 'How a 2FA code comes out of the clock',
        paragraphs: [
          'Setup puts one secret in two places: the service and your authenticator each hold the same bytes, handed over as a base32 string — the alphabet runs A to Z and 2 through 7, chosen to survive transcription — or as a whole otpauth:// URI carrying issuer, algorithm, digit count and period.',
          'From there, the code is arithmetic on things both sides already hold. Divide the current Unix time by the period — 30 seconds is the default — to get a counter; feed the counter to HMAC together with the shared secret, slice a short stretch out of the result, reduce it modulo 100000 and pad to six digits. Both devices run the same steps against the same clock, so the codes agree with no network call at all — which is why an authenticator works in airplane mode, and why a clock-drifted device produces codes the server refuses; servers tolerate a period or two of slop.',
          '[2FA Code Generator](/totp) runs that derivation in the tab from a pasted secret or URI — SHA-1 by default, with SHA-256 and SHA-512 where a service declares them, six or eight digits, 30- or 60-second periods — and checks itself against the standard\u2019s published test vectors. The secret stays where you pasted it.',
        ],
      },
      {
        heading: 'Hide and scrub',
        paragraphs: [
          '[Steganography](/steganography) hides a text message in PNG least-significant bits — and the page says plainly that this is hiding, not encryption, and that any re-encode kills it. The metadata side of the shelf scrubs instead of hiding: [Metadata Cleaner](/meta-scrub) shows every record a photo carries, GPS included, then strips them losslessly; [EXIF Studio](/exif-studio) reads the same records before you decide. Location tags in shared photos are the quiet leak this pair exists for.',
        ],
      },
      {
        heading: 'Which tool for which job',
        listStyle: 'plain',
        list: [
          'A file that must stay unreadable wherever it travels — [Encrypt](/encrypt); the .enc opens here, GPG and OpenSSL files open elsewhere.',
          'A password you will type every day — [Password Generator](/password) makes it; [Password Strength Analyzer](/password-strength) interrogates the one you already have.',
          'A download you half-trust — [Hash & Verify](/hash) for the single file, [Batch Checksums](/hash-file-batch) for the folder, exported sha256sum-compatible.',
          'A login code you want computed on this device and stored nowhere — [2FA Code Generator](/totp).',
          'An API signature that will not match — [HMAC Signer](/hmac-signer) reproduces it in every encoding for a byte-for-byte compare.',
          'A secret that must survive losing one of its holders — [Secret Split](/shamir), K-of-N shares, each checksummed.',
          'A photo about to leave your device — [EXIF Studio](/exif-studio) to read what it carries, [Metadata Cleaner](/meta-scrub) to strip it losslessly, GPS included.',
          'A message that needs to pass unexamined — [Steganography](/steganography), paired with [Encrypt](/encrypt) when the content matters.',
        ],
        paragraphs: [
          'Every one of these pages can be audited from the outside: run one with your browser\u2019s network inspector open and watch it send nothing — the encryption, the hashing, the 2FA math and the metadata strip are all local. That is the standard I hold the shelf to, and [the privacy policy](/privacy) is written to match it: short, because the architecture makes it short. Why the compute lives on your device at all is the subject of [Why every tool on ShareOnWeb runs on your device](/blog/why-every-tool-runs-on-your-device); where anything that does leave the tab goes is mapped in [Where your content goes](/blog/where-your-content-goes).',
        ],
      },
    ],
  },
]
