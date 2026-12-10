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
      categoriesAria: 'टूल श्रेणियाँ देखें — होवर पर खुलता है',
      sessions: 'मेरे सेशन',
      sessionsAria: 'मेरे सेशन — आपके हाल के सेशन, होवर पर खुलता है',
      help: 'सहायता केंद्र',
      helpAria: 'सहायता केंद्र — मदद और जवाब, होवर पर खुलता है',
      quickActions: 'क्विक एक्शन',
      quickActionsAria: 'क्विक एक्शन खोलें (कमांड पैलेट)',
      installApp: 'ऐप इंस्टॉल करें',
      requestTool: 'टूल का अनुरोध करें',
      openMenu: 'मेनू खोलें',
      menuTitle: 'मेनू',
      menuDescriptionBefore: 'ShareOnWeb के हर पेज, एक ही पैनल में। बंद करने के लिए',
      menuDescriptionAfter: 'दबाएँ।',
      menuBrowse: 'ब्राउज़',
      menuThemes: 'थीम',
      menuProduct: 'प्रोडक्ट',
      menuTrust: 'भरोसा और जानकारी',
      menuActions: 'एक्शन',
      menuLegal: 'कानूनी',
      menuOpenSource: 'ओपन सोर्स',
      iHaveACode: 'मेरे पास कोड है',
      installAsApp: 'ऐप के रूप में इंस्टॉल करें',
      allTools: (n) => `सभी ${n} टूल्स`,
      allThemes: (n) => `सभी ${n} थीम`,
      allThemesDesc: 'हर थीम एक पेज पर, काम के हिसाब से',
      categoriesPanelNote: (tools, themes) =>
        `${tools} टूल्स, ${themes} काम की थीमों में — हर थीम का अपना पेज है`,
      toolWord: (n) => (n === 1 ? 'टूल' : 'टूल्स'),
      sessionsPanelNote: 'इस डिवाइस पर हाल के — सेशन 24 घंटे तक चलते हैं',
      sessionsEmpty:
        'अभी कोई सेशन नहीं। किसी भी लाइव टूल से शुरू करें — फ़ाइलें, स्क्रीन और कॉल छह-अक्षर के कोड से डिवाइसों के बीच चलते हैं।',
      rejoining: 'दोबारा जुड़ रहे हैं…',
      moreSessions: 'और सेशन',
      moreRemaining: (n) => `${n} और`,
      remainingAll: 'सभी',
      helpPanelNote: 'मदद, काम के हिसाब से',
      helpGuide: 'कैसे इस्तेमाल करें — गाइड',
      helpBlog: 'ब्लॉग और एक्सप्लेनर',
      helpRequest: 'टूल या फ़ीचर का अनुरोध करें',
      helpContact: 'संपर्क करें',
      helpStatus: 'सेवाओं की स्थिति',
      helpAccessibility: 'एक्सेसिबिलिटी और कीबोर्ड',
      helpSecurity: 'सुरक्षा और निजता',
      installToast: 'ShareOnWeb इंस्टॉल हो गया। इसे अपनी होम स्क्रीन पर देखें।',
      rejoinErrorToast:
        'दोबारा जुड़ नहीं सके — वह सेशन समाप्त हो गया होगा। सेशन 24 घंटे तक चलते हैं।',
      menuGithubRepo: 'यह प्रोजेक्ट GitHub पर',
      menuGithubProfile: 'मेरी GitHub प्रोफ़ाइल',
    },
    footer: {
      sessionLife:
        'सेशन तब तक है जब तक आपने उसे खोला है; बंद होते या समाप्त होते ही उसकी हर चीज़ मिट जाती है।',
      haveCode: 'कोड है? सेशन में जुड़ें',
      installAsApp: 'ऐप के रूप में इंस्टॉल करें',
      exploreTitle: 'एक्सप्लोर',
      navExploreAria: 'फ़ुटर — एक्सप्लोर',
      discoverTools: 'टूल्स खोजें',
      mySessions: 'मेरे सेशन',
      helpCenter: 'सहायता केंद्र',
      pagesTitle: 'पेज',
      navPagesAria: 'फ़ुटर — पेज',
      shortcuts: 'कीबोर्ड शॉर्टकट',
      sectionsTitle: 'सेक्शन',
      navSectionsAria: 'श्रेणियाँ',
      allThemes: (n) => `सभी ${n} थीम`,
      copyright: (year) =>
        `© ${year} Harsh Vardhan। ShareOnWeb डिवाइस से डिवाइस चलता है — आप जो शेयर करते हैं, वह सेशन की उम्र से आगे कहीं नहीं रहता।`,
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
        rate: 'रेटिंग दें',
        requestTool: 'टूल का अनुरोध करें',
        contact: 'संपर्क',
        security: 'सुरक्षा',
        accessibility: 'एक्सेसिबिलिटी',
        status: 'स्थिति',
        pressKit: 'प्रेस किट',
        sitemap: 'साइटमैप',
        searchVisibility: 'सर्च विज़िबिलिटी',
        privacy: 'गोपनीयता',
        terms: 'शर्तें',
        links: 'लिंक',
      },
      languageToggleLabel: 'English',
      languageToggleAria: 'इंटरफ़ेस की भाषा अंग्रेज़ी में बदलें',
      disclosure:
        'हिंदी मशीन-लिखित है और इंसानी समीक्षा बाकी है — अंग्रेज़ी पाठ ही प्रामाणिक है।',
    },
  },
  home: {
    heroBadge: (n) => `${n} मुफ़्त टूल्स — कोई साइन-अप नहीं`,
    heroTitleBefore: 'जो भी चाहिए,',
    heroTitleAfter: 'हर टूल पहले से खुला।',
    sublineA: 'ZIP, कन्वर्ट, कंप्रेस, हैश, फ़ॉर्मैट, जेनरेट — ',
    toolsCount: (n) => `${n} टूल्स`,
    sublineB:
      'सीधे आपके ब्राउज़र में चलते हैं। दो डिवाइस हैं? एक कोड से फ़ाइलें, स्क्रीन और कॉल लाइव शेयर करें।',
    sublineC: 'मुफ़्त, कोई अकाउंट नहीं — और जो चंद टूल सर्वर की मदद लेते हैं, वे खुद बताते हैं।',
    searchPlaceholder: 'आप क्या करना चाहते हैं?',
    searchAria: 'अपने काम के हिसाब से टूल खोजें',
    searchButton: 'खोजें',
    haveCode: 'कोड है?',
    orScanQr: 'या QR स्कैन करें',
    checkingCode: 'कोड जाँचा जा रहा है…',
    joinErrorFormat:
      'होस्ट का शेयर किया छह-अक्षर का कोड डालें — वह अंक से शुरू होता है, जैसे 7K2-T29।',
    joinErrorFallback: 'जुड़ नहीं सके, कृपया फिर कोशिश करें।',
    statHeading: 'कैटलॉग, लाइव गिनती में',
    statParagraph: (live, session) =>
      `ये आँकड़े सीधे टूल रजिस्ट्री से पढ़े जाते हैं — ShareOnWeb आज ${live} मुफ़्त टूल्स देता है, और अगला टूल जुड़ते ही गिनती बदल जाती है। दो बड़े नंबर पूरा कैटलॉग और उसकी थीमें बताते हैं; उनके नीचे के कार्ड वही बँटवारा हैं — हर थीम का एक कार्ड — और जुड़कर ठीक ${live} बनते हैं, क्योंकि हर टूल ठीक एक थीम में रहता है। काम कहाँ होता है: ${session} टूल्स डिवाइसों के बीच लाइव रूम खोलते हैं, ज़्यादातर बाकी पूरी तरह इसी डिवाइस पर चलते हैं, और कुछ ShareOnWeb के सर्वर पर एक ईमानदार रुकवार करते हैं — AI टूल्स के जवाब, और वह एक क्रॉस-ऑरिजिन फ़ेच जो ब्राउज़र खुद नहीं कर सकता — वहाँ कुछ भी सेव नहीं होता।`,
    statDtTools: 'मुफ़्त टूल्स, सभी लाइव — कहीं कोई साइन-अप नहीं',
    statDtThemes: 'काम की थीमें — AI उनमें एक है, और सूची में सबसे आगे',
    statDivision: (n) => `${n} का बँटवारा — हर टूल एक बार गिना गया:`,
    roadmapLink: 'एक साल का रोडमैप',
    roadmapRest: (n) => `240 इंस्टेंट टूल्स का लक्ष्य रखता है — आज ${n} हैं।`,
    headingTools: 'टूल्स',
    headingSteps: 'तीन कदम, हर लाइव सेशन',
    headingQuick: 'दो मिनट हैं?',
    headingFaq: 'पहली बार आने वालों के सवाल',
    headingStart: 'अभी जो चाहिए, उसी से शुरू करें।',
    headingPrivacy: 'निजता एक फ़ीचर है, सेटिंग्स पेज नहीं',
    browseAll: (n) => `सभी ${n} टूल्स देखें`,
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
      ' पर सार्वजनिक है — लाइव सेशनों की रिले सेवा समेत। गोपनीयता नीति के लिए यही अहम है: किसी सारांश पर भरोसा करने की बजाय आप यहाँ के हर दावे को कोड के असली व्यवहार से मिला सकते हैं। सेक्शन 2 में संक्षेप है; बाकी पेज उसी का पुष्ट विवरण है। ये पेज ',
    introP2After: ' के साथ-साथ पढ़े जा सकते हैं।',
    termsLink: 'उपयोग की शर्तें',
    s2p1:
      'इंस्टेंट टूल्स में लगभग सब कुछ आपके ब्राउज़र में ही होता है, इसलिए आपकी फ़ाइलें और टेक्स्ट डिवाइस से बाहर नहीं जाते। चंद सर्वर-सहायता पाए अपवाद — नौ AI गेटवे टूल्स और लिंक प्रीव्यूअर — प्रोवाइडर या ShareOnWeb सर्वर को एक अनुरोध भेजते हैं और कुछ सेव नहीं करते; हर एक कुछ चलाने से पहले अपने पेज पर यही बताता है।',
    s2p2:
      'लाइव सेशनों में रिले सर्वर सेशन की स्थिति (कोड, प्रतिभागी, सेशन की शेयर की गई सामग्री) सेशन की पूरी उम्र भर — अधिकतम 24 घंटे — रखता है, फिर मिटा देता है।',
    s2p3:
      'आपका ब्राउज़र कुछ पसंदें और ड्राफ़्ट आपके ही डिवाइस पर रखता है, जब तक आप उन्हें साफ़ न करें। कोई अकाउंट नहीं, कोई एनालिटिक्स नहीं, कोई विज्ञापन नहीं, कोई ट्रैकर नहीं, और ऐप कोई कुकी सेट नहीं करता। अगर आप केवल यही सेक्शन पढ़ें, तो नीति आपके पास है; बाकी सब सबूत है।',
    noteWhileReviewing:
      'नीचे के सेक्शन अंग्रेज़ी में हैं — हिंदी अनुवाद की समीक्षा चल रही है — अंग्रेज़ी पाठ ही प्रामाणिक है।',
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
