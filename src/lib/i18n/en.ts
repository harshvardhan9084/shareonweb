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
      categoriesAria: 'Browse tool categories — opens on hover',
      sessions: 'My Sessions',
      sessionsAria: 'My Sessions — your recent sessions, opens on hover',
      help: 'Help Center',
      helpAria: 'Help Center — help and answers, opens on hover',
      quickActions: 'Quick actions',
      quickActionsAria: 'Open quick actions (Command palette)',
      installApp: 'Install app',
      requestTool: 'Request a tool',
      openMenu: 'Open menu',
      menuTitle: 'Menu',
      menuDescriptionBefore: 'Every page on ShareOnWeb, one panel. Press',
      menuDescriptionAfter: 'to close.',
      menuBrowse: 'Browse',
      menuThemes: 'Themes',
      menuProduct: 'Product',
      menuTrust: 'Trust & info',
      menuActions: 'Actions',
      menuLegal: 'Legal',
      menuOpenSource: 'Open source',
      iHaveACode: 'I have a code',
      installAsApp: 'Install as an app',
      allTools: (n) => `All ${n} tools`,
      allThemes: (n) => `All ${n} themes`,
      allThemesDesc: 'every theme on one page, sorted by the job',
      categoriesPanelNote: (tools, themes) =>
        `${tools} tools, in ${themes} working themes — each theme has its own page`,
      toolWord: (n) => (n === 1 ? 'tool' : 'tools'),
      sessionsPanelNote: 'Latest on this device — sessions live 24 h',
      sessionsEmpty:
        'No sessions yet. Start one from any live tool — files, screens and calls move between devices with a six-character code.',
      rejoining: 'rejoining…',
      moreSessions: 'More sessions',
      moreRemaining: (n) => `${n} more`,
      remainingAll: 'all',
      helpPanelNote: 'Help, by kind',
      helpGuide: 'How to use — the guide',
      helpBlog: 'Blog & explainers',
      helpRequest: 'Request a tool or feature',
      helpContact: 'Contact me',
      helpStatus: 'Status of the services',
      helpAccessibility: 'Accessibility & keyboard',
      helpSecurity: 'Security & privacy',
      installToast: 'ShareOnWeb was installed. Find it on your home screen.',
      rejoinErrorToast:
        'Could not rejoin — that session may have expired. Sessions live 24 h.',
      menuGithubRepo: 'This project on GitHub',
      menuGithubProfile: 'My GitHub profile',
    },
    footer: {
      sessionLife:
        'A session exists when you open it; when it ends or expires, everything inside it is discarded.',
      haveCode: 'Have a code? Join a session',
      installAsApp: 'Install as an app',
      exploreTitle: 'Explore',
      navExploreAria: 'Footer — explore',
      discoverTools: 'Discover tools',
      mySessions: 'My Sessions',
      helpCenter: 'Help Center',
      pagesTitle: 'Pages',
      navPagesAria: 'Footer — pages',
      shortcuts: 'Keyboard shortcuts',
      sectionsTitle: 'Sections',
      navSectionsAria: 'Categories',
      allThemes: (n) => `All ${n} themes`,
      copyright: (year) =>
        `© ${year} Harsh Vardhan. ShareOnWeb works device to device — nothing you share is stored beyond the life of its session.`,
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
        rate: 'Rate',
        requestTool: 'Request a tool',
        contact: 'Contact',
        security: 'Security',
        accessibility: 'Accessibility',
        status: 'Status',
        pressKit: 'Press kit',
        sitemap: 'Sitemap',
        searchVisibility: 'Search visibility',
        privacy: 'Privacy',
        terms: 'Terms',
        links: 'Links',
      },
      languageToggleLabel: 'हिंदी',
      languageToggleAria: 'Switch the interface language to Hindi',
      disclosure:
        'Hindi is machine-drafted and pending human review — the English text is authoritative.',
    },
  },
  home: {
    heroBadge: 'No sign-up · nothing to install',
    heroTitleBefore: 'Click a tool.',
    heroTitleAfter: 'It just runs.',
    subline:
      'Zip, convert, compress, hash: today’s task happens in this tab, and your files stay on your device. When the task needs two devices, a six-character code puts them in the same room.',
    searchPlaceholder: 'Search the tools',
    searchAria: 'Find a tool by describing what you want to do',
    searchButton: 'Search',
    popularLabel: 'Popular:',
    haveCode: 'Have a code?',
    orScanQr: 'or scan a QR',
    checkingCode: 'Checking the code…',
    joinErrorFormat:
      'Enter the 6-character code your host shared — it starts with a number, like 7K2-T29.',
    joinErrorFallback: 'Could not join, please try again.',
    demoLabel: 'A Drop session, mid-transfer',
    demoDeviceA: 'This phone',
    demoDeviceB: 'Your laptop',
    demoFile: 'photos-041.zip',
    demoFileSize: '24 MB',
    demoCaption:
      'Yours will look like this: a code of your own, a room only your devices share, and files that move straight between them.',
    demoCta: 'Open Drop',
    headingStance: 'Everything here runs on your device',
    stanceP1:
      'The instant tools are self-contained pages. Compress an image, zip a folder, hash a file, format some JSON: the page reads your file, your own processor does the work, and the result comes back as a download. Nothing uploads. The few tools that make one stop at a server, like the AI helpers, say so on their page before you run anything.',
    stanceP2:
      'The session tools do the one thing a single browser can’t: connect two. Open Drop, give your phone and your laptop the same six characters, and files move straight between them. A room lasts at most a day, then it’s gone for good; there is no archive to check, because nothing was kept.',
    headingSteps: 'Three steps, every live session',
    steps: [
      {
        title: 'Open a tool',
        body: 'One click creates a session and its code. Nothing to configure.',
      },
      {
        title: 'Share the code',
        body: 'The link, the QR or the six characters bring anyone in. No account on their side either.',
      },
      {
        title: 'Leave, and it’s gone',
        body: 'Text, files and boards live inside the session only, and expire with it.',
      },
    ],
    headingTools: 'The tools',
    toolsNote: 'Free, no account anywhere.',
    headingQuick: 'Got two minutes?',
    quickNote: 'Quick tools for a quick gap. Open, use, close.',
    headingPrivacy: 'Privacy, in one line',
    privacyLine:
      'Your files are processed on your device, sessions leave nothing behind when they end, and no account or ad exists anywhere on the site.',
    privacyLinkText: 'Read the full policy.',
    headingFaq: 'Questions first-time visitors ask',
    headingStart: 'Start with what you need right now.',
    startBody:
      'One click opens a working session and its code. Hand it to anyone and they join from their browser, no account, no install.',
    browseAll: 'Browse the catalog',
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
      'For the instant tools, almost everything happens in your browser, so your files and text never leave your device. The handful of server-assisted exceptions — the nine AI gateway tools and the link previewer — send one request to a provider or to the ShareOnWeb server and store nothing; each says so on its own page before you run anything.',
    s2p2:
      'For live sessions, a relay server holds session state (the code, the participants, the shared content of the session) for the life of the session, at most 24 hours, and then deletes it.',
    s2p3:
      'Your browser keeps a handful of preferences and drafts on your own device until you clear them. There are no accounts, no analytics, no ads, no trackers, and no cookies set by the app. If you read only this section, you have the policy; the rest is evidence.',
    noteWhileReviewing:
      'Sections below remain in English while the Hindi translation is reviewed — the English text is authoritative.',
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
