// The Hindi dictionary — machine-drafted, pending human review, and DISCLOSED
// as such wherever the interface offers it (the footer toggle's title and the
// visible line under it; the privacy page carries its own review note). The
// v1 scope is the chrome (header + footer), the home stat band and the
// privacy short version; deep privacy sections stay English until reviewed.
//
// Translation rules followed here: brand "ShareOnWeb" stays as-is; common
// technical words users actually say in Latin script stay Latin (PDF, ZIP,
// QR, AI, app); every ordinary UI word is Devanagari; sentences are written
// meaning-first so they read like product UI, not like machine output.
// English (en.ts) is authoritative in every conflict.

import type { Dict } from '@/lib/i18n/types'

export const hi: Dict = {
  chrome: {
    header: {
      categories: 'श्रेणियाँ',
      categoriesAria: 'टूल श्रेणियाँ देखें, होवर पर खुलता है',
      sessions: 'मेरे सेशन',
      sessionsAria: 'मेरे सेशन: आपके हाल के सेशन, होवर पर खुलता है',
      help: 'सहायता केंद्र',
      helpAria: 'सहायता केंद्र: मदद और जवाब, होवर पर खुलता है',
      quickActions: 'क्विक एक्शन',
      quickActionsAria: 'क्विक एक्शन खोलें (कमांड पैलेट)',
      searchAction: 'खोजें',
      searchActionAria: 'टूल्स खोजें (कमांड पैलेट)',
      installApp: 'ऐप इंस्टॉल करें',
      requestTool: 'टूल का अनुरोध करें',
      openMenu: 'मेनू खोलें',
      menuTitle: 'मेनू',
      menuDescriptionBefore: 'ShareOnWeb के हर पेज, एक ही पैनल में। बंद करने के लिए',
      menuDescriptionAfter: 'दबाएँ।',
      menuBrowse: 'ब्राउज़',
      menuThemes: 'श्रेणियाँ',
      menuProduct: 'प्रोडक्ट',
      menuTrust: 'भरोसा और जानकारी',
      menuActions: 'एक्शन',
      menuLegal: 'कानूनी',
      menuOpenSource: 'ओपन सोर्स',
      iHaveACode: 'मेरे पास कोड है',
      installAsApp: 'ऐप के रूप में इंस्टॉल करें',
      allTools: (n) => `सभी ${n} टूल्स`,
      allThemes: (n) => `सभी ${n} श्रेणियाँ`,
      allThemesDesc: 'हर श्रेणी एक पेज पर, काम के हिसाब से',
      categoriesPanelNote: (tools, themes) =>
        `${tools} टूल्स, ${themes} काम की थीमों में: हर थीम का अपना पेज है`,
      toolWord: (n) => (n === 1 ? 'टूल' : 'टूल्स'),
      sessionsPanelNote: 'इस डिवाइस पर हाल के सेशन: 24 घंटे तक चलते हैं',
      sessionsEmpty:
        'अभी कोई सेशन नहीं। किसी भी लाइव टूल से शुरू करें: फ़ाइलें, स्क्रीन और कॉल छह-अक्षर के कोड से डिवाइसों के बीच चलते हैं।',
      rejoining: 'दोबारा जुड़ रहे हैं…',
      moreSessions: 'और सेशन',
      moreRemaining: (n) => `${n} और`,
      remainingAll: 'सभी',
      helpPanelNote: 'मदद, काम के हिसाब से',
      helpGuide: 'कैसे इस्तेमाल करें: गाइड',
      helpBlog: 'ब्लॉग और एक्सप्लेनर',
      helpRequest: 'टूल या फ़ीचर का अनुरोध करें',
      helpContact: 'संपर्क करें',
      helpStatus: 'सेवाओं की स्थिति',
      helpAccessibility: 'एक्सेसिबिलिटी और कीबोर्ड',
      helpSecurity: 'सुरक्षा और निजता',
      installToast: 'ShareOnWeb इंस्टॉल हो गया। इसे अपनी होम स्क्रीन पर देखें।',
      rejoinErrorToast:
        'दोबारा जुड़ नहीं सके। वह सेशन समाप्त हो गया होगा। सेशन 24 घंटे तक चलते हैं।',
      menuGithubRepo: 'यह प्रोजेक्ट GitHub पर',
      menuGithubProfile: 'मेरी GitHub प्रोफ़ाइल',
    },
    footer: {
      sessionLife:
        'सेशन तब तक है जब तक आपने उसे खोला है; बंद होते या समाप्त होते ही उसकी हर चीज़ मिट जाती है।',
      haveCode: 'कोड है? सेशन में जुड़ें',
      installAsApp: 'ऐप के रूप में इंस्टॉल करें',
      exploreTitle: 'एक्सप्लोर',
      navExploreAria: 'फ़ुटर, एक्सप्लोर',
      discoverTools: 'टूल्स खोजें',
      mySessions: 'मेरे सेशन',
      helpCenter: 'सहायता केंद्र',
      pagesTitle: 'पेज',
      navPagesAria: 'फ़ुटर, पेज',
      shortcuts: 'कीबोर्ड शॉर्टकट',
      sectionsTitle: 'सेक्शन',
      navSectionsAria: 'श्रेणियाँ',
      allThemes: (n) => `सभी ${n} श्रेणियाँ`,
      copyright: (year) =>
        `© ${year} Harsh Vardhan। ShareOnWeb डिवाइस से डिवाइस चलता है। शेयर की गई कोई चीज़ सेशन से आगे नहीं टिकती।`,
      source: 'सोर्स',
      sourceAria: 'ShareOnWeb GitHub पर',
      profile: 'प्रोफ़ाइल',
      profileAria: 'मेरी GitHub प्रोफ़ाइल',
      pages: {
        about: 'परिचय',
        howToUse: 'कैसे इस्तेमाल करें',
        blog: 'ब्लॉग',
        changelog: 'चेंजलॉग',
        roadmap: 'रोडमैप',
        pricing: 'मूल्य',
        rate: 'ShareOnWeb को रेटिंग दें',
        requestTool: 'टूल का अनुरोध करें',
        contact: 'संपर्क',
        security: 'सुरक्षा',
        accessibility: 'एक्सेसिबिलिटी',
        status: 'स्थिति',
        pressKit: 'प्रेस किट',
        sitemap: 'साइटमैप',
        searchVisibility: 'यह साइट सर्च में कैसे ऊपर आती है',
        toolsDirectory: 'सारे टूल A से Z',
        searchTools: 'टूल्स खोजें',
        privacy: 'गोपनीयता',
        terms: 'शर्तें',
        links: 'मेरे दूसरे लिंक',
      },
      languageToggleLabel: 'English',
      languageToggleAria: 'इंटरफ़ेस की भाषा अंग्रेज़ी में बदलें',
      disclosure:
        'हिंदी मशीन-लिखित है और इंसानी समीक्षा बाकी है। अंग्रेज़ी पाठ ही प्रामाणिक है।',
    },
  },
  home: {
    heroTitle: 'आपके ब्राउज़र में काम करने वाले मुफ़्त टूल्स',
    subline:
      'मैंने इन सबको खुद बनाया है: PDF, इमेज, वीडियो, ऑडियो, फ़ाइल शेयरिंग, कैलकुलेटर और डेवलपर यूटिलिटीज़। कहीं कोई अकाउंट नहीं।',
    searchPlaceholder: 'टूल खोजें',
    searchAria: 'अपने काम के हिसाब से टूल खोजें',
    searchButton: 'खोजें',
    popularLabel: 'लोकप्रिय:',
    haveCode: 'सेशन कोड है? यहीं जुड़ें।',
    scanQrCta: 'QR कोड स्कैन करें',
    checkingCode: 'कोड जाँचा जा रहा है…',
    joinErrorFormat:
      'होस्ट का शेयर किया छह-अक्षर का कोड डालें। वह अंक से शुरू होता है, जैसे 7K2-T29।',
    joinErrorFallback: 'जुड़ नहीं सके, कृपया फिर कोशिश करें।',
    headingPinned: 'पिन किए गए टूल्स',
    pinnedNote: 'आपने जो स्टार किए',
    headingRecent: 'हाल में इस्तेमाल किए',
    recentNote: 'आख़िरी बार खोले गए',
    headingTools: 'टूल्स',
    toolsNote: 'मुफ़्त, कहीं कोई अकाउंट नहीं।',
    headingQuick: 'दो मिनट हैं?',
    quickNote: 'जल्दी के काम के जल्दी टूल्स। खोलें, चलाएँ, बंद करें।',
    headingFaq: 'पहली बार इस्तेमाल से पहले लोग मुझसे जो पूछते हैं',
    // The focal hero stat: the label beside the giant live count (en.ts
    // authoritative in tone — meaning-first, product-UI voice, not machine).
    focalCountLabel: 'मेरे कैटलॉग के मुफ़्त टूल्स',
    // Empty states: what lands here, plus exactly one next step.
    pinnedEmpty: 'स्टार किए गए टूल्स अगली बार के लिए यहीं रुकेंगे।',
    recentEmpty: 'जो टूल्स आप खोलेंगे, वे यहीं दिखेंगे।',
    browseCatalog: 'टूल्स देखें',
    // The category rail's one disclosure chip.
    moreCategories: (n) => `+${n} और`,
    fewerCategories: 'कम श्रेणियाँ',
    // discover-view के पहले से hardcoded अंग्रेज़ी स्ट्रिंग (T-3 i18n pass,
    // en.ts के समान स्वर — कोई व्यवहार परिवर्तन नहीं).
    allToolsChip: 'सभी टूल्स',
    plannedBadge: 'योजना में',
    suggestionKeysHint: '↑↓ नेविगेट करें, ↵ खोलें, esc बंद करें',
    // कैटलॉग ग्रिड की हर शेल्फ की खुली कड़ी ({n} गिनती, {theme} लेबल).
    seeAllTheme: (n, theme) => `${theme} के सारे ${n} टूल देखें`,
    // पूर्ण निर्देशिका की कड़ी ({n} गिनती).
    directoryCta: (n) => `निर्देशिका में सारे ${n} टूल देखें`,
    toolsTitle: 'टूल निर्देशिका',
    toolsIntro:
      'हर टूल एक ही पेज पर, शेल्फ के अनुसार बाँटा हुआ, हर एक अपने असली URL पर। सबसे तेज़ रास्ता ऊपर का सर्च बॉक्स है, पर इस सूची से कुछ भी छिपा नहीं है।',
    toolsSearchHint: 'कुछ खास ढूँढ रहे हैं? इसके बजाय टूल्स खोजें।',
  },
  privacy: {
    eyebrow: 'गोपनीयता',
    title: 'गोपनीयता नीति',
    description:
      'आख़िरी अपडेट 2026-12-10। यह नीति जाँचे जा सकने योग्य लिखी गई है: साफ़ वाक्यों में बताती है कि कौन-सा डेटा कहाँ मौजूद है, और हर दावे के पीछे का सोर्स कोड सार्वजनिक है।',
    tocTitle: 'इस पेज पर',
    introP1:
      'यह नीति ShareOnWeb वेबसाइट, उसके इंस्टेंट टूल्स और छह-अक्षर के कोड से जुड़े लाइव सेशनों को कवर करती है। इसे मैं, Harsh Vardhan, भारत से अकेले चलाता हूँ। कोई डेटा टीम नहीं और कोई डेटा संचालन नहीं, क्योंकि डेटा है भी नाममात्र; यह संयोग नहीं, जानबूझकर किया गया डिज़ाइन फ़ैसला है, और यह पेज उसी डिज़ाइन का वर्णन करता है।',
    introP2Before: 'पूरा सोर्स कोड ',
    introP2Mid:
      ' पर सार्वजनिक है, लाइव सेशनों की रिले सेवा समेत। गोपनीयता नीति के लिए यही अहम है: किसी सारांश पर भरोसा करने की बजाय आप यहाँ के हर दावे को कोड के असली व्यवहार से मिला सकते हैं। सेक्शन 2 में संक्षेप है; बाकी पेज उसी का पुष्ट विवरण है। ये पेज ',
    introP2After: ' के साथ-साथ पढ़े जा सकते हैं।',
    termsLink: 'उपयोग की शर्तें',
    s2p1:
      'इंस्टेंट टूल्स में लगभग सब कुछ आपके ब्राउज़र में ही होता है, इसलिए आपकी फ़ाइलें और टेक्स्ट डिवाइस से बाहर नहीं जाते। चंद सर्वर-सहायता पाए अपवाद, नौ AI गेटवे टूल्स और लिंक प्रीव्यूअर, प्रोवाइडर या ShareOnWeb सर्वर को एक अनुरोध भेजते हैं और कुछ सेव नहीं करते; हर एक कुछ चलाने से पहले अपने पेज पर यही बताता है।',
    s2p2:
      'लाइव सेशनों में रिले सर्वर सेशन की स्थिति (कोड, प्रतिभागी, सेशन की शेयर की गई सामग्री) सेशन की पूरी उम्र भर, अधिकतम 24 घंटे, रखता है, फिर मिटा देता है।',
    s2p3:
      'आपका ब्राउज़र कुछ पसंदें और ड्राफ़्ट आपके ही डिवाइस पर रखता है, जब तक आप उन्हें साफ़ न करें। कोई अकाउंट नहीं, कोई एनालिटिक्स नहीं, कोई विज्ञापन नहीं, कोई ट्रैकर नहीं, और ऐप कोई कुकी सेट नहीं करता। अगर आप केवल यही सेक्शन पढ़ें, तो नीति आपके पास है; बाकी सब सबूत है।',
    noteWhileReviewing:
      'नीचे के सेक्शन अंग्रेज़ी में हैं, हिंदी अनुवाद की समीक्षा चल रही है। अंग्रेज़ी पाठ ही प्रामाणिक है।',
    sections: {
      p1: 'परिचय और दायरा',
      p2: 'संक्षेप में',
      p3: 'क्या इकट्ठा नहीं किया जाता',
      p4: 'जो आपके डिवाइस से कभी बाहर नहीं जाता',
      p5: 'लाइव सेशन में सर्वर पर क्या रहता है',
      p6: 'आपके डिवाइस पर स्टोरेज',
      p7: 'सर्विस वर्कर और ऑफ़लाइन कैश',
      p8: 'थर्ड-पार्टी टचपॉइंट',
      p9: 'डेटा कितने समय तक रहता है',
      p10: 'आपके अधिकार और विकल्प',
      p11: 'बच्चे',
      p12: 'सुरक्षा',
      p13: 'अंतर्राष्ट्रीय ट्रांसफ़र',
      p14: 'इस नीति में बदलाव',
      p15: 'संपर्क',
    },
  },
}
