// The English dictionary — the source of truth. Every unit here is the
// product copy already shipped in the components; the strings were lifted
// verbatim (typographic apostrophes included, per the tokens.css copy rule)
// so switching the source of truth changes nothing visually in English.
// Hindi (hi.ts) is machine-drafted and pending human review; the disclosure
// strings below are what keeps that honest.

import type { Dict } from '@/lib/i18n/types'

export const en: Dict = {
  chrome: {
    header: {
      categories: 'Categories',
      categoriesAria: 'Browse tool categories, opens on hover',
      sessions: 'My Sessions',
      sessionsAria: 'My Sessions: your recent sessions, opens on hover',
      help: 'Help Center',
      helpAria: 'Help Center: help and answers, opens on hover',
      quickActions: 'Quick actions',
      quickActionsAria: 'Open quick actions (Command palette)',
      searchAction: 'Search',
      searchActionAria: 'Search the tools (Command palette)',
      installApp: 'Install app',
      requestTool: 'Request a tool',
      openMenu: 'Open menu',
      menuTitle: 'Menu',
      menuDescriptionBefore: 'Every page on ShareOnWeb, one panel. Press',
      menuDescriptionAfter: 'to close.',
      menuBrowse: 'Browse',
      menuThemes: 'Categories',
      menuProduct: 'Product',
      menuTrust: 'Trust & info',
      menuActions: 'Actions',
      menuLegal: 'Legal',
      menuOpenSource: 'Open source',
      iHaveACode: 'I have a code',
      installAsApp: 'Install as an app',
      allTools: (n) => `All ${n} tools`,
      allThemes: (n) => `All ${n} categories`,
      allThemesDesc: 'every category on one page, sorted by the job',
      categoriesPanelNote: (tools, themes) =>
        `${tools} tools, in ${themes} categories: each category has its own page`,
      toolWord: (n) => (n === 1 ? 'tool' : 'tools'),
      sessionsPanelNote: 'Latest on this device: sessions live 24 h',
      sessionsEmpty:
        'No sessions yet. Start one from any live tool: files, screens and calls move between devices with a six-character code.',
      rejoining: 'rejoining…',
      moreSessions: 'More sessions',
      moreRemaining: (n) => `${n} more`,
      remainingAll: 'all',
      helpPanelNote: 'Help, by kind',
      helpGuide: 'How to use: the guide',
      helpBlog: 'Blog & explainers',
      helpRequest: 'Request a tool or feature',
      helpContact: 'Contact me',
      helpStatus: 'Status of the services',
      helpAccessibility: 'Accessibility & keyboard',
      helpSecurity: 'Security & privacy',
      installToast: 'ShareOnWeb was installed. Find it on your home screen.',
      rejoinErrorToast:
        'Could not rejoin. That session may have expired. Sessions live 24 h.',
      menuGithubRepo: 'This project on GitHub',
      menuGithubProfile: 'My GitHub profile',
    },
    footer: {
      sessionLife:
        'A session exists when you open it; when it ends or expires, everything inside it is discarded.',
      haveCode: 'Have a code? Join a session',
      installAsApp: 'Install as an app',
      exploreTitle: 'Explore',
      navExploreAria: 'Footer, explore',
      discoverTools: 'Discover tools',
      mySessions: 'My Sessions',
      helpCenter: 'Help Center',
      pagesTitle: 'Pages',
      navPagesAria: 'Footer, pages',
      shortcuts: 'Keyboard shortcuts',
      sectionsTitle: 'Sections',
      navSectionsAria: 'Categories',
      allThemes: (n) => `All ${n} categories`,
      copyright: (year) =>
        `© ${year} Harsh Vardhan. ShareOnWeb works device to device. Nothing shared outlives its session.`,
      source: 'Source',
      sourceAria: 'ShareOnWeb on GitHub',
      profile: 'Profile',
      profileAria: 'My GitHub profile',
      pages: {
        about: 'About',
        howToUse: 'How to use',
        blog: 'Blog',
        changelog: 'Changelog',
        roadmap: 'Roadmap',
        pricing: 'Pricing',
        rate: 'Rate ShareOnWeb',
        requestTool: 'Request a tool',
        contact: 'Contact',
        security: 'Security',
        accessibility: 'Accessibility',
        status: 'Status',
        pressKit: 'Press kit',
        sitemap: 'Sitemap',
        searchVisibility: 'How this site ranks in search',
        toolsDirectory: 'All tools A to Z',
        searchTools: 'Search the tools',
        privacy: 'Privacy',
        terms: 'Terms',
        links: 'My links elsewhere',
      },
      languageToggleLabel: 'हिंदी',
      languageToggleAria: 'Switch the interface language to Hindi',
      disclosure:
        'Hindi is machine-drafted and pending human review. The English text is authoritative.',
    },
  },
  home: {
    // The owner's exact heading and subheading (R29). META-1: every visible
    // count stays LIVE — the hero's focal stat (focalCountLabel beside the
    // LIVE_TOOL_COUNT numeral, discover-view.tsx) is the one place the number
    // appears; the subline deliberately does not repeat it. Only the SEO meta
    // description (SITE_DESCRIPTION) carries the hardcoded 300+ claim.
    // 2026-12 language pass: the R29 heading gained its missing article and
    // the subline stopped echoing "your browser" right after the headline
    // said it (the build promise now lives in the headline alone).
    heroTitle: 'Free tools that work in your browser',
    subline:
      'I built each one myself: PDF, image, video, audio, file sharing, calculators and developer utilities. No account needed anywhere.',
    searchPlaceholder: 'Search the tools',
    searchAria: 'Find a tool by describing what you want to do',
    searchButton: 'Search',
    popularLabel: 'Popular:',
    haveCode: 'Have a session code? Join it here.',
    scanQrCta: 'Scan a QR code',
    checkingCode: 'Checking the code…',
    joinErrorFormat:
      'Enter the 6-character code your host shared. It starts with a number, like 7K2-T29.',
    joinErrorFallback: 'Could not join, please try again.',
    headingPinned: 'Pinned tools',
    pinnedNote: 'the tools you starred',
    headingRecent: 'Recently used',
    // The device-only claim lives once, in the FAQ answer ("Where does my
    // content go?") — the strip notes stay short mentions, not restatements.
    recentNote: 'what you opened last',
    headingTools: 'The tools',
    toolsNote: 'Free, no account anywhere.',
    headingQuick: 'Got two minutes?',
    quickNote: 'Quick tools for a quick gap. Open, use, close.',
    headingFaq: 'What people ask me before their first run',
    // The focal hero stat (visual hierarchy pass): the label sits beside the
    // giant live count — the number is the largest thing on the page, this
    // line is its quiet caption, and it is the only place the hero states
    // the count.
    focalCountLabel: 'free tools in my catalog',
    // Empty states (first visit): say what lands here in the first person,
    // offer exactly one next step. The strip rows are server-rendered now,
    // so a fresh visit reads them instead of finding dead space.
    pinnedEmpty: 'The tools you star will wait here.',
    recentEmpty: 'Tools you open will show up here.',
    browseCatalog: 'Browse the tools',
    // The category rail's one disclosure: the rail leads with the first
    // seven categories and this chip offers the long tail (the count is the
    // tail size), collapsing back to fewer when open.
    moreCategories: (n) => `+${n} more`,
    fewerCategories: 'Fewer categories',
    // The catalog's return-to-all chip, the planned-tool badge and the
    // suggestion panel's keyboard hint (formerly hardcoded in
    // discover-view.tsx — T-3 i18n pass, no behavior change).
    allToolsChip: 'All tools',
    plannedBadge: 'Planned',
    suggestionKeysHint: '↑↓ navigate, ↵ open, esc close',
    // The catalog grid at catalog scale (1,534 cards on one page was the
    // landing-page debt): "all" shows the first eight of each shelf, and this
    // link hands the rest to the theme page that lists the whole shelf.
    seeAllTheme: (n, theme) => `See all ${n} ${theme} tools`,
    // The directory handoff: every tool keeps a real URL, and /tools lists
    // them all without the hub's weight.
    directoryCta: (n) => `Browse all ${n} tools in the directory`,
    toolsTitle: 'The tool directory',
    toolsIntro:
      'Every tool on one page, grouped by shelf, each at its own real URL. The fastest way in is still the search box above, but nothing hides from this list.',
    toolsSearchHint: 'Looking for something specific? Search the tools instead.',
  },
  privacy: {
    eyebrow: 'Privacy',
    title: 'Privacy policy',
    description:
      'Last updated 2026-12-10. This policy is written to be checkable: it states exactly what data exists and where, in plain sentences, and the source code that backs every claim is public.',
    tocTitle: 'On this page',
    introP1:
      'This policy covers the ShareOnWeb website, its instant tools, and its live sessions joined by a six-character code. It is published by me, Harsh Vardhan, who runs the service solo from India. There is no data team and no data operation, because there is barely any data; that is a design decision, not an accident, and this page describes the design.',
    introP2Before: 'The full source code is public at ',
    introP2Mid:
      ', including the relay service that handles live sessions. That matters for a privacy policy: instead of trusting a summary, you can compare every claim here against what the code actually does. Section 2 gives the short version; the rest of the page is the detail behind it. These pages are companions to the ',
    introP2After: '.',
    termsLink: 'terms of use',
    s2p1:
      'For the instant tools, almost everything happens in your browser, so your files and text never leave your device. The handful of server-assisted exceptions, the nine AI gateway tools and the link previewer, send one request to a provider or to the ShareOnWeb server and store nothing; each says so on its own page before you run anything.',
    s2p2:
      'For live sessions, a relay server holds session state (the code, the participants, the shared content of the session) for the life of the session, at most 24 hours, and then deletes it.',
    s2p3:
      'Your browser keeps a handful of preferences and drafts on your own device until you clear them. There are no accounts, no analytics, no ads, no trackers, and no cookies set by the app. If you read only this section, you have the policy; the rest is evidence.',
    noteWhileReviewing:
      'Sections below remain in English while the Hindi translation is reviewed. The English text is authoritative.',
    sections: {
      p1: 'Introduction and scope',
      p2: 'The short version',
      p3: 'What is not collected',
      p4: 'What never leaves your device',
      p5: 'What exists on a server during live sessions',
      p6: 'Storage on your device',
      p7: 'Service worker and offline cache',
      p8: 'Third-party touchpoints',
      p9: 'Data retention',
      p10: 'Your rights and choices',
      p11: 'Children',
      p12: 'Security',
      p13: 'International transfers',
      p14: 'Changes to this policy',
      p15: 'Contact',
    },
  },
}
