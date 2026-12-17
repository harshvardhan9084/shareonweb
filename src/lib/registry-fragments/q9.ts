import type { AppDef } from '@/lib/registry'

// Q9 — the thin shelves again, found by counting the live catalog rather than
// by feeling: viewers (8) had converters for CSV but nothing that simply
// OPENS one, design (8) had resizers for aspect ratios but nothing that does
// the aspect-ratio MATH, and developer (18) had no IP math and no keyboard
// event reader. All four are instant, all four are pure arithmetic or file
// reading in the tab, and none of them uploads anything or keeps a setting.

export const Q9_APPS: AppDef[] = [
  {
    id: 'csv-view',
    name: 'CSV Table Viewer',
    category: 'viewers',
    status: 'live',
    kind: 'instant',
    tagline:
      'Open a CSV, TSV or semicolon file as a real table: sortable, searchable, paginated, parsed by the RFC 4180 rules, entirely in this tab.',
    description:
      'The missing first step of every CSV job: looking at the file. Drop or paste a CSV and it becomes a real table in this tab — sticky headers, columns that sort by click (numbers sort numerically, text alphabetically), a search box that filters across every cell, and 100-row pages you can walk through instead of one giant scroll. The parser follows RFC 4180, so quoted fields, embedded commas and multi-line quoted cells survive the way spreadsheets wrote them, and the delimiter (comma, semicolon, tab or pipe) is detected from the file itself with the choice shown. The header row is a switch, not an assumption. Honest edges are stated on the page: a practical 60 MB read cap with a clear message instead of a hang, and a note that this is a viewer — for converting to JSON or reshaping delimiters, the converter shelf has its own tools. Nothing uploads, nothing is stored, and closing the tab erases the file from existence.',
    icon: 'file-spreadsheet',
    intents: [
      'csv viewer',
      'open csv online',
      'view csv file in browser',
      'tsv viewer online',
      'csv reader',
      'preview csv before import',
      'sort and search a csv file',
    ],
    features: [
      'RFC 4180 parsing: quoted fields, doubled quotes, embedded commas and multi-line cells',
      'Delimiter detected from the file (comma, semicolon, tab or pipe) with the choice shown',
      'Sort by any column — numeric columns sort numerically, everything else alphabetically',
      'Search across every cell, and 100-row pages with real pagination controls',
      'Header row is a switch; row and column counts are stated before the table',
      'A practical 60 MB cap with a clear message, because a browser tab parsing a gigabyte is a hang, not a feature',
    ],
    howItWorks: [
      'Drop a .csv or .tsv file, paste text, or load the built-in sample to see the table behave',
      'Toggle the header row, click a column to sort, type to search',
      'Page through the table — the file stays in this tab the whole time',
    ],
    deviceNote:
      'Runs entirely on this device: the file is read and parsed in this tab, nothing uploads, and there is no localStorage key — closing the tab erases everything.',
  },
  {
    id: 'aspect-ratio',
    name: 'Aspect Ratio Calculator',
    category: 'design',
    status: 'live',
    kind: 'instant',
    tagline:
      'The math behind 16:9: simplify a ratio, resize with the lock on, fit inside or cover a box — computed live, no file needed.',
    description:
      'Every resize job starts with the same arithmetic: what height matches this width at 16:9, what does 1920×1080 simplify to, what resolution covers a box without distortion. This calculator answers the math questions the resizing tools assume you already did. Type any width and height (pixels, points, whatever — the ratio does not care) and get the simplified ratio via real GCD reduction, the decimal ratio, and a locked resize that solves the missing side and states whether it rounded. The presets carry the frames people actually work in, 1:1 through 21:9 and their portrait reverses, and the swap button rotates the frame for portrait work. The fit-and-cover mode answers the designer question: given a target box, contain returns the largest undistorted fit and names the letterbox, cover returns the smallest fill and names the crop. It is deliberately a calculator, not a resizer — the image and video shelves do the files; this does the thinking, in this tab, with no file anywhere.',
    icon: 'ruler',
    intents: [
      'aspect ratio calculator',
      '16:9 dimensions calculator',
      'resize keep aspect ratio',
      'what is 1920x1080 aspect ratio',
      'height for width calculator',
      'aspect ratio to pixels',
      'cover vs contain calculator',
    ],
    features: [
      'Simplified ratio via real GCD reduction, plus the decimal ratio beside it',
      'Locked resize: enter width or height or a scale percent, the missing side is solved and the rounding is stated',
      'The working presets (1:1, 5:4, 4:3, 3:2, 16:10, 16:9, 21:9, 2:1, 3:1) and the portrait reverses, one tap each',
      'Contain and cover math against a target box: the undistorted fit with its letterbox, or the fill with its crop',
      'Swap orientation for portrait work',
      'Pure arithmetic on this device — no file is opened, nothing is uploaded',
    ],
    howItWorks: [
      'Type the dimensions you have, or tap a preset',
      'Enter the width, height or scale you want; the other side solves itself',
      'Switch to fit-and-cover when the question is how an image lands inside a fixed box',
    ],
    deviceNote:
      'Runs entirely on this device — it is arithmetic on numbers you type. Nothing is read, stored, or sent.',
  },
  {
    id: 'subnet-calc',
    name: 'Subnet Calculator',
    category: 'developer',
    status: 'live',
    kind: 'instant',
    tagline:
      'IPv4 CIDR math in one paste: network, broadcast, usable range, wildcard mask, the RFC range flags, and a subnet splitter.',
    description:
      'Paste an address in any of the shapes it arrives in (192.168.1.130/26, or the same IP with a dotted mask, or a wildcard mask from a firewall config) and the whole subnet falls out at once: network and broadcast addresses, the dotted and wildcard masks, the first and last usable hosts, the usable-host count with the /31 point-to-point and /32 single-host cases handled by their RFCs, and a binary breakdown you can read row by row. The range flags name what the address actually is: RFC 1918 private, loopback, link-local, CGNAT, multicast or plain public. The splitter takes a bigger prefix and lists the child subnets — network, range and broadcast for each — capped at 256 rows with the cap stated rather than a table that silently stops. Everything is integer bit math in this tab; there is no lookup, no API, and no reason for an IP address to leave the page. IPv6 is deliberately not offered: honest v6 math is a different tool, and a calculator that half-supports it would be worse than none.',
    icon: 'network',
    intents: [
      'subnet calculator',
      'cidr calculator',
      'ip range calculator',
      'wildcard mask calculator',
      'network address from cidr',
      'split subnet into smaller networks',
      'ipv4 mask to prefix',
    ],
    features: [
      'Accepts ip/prefix, ip plus dotted mask, or a wildcard mask, and names what it parsed',
      'Network, broadcast, wildcard, first and last usable hosts, total and usable counts',
      'The /31 and /32 cases by their RFCs instead of a formula that lies',
      'Range flags: RFC 1918 private, loopback, link-local, CGNAT, multicast, or public',
      'A binary breakdown of address, mask, network and broadcast, dotted per octet',
      'A subnet splitter by prefix, capped at 256 listed children with the cap stated',
    ],
    howItWorks: [
      'Paste or type an address with its prefix or mask — either order of notation works',
      'Read the subnet table; the binary rows are there when a firewall rule needs checking',
      'Set a larger prefix in the splitter to see the child subnets listed',
    ],
    deviceNote:
      'Runs entirely on this device — the math is integer bit arithmetic in this tab. Nothing is stored, nothing is sent, no localStorage key.',
  },
  {
    id: 'keycode',
    name: 'Key Code Reader',
    category: 'developer',
    status: 'live',
    kind: 'instant',
    tagline:
      'Press a key, see the truth: key, code, keyCode, location and modifiers from the real KeyboardEvent, with a copyable log.',
    description:
      'The fastest way to answer "what does the browser actually see when I press that key". Press anything and the page reads the live KeyboardEvent: the key value, the physical code, the legacy keyCode (kept because half the internet\u2019s old snippets ask for it, and labeled deprecated because it is), the location (standard, left, right, or numpad), and which of Ctrl, Alt, Shift and Meta were held. Modifier combinations render as a chord (Ctrl+Shift+P) the way a shortcut handler would parse them, and the last twenty presses sit in a copyable log for comparing a keyboard, a laptop, or a terminal emulator\u2019s behavior. Capture mode, off by default, prevents the browser\u2019s default action so Tab, space and the quote key reach the log instead of jumping the focus — and the page says plainly which combinations (Ctrl+T, Cmd+W and friends) stay browser-reserved no matter what a web page does. Dead keys and IME composition are reported via the event\u2019s own flags rather than guessed.',
    icon: 'keyboard',
    intents: [
      'keycode tester',
      'keyboard event viewer',
      'javascript keycodes',
      'what is my key code',
      'e.key vs e.code',
      'test keyboard keys online',
      'keycode for arrow keys',
    ],
    features: [
      'The live KeyboardEvent readout: key, code, keyCode, location, repeat, isComposing',
      'Modifier chords rendered the way a shortcut handler parses them',
      'A copyable log of the last twenty presses for comparing keyboards',
      'Capture mode (off by default) that catches Tab and friends, with the browser-reserved keys named honestly',
      'CapsLock and IME composition reported through the event\u2019s own flags',
      'Nothing stored — the log lives in the tab and disappears with it',
    ],
    howItWorks: [
      'Click the listening panel once, then press any key',
      'Turn capture mode on if you need Tab, space or quote presses logged instead of moving focus',
      'Copy the log when you need the sequence in a bug report',
    ],
    deviceNote:
      'Runs entirely on this device — it reads keyboard events in this tab. The log is memory only: no localStorage key, nothing sent anywhere.',
  },
]
