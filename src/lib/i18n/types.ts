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
      /** The visible header search pill (opens the command palette, which IS the search). */
      searchAction: string
      searchActionAria: string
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
        toolsDirectory: string
        searchTools: string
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
    /** The h1 — the owner's exact heading, first thing on the page. */
    heroTitle: string
    /** The subheading; `{count}` is replaced with the live tool count at render time. */
    subline: string
    searchPlaceholder: string
    searchAria: string
    searchButton: string
    popularLabel: string
    haveCode: string
    scanQrCta: string
    checkingCode: string
    joinErrorFormat: string
    joinErrorFallback: string
    /** The two personal strips — pinned tools (hidden until one exists), then recently used. */
    headingPinned: string
    pinnedNote: string
    headingRecent: string
    recentNote: string
    headingTools: string
    /** The directory side note; the count lives in the All-tools chip alone. */
    toolsNote: string
    headingQuick: string
    quickNote: string
    headingFaq: string
    /** The focal hero stat: the label set beside the giant live tool count. */
    focalCountLabel: string
    /** The personal strips' empty states — what lands here, plus one next step. */
    pinnedEmpty: string
    recentEmpty: string
    /** The empty state's one next step: a jump into the catalog below. */
    browseCatalog: string
    /** The category rail's one disclosure: collapsed offers the long tail, expanded offers fewer. */
    moreCategories: (n: number) => string
    fewerCategories: string
    /** The head-of-rail chip that returns the grid to the whole catalog. */
    allToolsChip: string
    /** The tool card's status badge for a not-yet-live tool. */
    plannedBadge: string
    /** The suggestion panel's keyboard hint — the glyphs stay, the verbs translate. */
    suggestionKeysHint: string
    /** The catalog grid's per-shelf disclosure link to the theme page ({n} count, {theme} label). */
    seeAllTheme: (n: number, theme: string) => string
    /** The home catalog's closing link into the full directory ({n} count). */
    directoryCta: (n: number) => string
    /** The full directory page's h1 and intro. */
    toolsTitle: string
    toolsIntro: string
    /** The directory's back-to-search handoff line. */
    toolsSearchHint: string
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
