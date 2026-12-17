// Utilities-shelf posts. Voice: I (Harsh Vardhan) to you, the visitor. Every
// claim mirrors actual component behavior, every link resolves against the
// registry, and the evergreen rules apply: how things work, never when they
// changed.

import type { BlogPost } from '../blog-types'

export const utilitiesPosts: BlogPost[] = [
  {
    slug: 'move-files-phone-to-laptop',
    title: 'Send files between your phone and laptop without a cable',
    description:
      'A six-character room replaces the cable hunt, the chat app that recompresses your photos and the cloud upload queue, and I can open one in under thirty seconds.',
    date: '2026-11-24',
    readingMinutes: 6,
    intro:
      'Somewhere in the back of a drawer in my flat there is a cable that talks to exactly two of the devices I own. Finding it, trusting it and babysitting a file browser is the price of moving three photos from my phone to my laptop, and the alternatives are no better: a chat app that quietly compresses your photos, or an upload queue that holds your files on somebody else\u2019s server until both devices check in. [Share](/share) is my fix for the two-device job. You open the same room on both devices, and things you send arrive while you are still holding the phone.',
    sections: [
      {
        heading: 'The toll every other route collects',
        quote: 'A two-device transfer deserves a route made of exactly two devices.',
        paragraphs: [
          'A cable turns "send these three photos over" into a ritual. You dig for the one cable with the right ends for the two ports you happen to own, unlock the phone, tap the trust prompt, work out which of the two file browsers is showing which storage, and remember which direction this particular cable allows. For a nightly backup of everything, the cable remains the right tool. For three photos, the ritual is the price.',
          'A chat app asks both devices to run it, then quietly recompresses your photos on the way through, caps what a file may weigh, and leaves the message thread as the only copy. A cloud drive asks each side to sign in and starts an upload that finishes on its own schedule; the file sits on somebody else\u2019s server until both devices have checked in, and the folder you made for one trip keeps syncing long after the trip is over. Each route installs a dependency that outlives the job. A two-device transfer deserves a route made of exactly two devices.',
        ],
      },
      {
        heading: 'One room, one code',
        paragraphs: [
          'Open [Share](/share) on both devices, or open it on one and scan the QR code it shows with the other\u2019s camera, which pairs them in one shot. Each room carries a six-character code, and that one code does everything the room can do. Text, files and folders live side by side inside the same session, so you never juggle a second code for a second job. Paste a link on your phone and it lands on your laptop; drag in photos and they arrive instantly; hand over a whole folder and its structure survives, ready to download back as one ZIP.',
        ],
      },
      {
        heading: 'What the relay sees',
        paragraphs: [
          'Two browsers cannot simply shout at each other; they have to discover each other first. WebRTC, the browser\u2019s built-in peer-to-peer plumbing, begins with an exchange of connection candidates: the addresses and routes each device might be reachable on. That introduction is signaling, and it is the one thing a room needs from outside. [Share](/share) passes those envelopes through a small relay, along with the room state itself: the code, who has joined, what is waiting to be picked up. If you ever want the full inventory of what leaves a tab on this site, [Where your content goes](/blog/where-your-content-goes) walks it.',
          'Once both devices hold each other\u2019s candidates, they usually shake hands on a direct line, and the file crosses the short way in 256 KB chunks, device to device. Some networks refuse that handshake: some office NATs, some hotel Wi-Fi, a VPN in the middle. When the direct line is refused, the relay becomes the fallback pipe and the content rides through it in small batches instead. Either way, the relay keeps nothing once the room is gone, and rooms expire on their own after 24 hours even if you forget about them. The storage policy is short enough to fit in this paragraph, which is the whole reason I like it.',
        ],
      },
      {
        heading: 'Forty photos at the end of a travel day',
        paragraphs: [
          'You have forty photos on your phone and the laptop open on the hotel desk, and the whole job runs like this. On the laptop, [Share](/share) opens straight into a room with its six-character code and a QR beside it. On the phone, you open the same page and scan that QR with the camera; the phone joins the room in one shot, no typing.',
          'Pick the photos on the phone and send them. They start arriving on the laptop while you are still holding it, progress shown per file. In the same room, paste the hotel\u2019s Wi-Fi password into the text lane so it lands on the laptop too. When the last file arrives, download everything from the laptop; a folder of them comes back as one ZIP with names intact. Close both tabs.',
          'Total ceremony: two page loads and one camera scan. Nothing was uploaded to a drive, nothing was recompressed by a chat app, nothing waits for a sync to finish, and nothing remains anywhere once the rooms close. The reverse direction works identically: pick files on the laptop, send, save them on the phone.',
        ],
      },
      {
        heading: 'Where the room will disappoint you',
        listStyle: 'plain',
        list: [
          'Files ride at up to [50 MB each](/share). A folder of larger videos is a job for splitting first, which [File Workshop](/file-tools) does with checksums you can verify after rejoining.',
          'Both devices need the room open; nothing is stored for a device that arrives later.',
          'The transfer is live, not queued. Progress shows per file, and content vanishes when the room ends.',
          'Network conditions decide the pace. A direct peer-to-peer line runs at local-network speed, while a relayed fallback (office NATs, captive hotel Wi-Fi, some VPNs) sends every byte the long way and feels like it.',
          'A locked phone screen is the usual cause of a stalled transfer. Both devices need to stay awake for the minutes the job takes.',
        ],
        paragraphs: [
          'The last item cost a friend of mine half an hour at a railway station cafe: his progress bar froze at 80 percent, he blamed the network, and the phone had simply locked its screen in his pocket. The big-file boundary behaves the same way as the rest of the room. The per-file cap is enforced with a message rather than a silent failure, and chunking means a slow network shows up as a slower progress bar, never as a mangled file. Keep both ends awake, give a weak signal a little patience, and the job finishes with the bytes it started with; verify a folder round-trip any time by comparing checksums in [Hash & Verify](/hash).',
        ],
      },
      {
        heading: 'The same shape covers the live shelf',
        paragraphs: [
          'The room turned out to be a good shape for more than files. [Call](/call) opens video and voice rooms in one click, [Screen Share](/screen) shows your screen or theirs, [Notepad](/notepad) edits one document together live, [Present](/present) drives slides from your phone, and [Canvas](/canvas) draws on one whiteboard from every device in the room. All of them live in [Share & Meet](/themes/live), and all of them discard everything when the room ends.',
        ],
      },
      {
        heading: 'The moments I reach for a room',
        paragraphs: [
          'Couch, both devices in reach, a folder of photos that must arrive un-compressed, a private file on a one-way trip: each of those has a better answer than the cable, the chat app or the cloud folder. If the job is one file in one direction, the room is open, closed and forgotten before a cloud app finishes its first upload bar. Because rooms are opened by URL, the habit pairs cleanly with [installing this site as an app](/blog/install-it-keep-it-offline), which keeps the door one tap away on both devices. Most of the pain in moving files comes from the ceremony around the moving, and the ceremony is what the room removes.',
        ],
      },
    ],
  },
  {
    slug: 'use-shareonweb-without-a-mouse',
    title: 'Use ShareOnWeb without a mouse',
    description:
      'Single keys, two-letter jumps, the command palette and a shortcuts sheet you can open with ?, which is every way I move around ShareOnWeb without touching the mouse.',
    date: '2026-11-30',
    readingMinutes: 5,
    intro:
      'Reaching for the mouse to open a converter is a small tax, and on a tool site you pay it a hundred times a day. Tools get used in the middle of other work, hands already on the keyboard, mid-thought, and every trip to the pointer breaks the sentence you were in. So the whole chrome of ShareOnWeb answers to standard keys, with no custom hardware and no browser extension.',
    sections: [
      {
        heading: 'The keys worth memorizing',
        list: [
          '/ or s: focus the search box on the home page ("what do you want to do?").',
          't: jump to the tool catalog.',
          'm: open the menu (the hamburger in the header).',
          '?: open the keyboard shortcuts sheet.',
          'g then h: Discover (home). g then s: My Sessions. g then c: Help Center.',
          'Ctrl K or ⌘K, the command palette: start [any tool](/themes), join a session by code, or jump to any page.',
        ],
        paragraphs: [
          'Single keys and the g-sequences only fire when you are not typing in an input, so they never fight with the tools themselves. Escape closes whatever you opened (menu, palette, dialog) in the order you opened it.',
        ],
      },
      {
        heading: 'The boring parts are load-bearing',
        paragraphs: [
          'None of the rest is clever, and none of it needs to be. Tab and Shift+Tab walk through every control, and the focus ring is always visible, never suppressed. Enter and Space activate. The first Tab on any page lands on a skip link, "Skip to content", so keyboard and screen-reader users do not wade through the header on every view change.',
        ],
      },
      {
        heading: 'Who the focus rules are actually for',
        quote: 'Keep the focus predictable, and never move it without handing it back.',
        paragraphs: [
          'Focus is the keyboard\u2019s cursor, and where it sits is managed rather than left to chance. Press Enter on the skip link and you are at the main content, past a header that would otherwise cost a dozen Tab stops of preamble on every view. The hamburger menu behaves like a room with walls: while it is open, Tab cycles inside the panel instead of wandering the page behind it, page scroll is locked so the arrow keys page the menu rather than the document, and closing it hands focus back to the button that opened it, so your next Tab starts from a sensible place.',
          'The visible focus ring serves two readers at once. A sighted keyboard user reads the ring to know where the next Enter will land. A screen-reader user gets something less visible but more important: the site walks in document order with real buttons, real links and real inputs, exactly the structure assistive tech narrates, so focus lands on something shaped like a control, in an order that matches the page\u2019s reading order. Keyboard-first and screen-reader-first turn out to be the same discipline. Keep the focus predictable, and never move it without handing it back.',
        ],
      },
      {
        heading: 'Why the single-key set stays short',
        paragraphs: [
          'Because a tool site is full of inputs: session codes, [JSON](/json), [cron expressions](/cron), [text to diff](/diff). Every extra single-key shortcut is one more chance to swallow a character you meant to type. The palette (Ctrl K) covers the long tail; it can do everything the single keys can, and it is the one shortcut I would build into muscle memory.',
          'The palette is the shortcut that teaches the rest. Open it and start typing: it reaches every tool and page on the site, joins a session by code, and opens the shortcuts sheet itself, which makes it a superset of t, m and the g-sequences. Memorize one chord and everything else is discoverable on demand: type a fragment of a name, read the matches, press Enter. That discoverability is exactly why the single-key set stays short; the keys carry the few moves worth reflexes, and the palette carries everything else.',
        ],
      },
      {
        heading: 'One lap, keyboard only',
        paragraphs: [
          'You land on the home page with the file you want converted already sitting in your downloads. Press / and the search box focuses. Type what you want, in the words you would say out loud, and press Enter; the matches come back as tool cards. Tab to the right one, press Enter, and the tool page opens.',
          'Inside the tool, Tab walks the working order: the file input, the options, the run button, the export. Enter on the input opens the operating system\u2019s own file picker, no custom widget to learn; Enter again on the run button; and the export sits within a Tab or two of it, because output is what you leave with. Nothing in that lap needed a pointer, and nothing needed a site-specific key beyond the first /.',
          'A friend watching this lap over a screen share once stopped me to ask which extension I was running. None, I told him. The same lap works from anywhere: Ctrl K, type the tool\u2019s name, Enter, and you are on the page. And the guard from the first section holds the whole way; single keys only fire outside inputs, so the moment focus sits in a text field, every letter you type lands in the text where it belongs. Pressing t inside a [JSON](/json) document edits the JSON; it does not teleport you to the catalog.',
        ],
      },
      {
        heading: 'The mistakes I see most',
        listStyle: 'plain',
        list: [
          'Pressing ? while focus is in an input types a question mark. The shortcuts sheet opens from the page level, which is the same guard that protects every other single key.',
          'Expecting Escape to undo work. Escape closes panels in the order you opened them (menu, palette, dialog) and leaves your finished export alone.',
          'Fighting the focus trap in an open menu. Tab cycling inside the panel is deliberate; press Escape first and focus returns to the button that opened it.',
          'Sending g then h while filling a form. The sequence only fires between fields, and Escape brings you back if a jump lands while your mind was still in the form; finish one mode before starting the other.',
        ],
      },
      {
        heading: 'Where this earns its keep',
        paragraphs: [
          'Two neighbors make the keyboard stronger. The first is [search that matches what you meant](/blog/search-that-matches-what-you-meant): the box matches the job you name rather than keywords, so the lap from want to tool is short (type it, Enter, Tab, Enter). The second is [how the catalog is organized](/blog/how-the-catalog-is-organized): shelves group tools so the walk from a shelf page to the tool page is a few Tabs, which is what makes the skip-link-plus-Tab routine feel like walking rather than hunting.',
          'The mouse remains welcome here; the keyboard never demands it. What I hold the site to is one standard: every control reachable by Tab, every destination reachable by a chord, and one sheet (the ? sheet) that writes the map down for whenever your memory is shorter than your hands.',
        ],
      },
    ],
  },
  {
    slug: 'qr-codes-that-earn-their-ink',
    title: 'QR codes that earn their ink',
    description:
      'Wi-Fi codes, UPI payments, contact cards, barcodes and DataMatrix, drawn on-device with contrast checks and error-correction levels a person can actually read before printing anything.',
    date: '2026-12-01',
    readingMinutes: 6,
    intro:
      'I once printed a sheet of QR codes for a shop window in a color scheme I was proud of, and stood there while a customer\u2019s phone refused every one of them. The ink was fine; the contrast was not. That afternoon is baked into the [codes shelf](/themes/codes): a QR code there is treated as output that has to work when a stranger\u2019s camera meets your print quality, so the tools check contrast, explain error correction in plain language, and draw everything locally. Nothing you are encoding for a poster or a payment ever visits a server here.',
    sections: [
      {
        heading: 'Where the everyday codes start',
        paragraphs: [
          'Almost every code I print begins in [QR Studio](/qr), which covers the everyday set: links, Wi-Fi passwords, contact cards and UPI payments, with center logos, contrast checks and batch ZIP export, all on-device. Two parts matter most to me. The contrast check refuses color combinations a scanner might choke on before you print them. And the error-correction levels are explained rather than hidden behind letters: the same ECC levels every QR tool has, finally labeled with what they trade.',
        ],
      },
      {
        heading: 'What the camera actually sees',
        paragraphs: [
          'Strip the jargon and a QR code is a grid of squares, called modules, that a camera reads as bytes. The grid\u2019s size is called the version: version 1 is 21 modules on a side, and each version up adds four modules per side, so more payload means a bigger grid. At a fixed print size, a bigger grid means smaller modules, which is the real reason a short link prints crisper than a long URL stuffed with parameters. Shorten the payload and you shorten the grid.',
          'Three larger squares sit in three of the four corners: the finder patterns, which the camera uses to locate the symbol and work out its orientation. That is why a code scans at whatever angle it is photographed from. Larger versions also carry a smaller alignment pattern in the fourth region to help the decoder correct perspective. Around the whole symbol sits the quiet zone, a blank border four modules wide by convention, which gives the camera a clean edge between ink and background. The tool\u2019s quiet-zone slider counts in modules for exactly this reason, and the present mode (one projector-scale code with a generous margin) leans on the same principle so the symbol stays readable from across a room.',
        ],
      },
      {
        heading: 'Error correction, level by level',
        paragraphs: [
          'A QR code carries redundancy on purpose: a slice of the grid can be smudged, torn or covered, and the decoder rebuilds the payload from the surviving codewords. The slice is chosen when the code is drawn, as one of four levels, labeled in [QR Studio](/qr) with what they trade. L tolerates 7% damage, M tolerates 15%, Q tolerates 25% and is the minimum for overlaying a logo, and H tolerates 30% and is the best choice under one.',
          'The trade is size. Higher error correction spends more of the grid on redundancy, so the same payload needs a bigger version, which at a fixed print size means smaller modules. Where each level earns its keep: L for a clean screen, where every module renders pixel-perfect; M for the everyday print, which is why it is the default here; Q when a center logo eats part of the grid or the surface expects scuffs; H for the places ink goes to suffer (shop windows, stickers, equipment labels, anything a thumb will rub). Add a logo at L or M and the tool argues with you, pointing you at H before the printer makes the argument expensive.',
        ],
      },
      {
        heading: 'What the ink remembers',
        paragraphs: [
          'The payload is whatever bytes you choose, and [QR Studio](/qr) covers the everyday set: a link, plain text, a Wi-Fi join, a contact card, a UPI payment, an email as a mailto:, a phone number as a tel:. The fiddly corners are handled. The Wi-Fi code uses the standard WIFI: string, with the semicolons, commas, colons and quotes inside a password escaped so odd characters survive. The phone number is drawn with spaces stripped and a leading + with the country code, so the code works abroad. [vCard & QR](/vcard) handles the same contact job with a downloadable .vcf beside the code, and [Calendar Links & .ics](/calendar-link) turns one event into Google, Outlook and Yahoo links plus a real .ics download. Both exist because typing details from a poster into a phone is exactly the friction codes were invented to remove.',
          'A QR code is static: a camera decodes exactly what was encoded, with nothing looked up at scan time. Print a link and that link is what opens; reorganize the page behind it whenever you like, and the ink still points where it pointed. That permanence is a feature once you expect it. Pick the payload as if the printer had already run, prefer a destination you control (a page of yours that can outlive the poster), and treat every printed code as a commitment, because the ink does not get edits.',
        ],
      },
      {
        heading: 'The other shapes, drawn and read',
        paragraphs: [
          'Labels and tickets need more than QR. [Barcode Studio](/barcode) draws scannable Code 128 and EAN-13 barcodes as crisp SVG or print-safe PNG with checksum validation; [DataMatrix Studio](/datamatrix) and [Aztec Studio](/aztec) draw their symbols in-tab with the bwip-js engine (scale, colors, rectangular shapes and error correction, honestly labeled); and [GTIN Check](/gtin-check) validates check digits stepwise and decodes GS1 element strings with hand-written parsers, for the product-code side of the work.',
          'The reverse direction matters exactly as much: you photograph a code on a delivery slip and you need the text inside it. [Barcode Reader](/barcode-reader) decodes codes from images in this tab, QR in every browser and more formats when your browser implements the BarcodeDetector API, and the page tells you which engine is running.',
        ],
      },
      {
        heading: 'The print test, with numbers',
        quote: 'A code that fails at the printer has failed at the tool.',
        paragraphs: [
          'Before anything on this shelf goes to a printer, the tools show their checks: contrast, quiet zone, size. They exist because a code that fails at the printer has failed at the tool; the code is equally dead either way, and only one of the two places can still fix it. If you are coding for a shop window, start at [QR Studio](/qr), pick the ECC level for outdoor wear, and let the contrast check argue with your color scheme before the laminate does.',
          'A few field numbers make the checks concrete. Keep a printed code at least 2×2 cm; smaller survives on a screen, never on a wall. Aim for 3:1 contrast or better between modules and background, and prefer matte surfaces, because glossy laminate eats contrast. Scale distance with size: what scans from a screenshot will not scan from across the street, which is why the present mode draws one projector-scale code with an oversized quiet zone for walls people read from a distance. And when the code you are printing is the door into a two-device room, the QR a [file-transfer session](/blog/move-files-phone-to-laptop) shows for pairing, the same rules apply with a friendlier margin, because the person scanning is holding the camera a hand-span away.',
        ],
      },
    ],
  },
  {
    slug: 'the-security-shelf',
    title: 'The security shelf: the crypto math runs on your device',
    description:
      'AES-256-GCM encryption, real-random passwords, checksums, 2FA codes, HMAC, Shamir shares and metadata scrubbing, all of it done on your device, with the honest limits printed on the page.',
    date: '2026-11-29',
    readingMinutes: 7,
    intro:
      'Where should a key live while it is doing its job? My answer is the boring one: as close to your hands as possible. Encrypting a file on a website means trusting that site with the plaintext or the key; hashing a password on a website means sending the password. So the whole [security shelf](/themes/security) is built the other way: the sensitive thing never has to leave your hands, and the honest limits are printed on the page instead of hidden in a footer.',
    sections: [
      {
        heading: 'The encryption card and its fine print',
        paragraphs: [
          '[Encrypt](/encrypt) password-encrypts files or text with AES-256-GCM right in the tab, and the key never leaves it. The page also says what the container is not: it opens only here, not with GPG. Inventing a format means owning that fact out loud, and I would rather write a limitation on the card than have you discover it at the worst possible moment. Next to it, [Password Generator](/password) draws from your browser\u2019s crypto-quality randomness (crypto.getRandomValues, rejection-sampled) for passwords and passphrases, and [Password Strength Analyzer](/password-strength) shows the real math on a password you already use: entropy, patterns, crack time, from its own pool-and-penalty engine rather than a borrowed library.',
        ],
      },
      {
        heading: 'Reversible, one-way, and the middle ground',
        quote: 'A flipped bit fails loudly instead of decrypting into plausible garbage.',
        paragraphs: [
          'Encryption and hashing answer different questions, and mixing them up is how passwords end up on their way to a server. Encryption is reversible by design: hand the key back and the ciphertext becomes the plaintext again. What makes [Encrypt](/encrypt) safe is the math around that key: AES-256-GCM, with the key stretched from your password by 310,000 rounds of PBKDF2-SHA256 and a fresh random salt and IV for every operation, so the same password never produces the same bytes twice. A wrong guess simply fails the authentication check.',
          'Hashing is the one-way sibling: any input in, a fixed-length fingerprint out, and no key that runs it backwards. That shape is the right one for "are these two things identical?", since a download matches its published checksum or it does not. Jobs split accordingly: confidentiality is encryption\u2019s, integrity is hashing\u2019s, and GCM sits in the useful middle, encrypting and authenticating in one pass so a flipped bit fails loudly instead of decrypting into plausible garbage.',
          'The integrity half has two tools here. [Hash & Verify](/hash) computes MD5 and SHA checksums for any file or text, so verifying a download takes seconds, and [Batch Checksums](/hash-file-batch) checksums every file in a pile or folder and exports sha256sum-compatible lists you can verify anywhere. The MD5 note is worth reading in full: it is computed with a hand-written local implementation, and the page says what MD5 is and is not still safe for, because collision-finding against MD5 is practical and rules it out for signatures, while matching a download needs only damage detection.',
        ],
      },
      {
        heading: 'How long yours would actually last',
        paragraphs: [
          'Entropy is a count of surprises in bits, and every bit doubles the guesses an attacker must make. The character pool sets the per-character budget: 26 lowercase letters is about 4.7 bits a character; add uppercase, digits and the symbol set and the pool widens to roughly 95 characters, about 6.6 bits each. So eight lowercase letters carry about 38 bits, eight characters drawn from every class carry about 52, and sixteen lowercase letters carry about 75. Per keystroke, length beats classes: doubling the length of a lowercase password outruns sprinkling two symbols into a short one.',
          'The honest part is the framing. [Password Strength Analyzer](/password-strength) prints crack time at two attacker speeds, 100 guesses a second against a throttled web login and 100 billion a second against a stolen password database and serious GPUs, assuming an average-case attack over genuinely random characters. At 52 bits that is about six hours against the offline rig and hundreds of thousands of years against the throttled login; at 75 bits, about six thousand years even at the rig. Those are ceilings for random strings, and real passwords are not random, which is why the engine applies penalties on top of the pool math: a common-list password collapses toward instant, a reversal or keyboard walk hands a large slice of the bits back, and past 128 bits the table caps itself, since at either speed that is effectively uncrackable and the printed numbers become a floor.',
        ],
      },
      {
        heading: 'The 2FA bench, and the caveats next to it',
        paragraphs: [
          '[2FA Code Generator](/totp) computes RFC 6238 codes from any otpauth URI or base32 secret, in this tab, saved nowhere, which is the entire point of a 2FA helper. [HMAC Signer](/hmac-signer) produces WebCrypto HMACs in every encoding for API debugging and is honest about the one thing it cannot guarantee: constant-time behavior in a browser. [Secret Split](/shamir) splits a secret into K-of-N Shamir shares over GF(256), checksummed, on-device, saved nowhere, with the caveat stated in plain sight: the checksum catches damage, not tampering.',
        ],
      },
      {
        heading: 'Where a 2FA code comes from',
        paragraphs: [
          'Setup puts one secret in two places: the service and your authenticator each hold the same bytes, handed over as a base32 string (the alphabet runs A to Z and 2 through 7, chosen to survive transcription) or as a whole otpauth:// URI carrying issuer, algorithm, digit count and period.',
          'From there, the code is arithmetic on things both sides already hold. Divide the current Unix time by the period (30 seconds is the default) to get a counter; feed the counter to HMAC together with the shared secret; slice a short stretch out of the result; reduce it modulo 100000 and pad to six digits. Both devices run the same steps against the same clock, so the codes agree with no network call at all. That is why an authenticator works in airplane mode, and also why a clock-drifted device produces codes the server refuses. I lost an evening to exactly this once: my codes worked everywhere except one stubborn service, and the fix was letting my own phone sync its clock. Servers tolerate a period or two of slop; they do not tolerate a wristwatch.',
          '[2FA Code Generator](/totp) runs that derivation in the tab from a pasted secret or URI: SHA-1 by default, with SHA-256 and SHA-512 where a service declares them, six or eight digits, and a 30-second or 60-second period. It checks itself against the standard\u2019s published test vectors. The secret stays where you pasted it.',
        ],
      },
      {
        heading: 'Hide a message, or strip the records',
        paragraphs: [
          '[Steganography](/steganography) hides a text message in PNG least-significant bits, and the page says plainly that this hides rather than encrypts, and that any re-encode kills it. The metadata side of the shelf works the opposite way: instead of hiding records, it removes them. [Metadata Cleaner](/meta-scrub) shows every record a photo carries, GPS included, then strips them losslessly, and [EXIF Studio](/exif-studio) reads the same records before you decide. Location tags in shared photos are the quiet leak this pair exists for.',
        ],
      },
      {
        heading: 'Which tool for which job',
        listStyle: 'plain',
        list: [
          'A file that must stay unreadable wherever it travels: [Encrypt](/encrypt). Its .enc container opens here; GPG and OpenSSL files open elsewhere.',
          'A password you will type every day: [Password Generator](/password) makes it, and [Password Strength Analyzer](/password-strength) interrogates the one you already have.',
          'A download you half-trust: [Hash & Verify](/hash) for the single file, [Batch Checksums](/hash-file-batch) for the folder, exported sha256sum-compatible.',
          'A login code you want computed on this device and stored nowhere: [2FA Code Generator](/totp).',
          'An API signature that will not match: [HMAC Signer](/hmac-signer) reproduces it in every encoding for a byte-for-byte compare.',
          'A secret that must survive losing one of its holders: [Secret Split](/shamir), K-of-N shares, each checksummed.',
          'A photo about to leave your device: [EXIF Studio](/exif-studio) to read what it carries, [Metadata Cleaner](/meta-scrub) to strip it losslessly, GPS included.',
          'A message that needs to pass unexamined: [Steganography](/steganography), paired with [Encrypt](/encrypt) when the content matters.',
        ],
        paragraphs: [
          'Every one of these pages can be audited from the outside, and I would encourage doing it once: run any tool with your browser\u2019s network inspector open and watch it send nothing. The encryption, the hashing, the 2FA math and the metadata strip are all local. [The privacy policy](/privacy) is written to match, which is why it is short; the architecture makes it short. Why the compute lives on your device at all is the subject of [Why every tool on ShareOnWeb runs on your device](/blog/why-every-tool-runs-on-your-device), and where anything that does leave the tab goes is mapped in [Where your content goes](/blog/where-your-content-goes). If the network tab ever shows a request from one of these pages that you did not expect, that is a bug I want to hear about.',
        ],
      },
    ],
  },
]
