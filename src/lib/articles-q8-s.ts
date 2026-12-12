import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch S — screen-light, prank-screens, mini-arcade,
// duplicate-file-finder, markdown-table. Every fact traces to the registry
// entry or the component code.

export const ARTICLES_Q8_S: Record<string, AppArticle> = {
  // ---------------------------------------------------------- screen-light
  'screen-light': {
    lede: [
      'Screen Light turns the whole display into one flat, clean color: pure white as a soft box for video calls, makeup and reading, warm amber as a night lamp, black for OLED checks, red, green and blue for dead-pixel and backlight-uniformity sweeps — or any custom color from the picker. A brightness dimmer softens the lamp without touching system settings, an optional strobe flashes the color against black at 1 to 10 flashes per second, and an auto-close timer of 5, 15, 30 or 60 minutes stops the lamp from burning all night. The keyboard runs the show: F for full screen, Esc to come back, arrows to sweep the colors.',
      'The light is this tab painting a color — nothing more — so it works offline and sends nothing anywhere. The setup screen keeps every control reachable; the light itself shows nothing but light, with no button, banner or watermark drawn on it. Nothing is asked for in return: no account, no install, no camera access. Your color, brightness, timer and strobe choices stay in this browser, and the on/off session itself is never restored — a light that switched itself back on after a reload would be a surprise, so a fresh page load always opens on the setup screen.',
    ],
    sections: [
      {
        heading: 'What Screen Light is for',
        paragraphs: [
          'The presets map directly onto the jobs people bring to a white-screen page. White fills a dim room\u2019s webcam frame with light, works as a soft box for makeup or product shots, and doubles as a tracing surface under a sheet of paper. Warm is the reading-lamp color, easier to sit in front of at night than a blue-white field. Black turns the panel into a true-black test field for OLED glow and stuck-image checks. Red, green and blue are the primaries a dead-pixel sweep needs: a stuck pixel shows itself on the color it refuses to display.',
          'The custom color covers everything the six presets do not: a tone matched to a bedside lamp, a dim orange field for winding down, the exact color a photography or print workflow asks for. Type a hex value — #rgb or #rrggbb, leading hash optional — or use the picker; the two stay in sync, and an invalid entry keeps the last valid color rather than blanking the light.',
          'Because it is a page and not an app, the light runs where lamp software cannot be installed: a locked-down work laptop, a school Chromebook, a tablet propped against a wall, a TV\u2019s browser. Once the page has loaded, no connection is needed — the lamp keeps burning offline, with no camera flash involved anywhere.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The light is a fixed overlay that covers the viewport and draws a single background color — nothing else is painted on it. While it is up, the setup card is made inert, which pulls every control behind the light out of the tab order and out of reach of stray clicks. Brightness is honest about its mechanics: the tool layers black over the color at the matching opacity, and the slider runs from 20% to 100%. It never touches your system or backlight settings — the device\u2019s hardware brightness stays exactly where the operating system put it.',
          'Full screen uses the browser\u2019s own Fullscreen API on the whole document, requested when you press the button or F. Support is probed after the page loads; where a browser refuses full screen, the light still fills the tab and the page says so. Esc ends the session — and if the document is in full screen, Esc undoes that too — and leaving the page releases full screen as well, so the next page is never stranded in it.',
          'The strobe alternates the overlay between your color and black, flipping every half-period, so the rate dial reads true full flashes per second — 1 to 10, defaulting to 4. The auto-close timer checks its deadline once a second and closes the light with a visible notice when the minutes run out. Both timers exist only while the light is on; ending the session takes them apart, and a re-entered light starts on the color, never mid-flash.',
        ],
      },
      {
        heading: 'Step by step: from color to full screen',
        paragraphs: [
          'Set the light up on the card: tap a preset swatch, or pick a custom color with the picker or the hex field. Below sit the two sliders — Brightness, from 20 to 100%, and, once strobe is switched on, the rate — plus the Auto-close timer menu with Off, 5, 15, 30 and 60 minutes. The hint under the menu states the consequence in plain words: either the light stays on until you press Esc, or it closes itself after the chosen minutes.',
          'Press Go full screen — on browsers without the Fullscreen API the button reads Turn on the light — and the screen becomes the color. While the light is on: tap or click it (or press Enter or Space) to step to the next preset, press ArrowLeft or ArrowRight to sweep in either direction, F to toggle full screen, and Esc to come back to the setup screen. Nothing else appears; there is no interface drawn on the light.',
          'The sweep is the dead-pixel test in practice: stay in full screen and cycle white, black, red, green and blue while scanning the panel for pixels that refuse a color or blotches that betray uneven backlight. If a timer was set, the light closes itself when the minutes run out and a notice says so; otherwise it burns until Esc. Whatever you configured is remembered for the next session.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Brightness is the setting with a catch worth stating: the dimming is drawn, not electronic. At 20% the panel still emits whatever the operating system set, with black painted over the color — it reads as a dim lamp to the eye, but the backlight keeps running and no power is saved. For real dimming, set the device\u2019s own brightness first, then use the slider for fine trimming anywhere between 20 and 100%.',
          'The timer menu is the night-lamp control. Off keeps the light until you press Esc; 5, 15, 30 or 60 minutes closes it on its own, with a notice when it happens. Set 60 minutes for a wind-down lamp and the screen goes dark without help; nothing runs all night unless you told it to. The choice is remembered for next time.',
          'Strobe is opt-in and carries its own caution on the page: flashing light — skip this around photosensitive people. The rate slider runs from 1 to 10 flashes per second and defaults to 4. The pattern is your color alternating with black, and turning the switch off ends the black phase immediately, so the plain color and dimmer resume without waiting for a timer tick.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A full-screen color field is a small job, and this page earns its place by doing it locally, with the controls the dedicated light sites serve, and with nothing asked in return. Where it fits:',
        ],
        list: [
          'Video calls: a white field angled beside the monitor is the fill light ring lights imitate',
          'Reading and tracing: warm white at reduced brightness, paper laid flat on the panel',
          'Dead-pixel and uniformity sweeps: cycle the primaries in full screen without leaving the light',
          'OLED checks: true black at full screen exposes glow, stuck pixels and uneven backlight',
          'Night lamp: the auto-close timer ends the light after 5 to 60 minutes, by itself',
          'Locked-down machines: nothing installs, so work and school computers qualify where apps do not',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The dimmer draws; it does not control hardware. If the room needs a genuinely darker screen, or the battery needs the backlight lowered, that is the system brightness control\u2019s job — the page cannot reach it. Expect the slider to change what the color looks like, nothing else.',
          'Full screen can be refused — by a browser, a kiosk profile or a device that does not offer it. The failure is handled, not hidden: the light still covers the whole tab, and the button is labelled Turn on the light with a hint explaining that the browser does not offer full screen. If F seems to do nothing, check that no modifier key is held — the fullscreen shortcut is a bare F, deliberately, so browser combos like Ctrl+F keep working.',
          'The hex field rejects anything that is not a color with the message that it is not a color, and the light keeps its last valid color rather than going dark mid-sentence. Strobe stays opt-in with its caution printed underneath the switch. And if a reload seems to have lost the light, that is by design: the session is never restored — the page reopens on the setup screen.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Nothing is sent anywhere: the light is this tab rendering a color, and the page keeps working offline once loaded. There is no camera involvement — the screen itself is the light source, not a flash. Watching the browser\u2019s network tab while the lamp runs shows nothing but the page that is already open, which is the whole proof.',
          'What the page remembers lives in this browser only, under sow-screenlight-settings-v1: the color, the hex draft, brightness, the timer choice and the strobe settings — so the next lamp matches the last. The on/off session itself is never restored: a light that turned itself back on over your shoulder after a reload would be hostile, so a fresh load always opens on the setup screen. Clearing the site\u2019s data wipes the saved settings; nothing of yours exists anywhere else.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The presets cycle in a fixed order — White, Warm, Black, Red, Green, Blue — and sweeping past the ends wraps around. A custom color that matches no preset re-enters the cycle at its edges: stepping right from it lands on White, stepping left lands on Blue. Six steps from any preset always returns to it.',
          'Keyboard reference, all on the light itself: F toggles full screen (a bare F — with Ctrl, Alt or Cmd held, the key is left alone so browser shortcuts keep working), ArrowLeft and ArrowRight sweep the presets, Enter and Space step forward like a tap, and Esc exits and unwinds full screen. A screen-reader status line states the light is on and how to leave it.',
          'While the light covers the page, the setup card is inert — nothing behind the overlay can take focus or a click — and when you come back, focus lands on the light\u2019s button so the keyboard never loses its place. The button\u2019s label also tells you what full screen will do before you press it: Go full screen where the API exists, Turn on the light where it does not.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------- prank-screens
  'prank-screens': {
    lede: [
      'Prank Screens rebuilds the two classics of the genre as pure screen theater: a Windows-style \u201CWorking on updates\u201D screen that crawls its percentage, stalls at the worst moments and parks at 99% before finally finishing, and a hacker typer that turns every key your friend presses into an alarming stream of terminal code. Both go full screen, both look the part, and neither one touches anything real — no file changes, no settings, no restart, no consequences. What the screen shows is exactly what is happening: pixels moving. The gag lives and dies in the tab.',
      'The honesty is the design. The exit — Esc pressed three times quickly, or a triple-tap on the percentage number or the prompt line — is printed on the setup page and nowhere else, so the prank stays believable for exactly one person: whoever did not read it. Screen readers hear the truth the whole time, including that nothing is installing and nothing is being sent. Closing the tab ends the prank completely; nothing persists, because nothing is stored. The entry screen also says what each gag actually does, in one sentence, before you start it.',
    ],
    sections: [
      {
        heading: 'What Prank Screens is for',
        paragraphs: [
          'The fake update screen serves the oldest gag there is: hand a laptop to a friend, let them see \u201CWorking on updates 37% complete — don\u2019t turn off your computer\u201D, and enjoy the face they make. What it shows is a blue field, a spinner, a percentage that climbs and stalls, and the reassurance line that the computer will restart several times. None of that is real — the machine is not updating, nothing is being written, and the restarts never come because they were never going to.',
          'The hacker typer serves the other classic: a black terminal with green text that types urgent-looking output as fast as anyone mashes the keyboard — and keeps typing during pauses. It is for the movie-shot moment, the over-the-shoulder audience, the friend who needs to believe you are twelve seconds from the mainframe. Every address in the script is a reserved documentation address, and the commands are props, not instructions.',
          'Both gags are bounded on purpose: they change pixels and nothing else. No file is touched, no setting is altered, no process is started, and the only person who can end the show quickly is the one who read the setup page. That is the line between a prank and a problem, and this tool stays on the right side of it.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Starting either prank covers the page with a fixed overlay and asks the browser for full screen, right after your starting click — which is why it works: the request comes from a gesture. If the browser refuses, the overlay still covers the viewport, so the illusion holds in-tab. Scrolling is locked while a prank is up, and the stage takes focus so the keyboard belongs to the gag.',
          'The update engine is built to look real the whole way through. It opens at a random point between 0 and 30%, advances by 1 to 7 points every 2.5 to 9 seconds, and takes a 15% chance on each step of stalling for 12 to 25 seconds with no movement at all. At 99 it parks for 12 to 20 seconds, then finally reaches 100% and the line changes to \u201CAlmost there\u201D. The rhythm is deliberately irregular — a steady crawl would give the trick away.',
          'The typer streams a pre-baked script — ssh handshakes, an nmap sweep, log tails, a deploy dry-run — one reveal at a time. Each printable keypress uncovers the next 3 to 5 characters, so any mashing looks expert; modifier keys are left alone so browser shortcuts keep working, and after 1.5 seconds of silence the terminal keeps typing on its own at about 30 characters per second. The view pins to the newest output with no scrollbar, because a scrollbar would be a confession.',
        ],
      },
      {
        heading: 'Step by step: start, hand over, exit',
        paragraphs: [
          'Read the amber \u201CHow to get out\u201D card before anything else — it is the only place the exits are written, and it says to memorize them before handing the laptop over. Keyboard: press Esc three times within about 1.5 seconds. Touch: triple-tap the percentage number on the update screen, or the prompt line on the typer, within 0.8 seconds. Bare F requests full screen; one press is enough for the full illusion.',
          'Start the show: press Start the update prank or Start the typer prank, let full screen take over, press F if it did not, and hand the machine over. The prank runs until someone finds the exit or the operator ends it. Nothing asks for a name, a download or a permission on the way in.',
          'The exit is instant and complete: Esc three times in the window, or the triple-tap, drops the overlay, releases full screen if the prank owned it, and resets everything — the next run starts clean from zero, and the setup page is back as it was. Focus returns to the button you originally pressed.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'There are no dials, and that is deliberate: the fake update\u2019s pace is randomized so it cannot look rehearsed, and the typer\u2019s script is fixed so its theater stays harmless. Choosing between the gags is the only decision — the update for the \u201Cmy laptop is stuck\u201D moment, the typer for an audience watching over a shoulder.',
          'The keyboard is shared honestly. Bare F requests full screen and never hijacks Ctrl+F or Cmd+F; the typer ignores modifier combos entirely, so shortcuts keep behaving like shortcuts rather than becoming typed code. Esc is the operator\u2019s key: one press does nothing visible, three in quick succession end the show.',
          'On touch screens there are no keys to press, which is why the exits are taps: three on the percentage number or the prompt line, inside 0.8 seconds. A resting palm does not spring it — only the primary touch counts, so a hand sprawled across the screen is one tap, not three. The targets are the most prominent lines on each prank, easy to find without looking.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Prank screen sites have been around for decades, and the honest ones are rare. The usual sins: an exit that is hidden, broken or an advert; a download disguised as a full version; something left running after the fun. This page takes the opposite stance — the exit is documented, printed once, and works.',
          'Against a static screenshot, the live version wins on believability: the percentage moves, stalls and recovers; the terminal never stops typing. Against an installed gag app, the page wins on cleanup: there is nothing to uninstall because nothing was installed. What it keeps from the classics:',
        ],
        list: [
          'Nothing installs, nothing persists — closing the tab ends the prank completely',
          'The exit is printed on the setup page only, and it always works',
          'Screen readers hear an honest description throughout, so the gag stays visual',
          'The typer\u2019s addresses are reserved documentation IPs — theater, not a real network act',
          'No accounts, no uploads, no history: the tool keeps nothing at all',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Full screen is the one behavior a browser can refuse, and it is the only thing that can go wrong: the prank still covers the tab either way, and the illusion holds until the browser chrome gives the edge away. If the person holding the machine finds Esc once or twice, they see nothing happen — the triple press has to land inside about 1.5 seconds, which is exactly the point.',
          'On touch, the triple-tap must land on the right line — the percentage number on the update screen, the prompt line on the typer — within 0.8 seconds. Taps elsewhere do nothing, which keeps the exit out of accidental reach. Navigating away mid-prank also ends everything and hands full screen back to the browser.',
          'The typer\u2019s input model has edges worth knowing: modifier combos are ignored, and bare F is the fullscreen key, not a typed character. An idle terminal still types on its own, so stopping the show means exiting, not waiting. And the percentage engine cannot be rushed — it stalls on its own schedule, which is what makes it believable.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Nothing installs, nothing is sent, nothing is stored — this tool keeps no settings at all, which makes it the lightest page on the site in one sense: there is nothing to remember and nothing to clean up. Closing the tab ends the prank completely; a fresh visit opens on the setup screen with both gags waiting.',
          'There is no history to clear and no network call to explain: the terminal\u2019s traffic is fiction, the update\u2019s percentage is a timer, and the browser\u2019s address bar never changes. The fullscreen state is released when you leave, mid-prank or not. The only trace of a prank session is the memory of the person you showed it to.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The update screen follows the real thing closely enough to work: the blue field, the spinner, \u201CWorking on updates N% complete\u201D, \u201CDon\u2019t turn off your computer or plug it out\u201D, and the bottom line promising several restarts. At 100% the heading line changes to \u201CAlmost there\u201D — the same beat the real screen plays. The percentage is also the touch exit, which is why it is drawn large.',
          'The typer\u2019s window chrome reads root@sow — bash — 80×24, and the script stays plausible without being real: every host sits on the 192.0.2.x documentation range or a reserved .internal name — addresses RFC 5737 sets aside for examples, never routable. A network engineer will recognize the range; that is fine, because the gag is not aimed at them.',
          'The honest channel runs the whole time: a status line describes which prank is up, states that nothing is installing or being sent, and reads out the exit for anyone using a screen reader. The visual gag is untouched — the status line is invisible, and the overlays carry plain descriptions instead of pretending to be real.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ mini-arcade
  'mini-arcade': {
    lede: [
      'Mini Arcade is Snake and Flappy in one tab — the two classics that never left the browser\u2019s top searches, rebuilt without installs, accounts or ads. Snake steers with arrow keys, WASD, swipes or an on-screen d-pad, at three speeds; Flappy is tap-to-flap pipe dodging whose gap tightens as your score climbs. Both run on a canvas sized to your window, phone or desktop, and both keep a best score in this browser — compared against nobody, synced with nobody. Pick a game, play, press restart: that is the whole loop.',
      'The board pauses itself the moment the tab loses focus, so a sudden meeting or a switching window never costs a run, and it resumes when you come back. While you are choosing, the board quietly plays the picked game behind the menu, so the idle screen is a demo rather than a blank. Nothing is uploaded and nothing is tracked — there is no server to send anything to, which is also why there is no leaderboard, no account and no ad between runs. Once the page is loaded, it runs offline from then on.',
    ],
    sections: [
      {
        heading: 'What Mini Arcade is for',
        paragraphs: [
          'The tool exists for the two-minute break: the gap between builds, the wait on hold, the moment a page is loading somewhere else. Nothing to install, nothing to sign into, no download bigger than the page itself. Pick a game, play until the run ends, press restart — and when the break is over, close the tab and nothing of the session remains except a best score worth beating tomorrow.',
          'Snake is the grid chase: steer the line to food, grow with every bite, and avoid the walls and your own tail. The board is 24×18 cells, and a run that fills every one of them is a win, not a loss — the card says Board filled — perfect run! Three speeds set how many milliseconds each step takes: 160, 110 or 75.',
          'Flappy is the physics toy: gravity pulls, each tap flaps, and pipes arrive every 1.5 seconds. The gap starts at about 30% of the board\u2019s height and tightens as your score climbs, down to a floor near 18% — early points are warm-up, later ones are the actual game. A run ends on a pipe, the ground or the ceiling.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Both games draw on one canvas that maps a fixed 480×360 virtual space onto whatever size the window gives it, with the backing store scaled to the device\u2019s pixel ratio so the picture stays crisp on high-density screens. Snake\u2019s board is a 24×18 grid of 20-pixel cells; Flappy\u2019s world is the same virtual space. Because the physics run in that fixed space, the game plays identically from a phone to a desktop — only the picture scales.',
          'The game loop mutates its own state and only syncs the score and game-over to the page when they actually change — never per frame — which keeps the page responsive while the canvas redraws. Pausing freezes the simulation rather than letting it accumulate, so resuming never produces a physics spike: the run continues exactly where it froze.',
          'While the idle card shows, an attract mode silently self-plays the picked game behind it, using the exact same physics as a real run — the demo is pixel-identical to play, just steered by a small routine good enough to look alive. It keeps no score, writes no bests, and stops on the first tick after Start. Deep links — #game=snake or #game=flappy, plus #speed= with a millisecond value — preselect the pickers without starting a run.',
        ],
      },
      {
        heading: 'Step by step: pick, start, restart',
        paragraphs: [
          'Pick a game from the two cards — Snake, subtitled Grid chases at three speeds, or Flappy, Tap to dodge the pipes. For Snake, choose the speed: the menu reads Slow · 160 ms, Normal · 110 ms and Fast · 75 ms. Press Start. The hint under the board states the controls for the current game before you commit: arrows or WASD steer, swipe works on touch, P pauses.',
          'During the run the HUD carries the score, the best, and Pause and Restart buttons; on touch devices an on-screen d-pad appears for Snake, its buttons sized for the 44-pixel touch target. Swipes steer by dominant axis with a 24-pixel threshold, so small nudges do not fling the snake across the grid. In Flappy, tap, click or press Space to flap.',
          'When a run ends, the card names what happened: Game over — score N · best M, with a tip straight from the collision check — Caught the wall — straighten out earlier, Caught your own tail — steer wider, Hit the pipe — small taps stay level, Dropped below — tap to lift, Flew off the top — ease off the taps. A new best is announced as New best!, and Restart is one press. Filling all 432 cells of the Snake board flips the card to Board filled — perfect run! with Play again.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The speed choice is the real setting, and it is Snake\u2019s alone: 160 ms per step is learning pace, 110 is the default, 75 is the old-arcade sprint. The last game and speed persist in this browser under sow-arcade-settings-v1, and a deep link in the URL hash overrides both without starting a run — handy for sharing a specific setup.',
          'Controls adapt to the device. On a coarse-pointer screen the d-pad appears for Snake, sized for touch; on desktop the keyboard does everything, with P as the pause key alongside the Pause button. Flappy needs one input — tap, click or Space — so its settings are, honestly, nothing.',
          'Best scores are per game, stored as sow-arcade-snake-best and sow-arcade-flappy-best, and only written when a run beats them. Clear best resets the current game\u2019s trophy to zero; the button only appears once a best exists. Nothing else is configurable, which keeps the gap between you and playing at zero.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Against app-store time-killers, the arcade wins on friction: nothing to install, no notifications to grant, nothing left on the device after the tab closes. Against game portals, it wins on quiet: no ad between runs, no interstitial, no account — because there is no server at all, there is nothing to monetize the player with.',
          'Against a leaderboarded online version, it wins on privacy and loses on bragging: your best is yours, compared with nobody, and the trade is deliberate. The board\u2019s working features:',
        ],
        list: [
          'Two games that load in a second and run offline once loaded',
          'Restart in one press — no ads, no interstitials, no account between runs',
          'Auto-pause the moment the tab hides, so nothing dies while you are away',
          'Best scores kept on the device, reset only when you clear them',
          'Deep links pin a game and speed, so a shared URL opens the same setup',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Best scores depend on storage: where a browser blocks it — private windows sometimes do — the best simply lives for the session and returns to zero on reload. The code treats that as fine rather than fatal, and so should you. Clearing site data resets bests and preferences together.',
          'Pause behavior has two paths worth knowing: a manual pause stays paused until you resume it, while an automatic pause — tab hidden or window unfocused — resumes when you come back. If a run seems frozen, it is paused: press P or the Pause button, and the run continues where it froze.',
          'Small hardware truths: the d-pad only appears on devices with a coarse pointer, so it will not crowd a desktop; the swipe threshold is 24 pixels, so register the gesture with a real swipe; and Flappy\u2019s difficulty curve is fixed — the gap floor sits near 18% of the board, so past a certain score every pipe is the same hard width.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Both games are local canvas loops: no leaderboard because there is no server, no uploads because there is nothing to upload to, nothing tracked because there is nobody tracking. The page runs offline once loaded, and the network tab stays quiet for the whole session — the loop, the canvas and a couple of timers are all that run.',
          'What persists stays in this browser: best scores under sow-arcade-snake-best and sow-arcade-flappy-best, and the last game and speed under sow-arcade-settings-v1. The URL hash is written only when you act — picking a game or speed — never on load. Clear the site\u2019s storage and the arcade forgets you completely; there was never anything else to forget.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The games are silent by design — no sound exists in the tool, so a death never embarrasses you in an open office. There is nothing to mute, which is the most honest mute switch there is.',
          'One fairness detail: the tail-tip grace rule. The last segment of the snake vacates its cell on the same step the head moves, so chasing your own tail closely is legal — the collision check excludes the tip that is about to move. Most Snake implementations play this way, and now you know why.',
          'Rendering details: the canvas backing store is sized with the device pixel ratio, so lines stay crisp on high-density screens; the virtual 480×360 space keeps a 4:3 board; and the attract-mode demo runs the same code path as real play, so what you watch behind the menu is the game you are about to start, not a mock-up.',
        ],
      },
    ],
  },

  // ------------------------------------------------- duplicate-file-finder
  'duplicate-file-finder': {
    lede: [
      'Duplicate File Finder finds true duplicates by content, not by name: files are grouped by exact size first, then the size-matched candidates are hashed with SHA-256 right here through the Web Crypto API, so a renamed copy fools nothing. Groups sort by wasted bytes so the largest recoverable space sits on top, a summary states exactly how much can be freed, and every finding exports to CSV with paths, sizes and hashes for the actual cleanup. Three comparison modes cover the cases where hashing is overkill. A scan of thousands of files stays interactive because the cheap check runs first.',
      'The tool is honest about where its job ends: browsers cannot delete files, so nothing is removed automatically. The review marks copies, the removal CSV is the checklist, and the deleting happens in your own file manager. Nothing is uploaded — file contents never leave this device — and the design keeps it that way: files whose size matches nothing are never even read, let alone sent anywhere. That order of operations — size first, hash only what could match — is the difference between a scan that takes a minute and one that grinds.',
    ],
    sections: [
      {
        heading: 'What Duplicate File Finder is for',
        paragraphs: [
          'The jobs are the ones every long-lived computer accumulates: a Downloads folder with three copies of the same installer, photo exports that duplicated themselves, a sync tool that left originals and copies side by side, an external drive copied twice. Name-based finders miss the renamed copies and flag the coincidental ones; content decides here, so neither happens.',
          'The comparison modes map to how sure you need to be. Content hash is the exact answer: identical SHA-256 digests mean identical bytes. Name + size and Size only are the fast metadata answers — no file is read — useful for a quick pass or a folder where names are trustworthy and the question is rough.',
          'It runs where dedupe suites cannot be installed: a work laptop, a borrowed machine, a browser pointed at a mounted drive. And it ends where a browser must end: at a list, with the deletion left to you and your file manager. That ending is a limit, stated everywhere the results appear, not a hidden catch.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Pass one is the cheap pass: every file is bucketed by its exact byte size, which requires no reads at all. A size shared by nobody cannot hold duplicates, so singleton sizes are skipped without ever being opened — the readout after the scan says exactly that: files with a unique size were skipped without hashing. What remains are the candidate groups.',
          'Pass two does the reading. Each candidate is hashed with SHA-256 through crypto.subtle — the browser\u2019s native crypto — with one file\u2019s bytes in memory at a time. Files up to 256 MB get a true whole-file digest. Anything larger gets an honest fast hash: a digest of its first 16 MB plus its last 16 MB plus its length, and those groups carry a visible fast hash badge, because that key is a strong hint, not proof. The progress readout names the file being hashed and ticks once per finished digest.',
          'The metadata modes skip pass two entirely: Name + size buckets files by name-and-size, Size only by size, and neither reads a byte — the readout states that no file was read or hashed. They finish instantly and answer the quick question; the content mode answers the real one.',
        ],
      },
      {
        heading: 'Step by step: options, scan, review',
        paragraphs: [
          'Set the three options above the drop zone: Compare by (Content hash (exact), Name + size (no hashing), Size only (no hashing)), Min size (KB) to skip the thumbnail-class files, and Include subfolders to decide whether a picked folder means the whole tree or just its top level. Then drop files onto the zone — or choose a folder, which is the only way browsers can enumerate a folder: dropped folders cannot be opened.',
          'While it runs, the header shows the selection — file count and total size — and the progress line reads hashing N / M files with the current path underneath and a bar to match. Cancel stops between digests; the partial result lands with an honest stopped-early line rather than a fake completion. Start over clears everything for the next scan.',
          'Results open as groups: a header per group with the file count, the size of each copy and the wasted bytes, and a checklist of paths beneath. Keep first of each marks every copy beyond the first in one click; the tool refuses to mark a whole group, so the last unmarked file in a group cannot be ticked. Download removal list (CSV) hands the marked copies to your file manager as marked-for-removal.csv; Download list (CSV) exports everything as duplicate-files.csv.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Compare by is the choice that matters. Content hash is exact and costs reads; Name + size is instant and catches renamed-but-same-size files while missing renamed-different-size ones; Size only is the broadest and loosest — same size, no other evidence. Start with content unless the folder is huge and the question is rough.',
          'Min size exists because duplicates under a few kilobytes are rarely worth the review: set 1024 and every smaller file is excluded before grouping, with the count reported — N files excluded by the current options — so nothing vanishes silently. The floor applies before any grouping, so it speeds up every mode.',
          'Include subfolders decides the scope of a folder scan: on, the tree is walked; off, only the top level is compared. The choice, the mode and the minimum size persist in this browser as sow-dupfinder-settings-v1; file paths are shown in the results but never stored anywhere.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Stated plainly, here is where it earns its place:',
          'The trade against desktop dedupe apps is real, and worth naming: they can delete in place, watch folders over time, and hash with native speed. This page trades those abilities for zero install and zero upload, which on a borrowed or locked-down machine — or with files that must not leave the device — is the trade worth making.',
          'The trade against eyeballing filenames is not a trade at all: names lie in both directions, matching files that differ and hiding copies that do not. The hash is the arbiter here, which is the entire point of the tool.',
        ],
        list: [
          'No install, no admin rights: it runs on locked-down machines where dedupe suites cannot',
          'No upload: contents are hashed in this browser and never leave the device',
          'Content, not names: renamed copies match, coincidental names do not',
          'Sorted by recoverable bytes: the space you can free sits at the top of the list',
          'An honest ending: a browser cannot delete files, so the CSV is the hand-off instead of a pretend button',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The hard cap is 5,000 files: a selection over it is refused with the exact numbers — this selection holds N files, the limit here is 5,000, pick fewer files or scan smaller folders at a time. The cap keeps the tab responsive, since every path and digest lives in this page\u2019s memory until you start over.',
          'Two environmental failures are handled with instructions rather than silence. Web Crypto needs a secure context: on an insecure origin the scan refuses and says to open the page over HTTPS or localhost. And dropped folders cannot be enumerated by browsers — folder scans need the Choose a folder button, which the drop zone\u2019s hint states before you try.',
          'The fast hash deserves its caution: over 256 MB, two files that differ only in the middle could share a head-and-tail digest, which is why those groups are badged and the note under them says a strong hint, not a full-content guarantee. If a scan is cancelled, the confirmed groups stand and the remainder is declared never compared.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Hashing happens in this browser: file contents never leave the device, and nothing about the scan is written anywhere — not the paths, not the hashes, not the group list. The results exist in the tab until you start over or close it; the download buttons produce files on your disk, not copies on a server.',
          'The only thing that persists is your scan options — comparison mode, minimum size, subfolder scope — saved in this browser as sow-dupfinder-settings-v1 so the next scan starts where the last left off. File paths are shown in the results but never stored; closing the tab drops everything except those three options.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The byte math is plain: wasted bytes count every copy beyond the first in each group, and the headline multiplies each group\u2019s size by its spare copies. The review summary repeats the same math for what you have marked — N files marked for removal, about X reclaimable — computed from the actual ticks, not estimates.',
          'Sorting is by recoverable bytes, descending: the group that frees the most space is always the first thing you see. Within the honest limits of the fast-hash badge, the list is safe to work through top-down. Both CSVs carry the same three columns: path, size, hash.',
          'The no-match cases are told apart instead of lumped: no two files share a size, so nothing needed hashing; or every size-matched file hashed to a different value; or, in the metadata modes, every entry was unique by name and size. Each message says which, so an empty result is information, not a shrug.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------- markdown-table
  'markdown-table': {
    lede: [
      'Markdown Table Tool moves tables between the two shapes people actually juggle: a markdown pipe table pasted in exports as CSV, TSV, JSON or an HTML table, and CSV or JSON pasted in comes back as an aligned markdown table. The direction is auto-detected and stated on screen rather than guessed, and the rendered preview is built from the same parsed rows the exports use — what you see is exactly what leaves. Paste, check the detected direction, copy or download: that is the whole loop. Both directions honor the toggles that decide what a header means and how cells are cleaned.',
      'It is a converter, not a spreadsheet: no cell editing, no formulas, and no upload — all parsing happens in this tab. The pipe reader honors \\| escapes and folds <br> back into real newlines; the CSV reader speaks proper RFC 4180, quoted fields, doubled quotes, embedded commas and newlines included; and the markdown generator escapes pipes, folds newlines to <br> and carries per-column alignment colons so the table it builds renders the way renderers expect. A 2 MB input cap keeps the tab responsive, and the refusal says so honestly.',
    ],
    sections: [
      {
        heading: 'What the Markdown Table tool is for',
        paragraphs: [
          'The classic direction is documentation outward: a table written for a README needs to become a spreadsheet row-set for a report, a CSV for a script, or JSON for a test fixture. The reverse is just as common: a CSV from an export, or a JSON array from an API response, needs to be a markdown table in an issue, a doc or a pull request description.',
          'The tool refuses to guess quietly. Whatever you paste, the Detected: line names the direction — markdown table in → exports out, CSV in → markdown out, JSON in → markdown out — and when nothing matches, it says it could not detect the shape instead of producing a wrong table.',
          'It runs entirely in the tab, which makes it the tool for tables that should not be uploaded: customer rows, internal metrics, anything already under NDA. There is no account, no server round-trip and no paste-size negotiation — the table goes from your clipboard to the parser and back.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Detection is rule-based: rows that start and end with a pipe plus a --- separator row mean markdown; input starting with [ or { means JSON; a comma means CSV; anything else is declared undetectable. The rules are printed under the input, so a paste that fails detection tells you what it was looking for.',
          'The markdown side is a real pipe-table reader: cells split on pipes with \\| escapes honored, the --- row marking the header, <br> in cells unfolded to real newlines, and ragged rows padded to the widest row so nothing is dropped. With the header row off, columns are named column_1, column_2 and so on in every export.',
          'The CSV side is a compact RFC 4180 reader — quoted fields, doubled quotes, commas and newlines inside quotes, CRLF line endings, a leading byte-order mark stripped — so exported spreadsheets round-trip correctly. The JSON side accepts an array of objects or a single object, collects keys in first-seen order, stringifies nested values into cells, and leaves missing or null fields empty. Parse errors surface as messages, not as silently mangled rows.',
        ],
      },
      {
        heading: 'Step by step: paste, check, export',
        paragraphs: [
          'Paste into the textarea — or use the paste button, or press Try a sample to load a small Item, Qty and Price table and watch the machinery work. The Detected: line appears with the direction; the stats line counts the data rows and columns; errors, when there are any, show underneath the input in plain words.',
          'The options row adapts to the direction. Markdown in: an Export as menu with CSV, TSV, JSON and HTML table. CSV or JSON in: a Column alignment menu, plus per-column alignment selects under the output. Trim cells and Header row toggles apply to both directions and re-parse as you flip them.',
          'The output panel names itself Export or Markdown table and offers Copy — which flips to Copied for a moment — and Download with the right extension: .csv, .tsv, .json, .html or .md. Below it, a rendered preview with row numbers and a sticky header shows the first 50 rows and says that the exports carry all of them.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Export as is a four-way choice with real differences: CSV for spreadsheets and scripts, TSV for tools that prefer tabs, JSON as an array of objects keyed by the headers, HTML as a complete <table> with the header row in a thead when the toggle is on. The CSV download carries a byte-order mark so spreadsheet apps open it with the encoding intact.',
          'Trim cells strips whitespace around every cell in both directions; Header row decides whether the first row is data or names. With the header off, exports gain generated column_1-style names and the JSON export becomes an array of arrays — the shape programs often prefer.',
          'Alignment is written into the markdown separator row the way renderers read it: None as ---, Left as :---, Center as :---:, Right as ---:. The global choice applies everywhere; per-column selects override it for the first 12 columns, and columns beyond 12 follow the global choice, stated on the page.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Against a spreadsheet application, the tool wins on the round-trip: paste, copy, done — no app to open, no save-as dance, no upload of a file that came from somewhere confidential. Against online converter sites, it wins on the same privacy ground plus candor: the detected direction is stated, and the preview comes from the same rows as the export.',
          'The trade is stated as plainly: this is a converter, not an editor. Fix the source and re-paste, or take the output into a spreadsheet for heavy edits. For moving a table between shapes — the job in the name — it is the shorter path. Where it holds up:',
        ],
        list: [
          'No upload, no account: parsing happens in this tab, even offline',
          'Detection is stated, not guessed — and it refuses honestly when unsure',
          'RFC 4180 CSV in, correctly escaped markdown out, both directions',
          'The preview is built from the same parsed rows as the exports',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The input cap is 2 MB, and crossing it refuses the parse with the reason: parsing that much in one browser tab would stall the page — trim it first. Under the cap, large tables parse in full but the preview shows only the first 50 rows, with the exports carrying everything.',
          'Detection failures say what they need: markdown requires rows that start and end with a pipe plus a --- separator row, and a pipe table without one is refused with No --- separator row found between pipe rows. Input that matches no shape gets the could-not-detect message listing the three accepted forms.',
          'JSON has its own refusals: it must be an array of objects or a single object — scalars have no columns; every element must be an object — primitives and arrays cannot be table rows; and a broken document shows the engine\u2019s own error message verbatim rather than a generic shrug.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Parsing and generation run in this tab — the page states there is no upload code on it at all, and it works offline once loaded. Your table goes to the parser, the renderer and the clipboard or download; that is the complete journey. Nothing watches, nothing logs, nothing phones home.',
          'What persists is the panel, not the data: export format, trim, header row and alignment choices are saved in this browser as sow-markdowntable-settings-v1. The table itself is never stored — close the tab and it is gone, which for a lot of real-world tables is exactly what you want.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The preview is capped at 50 rows, with a note saying the exports carry all of them — a display cap, not a data one. The output box itself is scrollable and keyboard-focusable, so a wide table can be read in place without copying it first.',
          'Values that arrive as objects or arrays inside JSON become JSON-stringified cells — a nested object lands in one cell as its JSON text — and null or missing keys become empty cells. HTML output escapes &, < and > in every cell, so table content cannot turn into markup.',
          'The markdown generator pads every column to its widest cell, so the table it emits is readable as plain text, not just correct — and the generated separator row\u2019s colons are what editors and renderers read to align the columns they display.',
        ],
      },
    ],
  },
}
