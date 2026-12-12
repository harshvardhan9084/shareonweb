// The i18n dictionary type (Q4 i18n start — docs/vision-1-year.md: "the
// interface and the privacy sentences — honest translation reviewed, never
// machine-published alone"). One typed object per surface: `chrome` (header
// + footer), `home` (Discover) and `privacy`. TypeScript enforces
// completeness across languages — a dictionary missing a unit, or carrying a
// unit with the wrong shape, fails to compile — so a translated surface can
// never silently fall back mid-sentence.
//
// Function-valued units are deliberate and typed: they carry interpolated
// counts and sentences whose word order moves in another language. There is
// no string-concatenation translation anywhere; every unit is a whole
// sentence or a typed function returning one.

/** Keys of the 15 numbered privacy-policy sections (ids never move). */
export type PrivacySectionKey =
  | 'p1'
  | 'p2'
  | 'p3'
  | 'p4'
  | 'p5'
  | 'p6'
  | 'p7'
  | 'p8'
  | 'p9'
  | 'p10'
  | 'p11'
  | 'p12'
  | 'p13'
  | 'p14'
  | 'p15'

export type Dict = {
  chrome: {
    header: {
      categories: string
      categoriesAria: string
      sessions: string
      sessionsAria: string
      help: string
      helpAria: string
      quickActions: string
      quickActionsAria: string
      installApp: string
      requestTool: string
      openMenu: string
      menuTitle: string
      /** The sheet description wraps an inline <kbd>Esc</kbd>; the two halves stay whole sentences in the dictionary. */
      menuDescriptionBefore: string
      menuDescriptionAfter: string
      menuBrowse: string
      menuThemes: string
      menuProduct: string
      menuTrust: string
      menuActions: string
      menuLegal: string
      menuOpenSource: string
      iHaveACode: string
      installAsApp: string
      allTools: (n: number) => string
      allThemes: (n: number) => string
      allThemesDesc: string
      categoriesPanelNote: (tools: number, themes: number) => string
      toolWord: (n: number) => string
      sessionsPanelNote: string
      sessionsEmpty: string
      rejoining: string
      moreSessions: string
      moreRemaining: (n: number) => string
      remainingAll: string
      helpPanelNote: string
      helpGuide: string
      helpBlog: string
      helpRequest: string
      helpContact: string
      helpStatus: string
      helpAccessibility: string
      helpSecurity: string
      installToast: string
      rejoinErrorToast: string
      menuGithubRepo: string
      menuGithubProfile: string
    }
    footer: {
      sessionLife: string
      haveCode: string
      installAsApp: string
      exploreTitle: string
      navExploreAria: string
      discoverTools: string
      mySessions: string
      helpCenter: string
      pagesTitle: string
      navPagesAria: string
      shortcuts: string
      sectionsTitle: string
      navSectionsAria: string
      allThemes: (n: number) => string
      copyright: (year: number) => string
      source: string
      sourceAria: string
      profile: string
      profileAria: string
      /** The 18 flat page labels of the Pages column, keyed — never re-ordered. */
      pages: {
        about: string
        howToUse: string
        blog: string
        changelog: string
        roadmap: string
        pricing: string
        rate: string
        requestTool: string
        contact: string
        security: string
        accessibility: string
        status: string
        pressKit: string
        sitemap: string
        searchVisibility: string
        privacy: string
        terms: string
        links: string
      }
      /** The language toggle shows the TARGET language in its own script (standard switcher pattern). */
      languageToggleLabel: string
      languageToggleAria: string
      /** The honest translation-status disclosure — the spine rule: never machine-published silently. */
      disclosure: string
    }
  }
  home: {
    /** The truth badge: trust markers only, the tool count is not repeated here. */
    heroBadge: string
    /** The h1 wraps its second clause in a nowrap span; both halves live here. */
    heroTitleBefore: string
    heroTitleAfter: string
    /** One paragraph, two sentences: what happens in this tab, then the rooms. */
    subline: string
    searchPlaceholder: string
    searchAria: string
    searchButton: string
    popularLabel: string
    haveCode: string
    orScanQr: string
    checkingCode: string
    joinErrorFormat: string
    joinErrorFallback: string
    /** The hero demo card: an honest illustration of a Drop session mid-transfer. */
    demoLabel: string
    demoDeviceA: string
    demoDeviceB: string
    demoFile: string
    demoFileSize: string
    demoCaption: string
    demoCta: string
    /** The stance section: what runs on the device, what the rooms do. */
    headingStance: string
    stanceP1: string
    stanceP2: string
    headingSteps: string
    steps: Array<{ title: string; body: string }>
    headingTools: string
    /** The directory side note; the count lives in the All-tools chip alone. */
    toolsNote: string
    headingQuick: string
    quickNote: string
    headingPrivacy: string
    /** One confident sentence, no bullet hedges; the policy link follows it. */
    privacyLine: string
    privacyLinkText: string
    headingFaq: string
    headingStart: string
    startBody: string
    browseAll: string
  }
  privacy: {
    eyebrow: string
    title: string
    description: string
    tocTitle: string
    introP1: string
    /** The second intro paragraph wraps two anchors; the segments stay whole clauses. */
    introP2Before: string
    introP2Mid: string
    introP2After: string
    termsLink: string
    s2p1: string
    s2p2: string
    s2p3: string
    /** Shown only while `lang === 'hi'`: the deep sections have not been human-reviewed. */
    noteWhileReviewing: string
    /** Labels of the 15 numbered sections, without their numbers — numbering is added at render. */
    sections: Record<PrivacySectionKey, string>
  }
}
