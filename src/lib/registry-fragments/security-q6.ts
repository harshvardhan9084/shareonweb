import type { AppDef } from '@/lib/registry'

// Q6 security growth — four on-device secret-handling tools. Every one runs
// entirely in the tab on WebCrypto and hand-written math: RFC 6238 TOTP over
// a hand-written RFC 4648 base32 decoder; RFC 2104/4231 HMAC with hand-written
// hex/Base64/Base64url plumbing; Shamir secret sharing over the GF(256)
// polynomial field (AES poly 0x11d) with CRC32-checked shares; and LSB
// steganography with a fixed, documented SGW1 bit layout in PNG pixels. The
// shared discipline: secrets, keys, shares, messages and tokens are NEVER
// written to storage — each tool keeps zero persistence for its payload and
// says so in its privacy line. serverAssisted is deliberately absent on all
// four: there is no server in the data path at all.

export const SECURITY_Q6_APPS: AppDef[] = [
  {
    id: 'totp',
    name: '2FA Code Generator',
    category: 'security',
    status: 'live',
    kind: 'instant',
    tagline: 'RFC 6238 codes from any otpauth URI or base32 secret — computed in this tab, saved nowhere.',
    description:
      '2FA Code Generator computes RFC 6238 time-based one-time passwords entirely on this device. Paste an otpauth://totp URI or a raw base32 secret — a hand-written RFC 4648 decoder tolerates spaces, dashes and lowercase, rejects invalid characters with their exact position, and the URI supplies issuer, label, algorithm, digits and period. Codes come from WebCrypto HMAC (SHA-1 default, SHA-256 and SHA-512 accepted) over an 8-byte big-endian counter with RFC 4226 dynamic truncation, verified against the RFC\u2019s own Appendix B vectors. The live card shows a big code, a countdown bar, the true next code, and a scannable enrollment QR — labeled honestly as your secret in disguise. Accounts are component state only: a reload wipes every one, and only the digits/period defaults persist.',
    icon: 'timer',
    intents: [
      '2fa code generator',
      'totp generator online',
      'generate otp code from secret',
      '6 digit verification code generator',
      'otpauth uri to code',
      'base32 secret totp calculator',
      'two factor code without an app',
      'authenticator codes in browser',
    ],
    features: [
      'Pastes an otpauth://totp URI or a raw base32 secret — issuer, label, algorithm, digits and period read from the URI',
      'Hand-written RFC 4648 base32 decoder that names the exact position of any invalid character',
      'SHA-1, SHA-256 and SHA-512 via WebCrypto HMAC, 8-byte big-endian counter, RFC 4226 dynamic truncation',
      'Big live code with a countdown bar and the real next code previewed before rollover',
      'Multiple accounts coexist in one session, each with its own countdown and enrollment QR',
      'Digits 6/8 and period 30/60 pickable; a one-click demo forges a full otpauth enrollment from 160 random bits',
      'HOTP URIs are refused by name — counter-based is a different scheme, not a broken paste',
    ],
    howItWorks: [
      'Paste an otpauth:// URI or a base32 secret — or load the demo account',
      'Watch the live code tick with its countdown, then copy it into the site you are signing into',
      'Add more accounts or scan the enrollment QR on another device — a reload wipes them all',
    ],
    deviceNote:
      'Runs entirely on this device with the browser\u2019s WebCrypto engine — nothing here is saved: a reload wipes every account, and only the digits and period defaults persist (the settings key stores no secrets). Codes assume this device\u2019s clock is right; the page says so.',
    accepts: [],
  },
  {
    id: 'hmac-signer',
    name: 'HMAC Signer',
    category: 'security',
    status: 'live',
    kind: 'instant',
    tagline: 'WebCrypto HMAC in every encoding for API debugging — live, and honest about constant time.',
    description:
      'HMAC Signer computes RFC 2104 HMAC signatures for API debugging, live as you type, entirely on this device. WebCrypto does the crypto (SHA-1, SHA-256, SHA-384 or SHA-512); hand-written hex, Base64 and Base64url encoders per RFC 4648 handle the plumbing, and the key auto-detects its encoding — hex, Base64, Base64url or plain UTF-8 — stating the reason it decided, with a one-click override. The digest appears in all three encodings with byte counts for message and key (the trailing newline is the classic failure). The compare card folds every byte pair into one XOR accumulator before a single branch — better than early-exit, and the page says plainly that JavaScript still cannot guarantee true constant-time comparison. The key is never stored; the message drafts only while treat-as-secret is off.',
    icon: 'key-round',
    intents: [
      'hmac generator online',
      'hmac sha256 signature calculator',
      'api signature debugging tool',
      'hmac sha512 hex generator',
      'verify hmac digest online',
      'hmac base64url output',
      'compute hmac of a message',
      'test api webhook signature',
    ],
    features: [
      'SHA-1, SHA-256, SHA-384 and SHA-512 through WebCrypto — no hand-rolled crypto',
      'Key encoding auto-detects hex, Base64, Base64url or UTF-8 and shows the reason it decided',
      'Digest in hex lowercase, Base64 and Base64url at once, each with a copy button',
      'Live compare against an expected digest, XOR-folded before a single boolean branch',
      'Byte counts for message and key, because a trailing newline is the classic culprit',
      'RFC 4231 test case 2 (key \u201cJefe\u201d) loads in one click; the tool never hardcodes an expected digest',
      'A treat-as-secret toggle stops persisting the message and deletes the stored draft on the spot',
    ],
    howItWorks: [
      'Paste the message and the key, pick the hash and the output encoding',
      'Read the live digest in all three encodings, byte counts included',
      'Paste your API\u2019s expected digest and get an honest match or mismatch',
    ],
    deviceNote:
      'Runs entirely on this device with WebCrypto. The key never touches storage under any setting; the message drafts to this browser only while treat-as-secret is off, and flipping the toggle on deletes that draft immediately.',
    accepts: [],
  },
  {
    id: 'shamir',
    name: 'Secret Split',
    category: 'security',
    status: 'live',
    kind: 'instant',
    tagline: 'Split a secret into K-of-N Shamir shares over GF(256) — checksummed, on-device, saved nowhere.',
    description:
      'Secret Split implements Shamir secret sharing over GF(256) by hand, in this tab. Split turns any text up to 2048 bytes into 2\u201312 shares with a 2\u201312 threshold: each byte position gets its own polynomial whose random coefficients come from crypto.getRandomValues, evaluated in log/exp tables over the AES polynomial 0x11d. Every share carries a version byte, K, its index x (never 0), its y bytes and a CRC32, all base64 — so Combine validates each share by name (base64, version, checksum, duplicate index, mixed sets, length mismatches) before Lagrange interpolation at x = 0 restores the bytes, checked as strict UTF-8 with the failing byte offset named. Losing K of N loses the secret forever, and the page says so; nothing here is saved, and the shares never leave the tab.',
    icon: 'layers',
    intents: [
      'shamir secret sharing online',
      'split a secret into shares',
      'k of n secret split',
      'secret sharing calculator',
      'combine shamir shares online',
      'split recovery phrase into shares',
      'backup a password in pieces',
      'gf 256 shamir tool',
    ],
    features: [
      'Split any text up to 2048 bytes into 2\u201312 shares with a 2\u201312 threshold slider pair',
      'GF(256) arithmetic over the AES polynomial 0x11d with hand-built log/exp tables',
      'Every random coefficient from crypto.getRandomValues — never Math.random',
      'Shares carry version, K, index, payload and a CRC32, all base64, copyable one by one',
      'Combine validates each share by name: base64, version, checksum, duplicate index, mixed sets',
      'Strict UTF-8 on restore — a failed decode names the exact byte offset and value',
      'A one-click demo splits, shuffles a random K subset and recombines to prove the round trip',
    ],
    howItWorks: [
      'Type the secret, choose K and N with the sliders, then split',
      'Store each share string yourself, in different places — losing K of N loses the secret forever',
      'Paste K or more of them back, in any order, and combine to restore',
    ],
    deviceNote:
      'Runs entirely on this device — hand-written GF(256) math, CRC32 checks and crypto.getRandomValues randomness. The secret, the shares and the combine box are component state only; nothing is saved, and only the slider defaults persist.',
    accepts: [],
  },
  {
    id: 'steganography',
    name: 'Steganography',
    category: 'security',
    status: 'live',
    kind: 'instant',
    tagline: 'Hide a text message in PNG least-significant bits — SGW1 layout, capacity checked, PNG only.',
    description:
      'Steganography hides a UTF-8 message in the least significant bits of a PNG and reads it back, all on this device with the Canvas API. A fixed, documented SGW1 layout — four magic bytes, a 4-byte little-endian length, then message bytes, one bit per R, G, B channel in scanline order — is written pixel by pixel, so anyone can build a compatible reader. The capacity verdict comes before encoding with the exact shortfall in bits when a message does not fit, and the proof surface shows original and stego side by side (they should look identical; their byte sizes are both shown). JPEG is refused by name — lossy formats discard the LSBs — and reveal validates magic and length by name and decodes strict UTF-8. Nothing persists, not even preferences: a reload wipes everything.',
    icon: 'ghost',
    intents: [
      'hide text in an image online',
      'steganography tool png',
      'hide a message in a picture',
      'lsb steganography online',
      'read hidden message from image',
      'image steganography decoder',
      'hide secret in png',
      'invisible text in photo',
    ],
    features: [
      'Hide mode writes an SGW1 header plus the UTF-8 message into R, G, B least significant bits',
      'Capacity verdict before encoding — available bits, needed bits, and the exact shortfall when it does not fit',
      'Original and stego shown side by side — they should look identical, both byte sizes shown',
      'Reveal checks magic and length by name and decodes strict UTF-8 with byte-offset errors',
      'PNG only, refused by name with the honest reason: JPEG is lossy and the LSBs do not survive',
      'The fixed bit layout is stated on the page so anyone can build a compatible reader',
      'The sample draws a 320\u00d7200 canvas in-tab and runs the whole hide in one click',
    ],
    howItWorks: [
      'Drop one PNG — JPEG is refused because lossy formats kill the payload',
      'Check the capacity verdict, type the message, write it into the pixels',
      'Download the stego PNG and share it; reveal reads the exact PNG back',
    ],
    deviceNote:
      'Runs entirely on this device with the Canvas API. Nothing persists — not even preferences; the image and message live in this tab\u2019s memory and nothing is uploaded. Images are capped at 100 MP because the pixel array is walked here.',
    accepts: ['.png'],
  },
]

/** Intent-first page titles, each kept at 55 characters or fewer. */
export const SECURITY_Q6_SEO_TITLES: Record<string, string> = {
  totp: '2FA Code Generator — RFC 6238 TOTP Codes, On-Device',
  'hmac-signer': 'HMAC Signer — SHA-256/384/512 Test Vectors In-Browser',
  shamir: 'Secret Split — Shamir Shares Over GF-256, In-Browser',
  steganography: 'Steganography — Hide Text In A PNG, LSBs On-Device',
}

/** Honest 140–160 character page descriptions: what the tool does and where
 *  it runs. No invented capabilities. */
export const SECURITY_Q6_SEO_DESCRIPTIONS: Record<string, string> = {
  totp:
    'Generate RFC 6238 2FA codes from an otpauth URI or base32 secret — HMAC via WebCrypto, countdown and enrollment QR. On-device; nothing is saved.',
  'hmac-signer':
    'Compute RFC 2104 HMAC digests for API debugging — SHA-1 to SHA-512, hex/Base64/Base64url, live compare. WebCrypto on-device; keys are never stored.',
  shamir:
    'Split a secret into K-of-N Shamir shares over GF(256) with CRC-checked recombination — hand-written math on-device. Nothing is saved; shares never leave.',
  steganography:
    'Hide a text message in PNG pixels with SGW1 LSB steganography and read it back — capacity checked first, PNG only, all on-device, nothing stored.',
}
