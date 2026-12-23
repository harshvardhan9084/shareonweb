import type { AppDef } from '@/lib/registry'

// Q20's fifth tool: the email newsletter. The dedup check against the full
// 274-tool catalog named its neighbors precisely: Landing Page Builder owns
// the product web page (and its export may use any CSS a browser understands),
// while AI Email Assistant writes the words of a reply. Nothing builds the
// issue itself — the table-based, inline-styled HTML that survives an email
// client, where <style> blocks get stripped and JavaScript does not exist.

export const Q20_NEWSLETTER_APPS: AppDef[] = [
  {
    id: 'newsletter-builder',
    name: 'Email Newsletter Builder',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'Build an email-safe newsletter with table layout and inline styles, preview it at 600 pixels, and export the HTML your mail service wants.',
    description:
      'Email Newsletter Builder builds the issue that survives the inbox. The content stack is edited in a list that reorders, duplicates and deletes, capped at forty blocks with the cap named: headings, paragraphs, bullet lists, a button with a validated https link, an image with a required alt line and a hosted URL, and dividers. Around the stack sit the issue\u2019s fixed parts: a hidden preheader for the inbox snippet, the header band with its accent color from six swatches plus a validated hex, the sender line, the footer note and the unsubscribe link. The preview is the email-client reality, not a browser flattery: a 600-pixel table layout with every style inline, because mail clients strip <style> blocks and JavaScript does not exist there, and the page says which block does what about it. Two exports leave the tab: a copy action that puts exactly the table markup a mail service wants as the HTML part on your clipboard, and a full standalone HTML file with zero JavaScript for viewing the issue in a browser. The draft persists under kontivo-newsletter-v1 in this browser: no account, no sync, no sending \u2014 this tool builds the HTML, it does not mail it, and it says so. The neighbors are named: Landing Page Builder owns the product web page and AI Email Assistant writes the words; this one builds the issue.',
    icon: 'mail',
    intents: [
      'email newsletter builder free',
      'html email template maker',
      'email safe html generator',
      'newsletter template no signup',
      'inline css email builder',
      'make html email in browser',
      'email campaign html export',
    ],
    features: [
      'A content stack of six block types — headings, paragraphs, bullet lists, buttons with validated https links, images with required alt text and hosted URLs, dividers — reordered, duplicated and deleted, capped at forty with the cap named',
      'The issue\u2019s fixed parts: a hidden preheader for the inbox snippet, a header band with the accent from six swatches plus a validated hex, sender line, footer note and unsubscribe link',
      'The preview is the email-client reality: a 600-pixel table layout with every style inline, because mail clients strip <style> blocks and run no JavaScript — and the page says so where you build',
      'Copy action for exactly the table markup a mail service wants as the HTML part; a full standalone HTML export with zero JavaScript for viewing in a browser',
      'No sending, on purpose and stated: this tool builds the HTML; the mail service does the mailing',
      'The draft persists under kontivo-newsletter-v1 in this browser only, with a two-step Clear everything',
      'A sample issue loads on first visit so the shape is visible before you type a word',
    ],
  },
]

export const Q20_NEWSLETTER_SEO_TITLES: Record<string, string> = {
  'newsletter-builder': 'Email Newsletter Builder — email-safe HTML, tables and inline styles',
}

export const Q20_NEWSLETTER_SEO_DESCRIPTIONS: Record<string, string> = {
  'newsletter-builder':
    'Build an email-safe newsletter: 600px table layout, inline styles, preheader, header band, content blocks with validated links and alt text. Copy the HTML part or download a standalone file. No account.',
}
