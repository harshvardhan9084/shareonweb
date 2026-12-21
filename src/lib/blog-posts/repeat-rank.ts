// Repeat Rank essays: four follow-ups to the sibling-project essay in
// owner.ts, each going deep on one piece of the product — the repeat score,
// the raw PYQ archive, the AI teacher, and the predicted paper. Every claim
// mirrors what the founding essay already states and what the product itself
// prints on its pages; nothing new is invented. Calendar slots follow the
// owner's daily-calendar rule (R30): Nov 26, Dec 2 and Dec 13 were exchanged
// with regular posts (the-image-pile-problem, the-developer-bench and
// q7-the-thin-shelves, which now hold Dec 18, Dec 20 and Dec 21), and Dec 19
// closes the calendar tail, so the series keeps surfacing at wide, irregular
// intervals instead of one consecutive block. Voice: I (Harsh) to you, the
// visitor; evergreen rules apply — how things work, never when they changed.

import type { BlogPost } from '../blog-types'

export const repeatRankPosts: BlogPost[] = [
  {
    slug: 'the-repeat-score-explained',
    title: 'The repeat score: how a question earns its number',
    description:
      'Every AKTU previous-year question since 2007 parsed into its own row, matched across years, and ranked by genuine reappearance: the method behind Repeat Rank\u2019s RR score, receipts included.',
    date: '2026-11-26',
    readingMinutes: 5,
    intro:
      'Every AKTU student \u201cknows\u201d the papers repeat, the way everyone knows the hostel wifi dips at midnight: as folklore. The booklet says the question is important, the senior says trust the booklet, and nobody ever shows the count. [Repeat Rank](https://repeatrank.app) is the site I built to replace that faith with arithmetic, and the arithmetic lands in one number beside every question. This post is about where that number comes from, what the year list under it means, and how I would read it on the night I actually have to choose what to study.',
    sections: [
      {
        heading: 'From paper to rows',
        paragraphs: [
          'The pipeline starts with parsing, and parsing is the unglamorous half that decides everything. Every previous-year paper from 2007 to 2026, across B.Tech, B.Pharm, MBA and MCA, is broken into individual questions, not page ranges; each question becomes a row that remembers its exam, year, semester and subject. The row shape matters because it is what makes counting possible. A PDF knows it is thirty-two pages long; it has no idea that question 2(a) from 2021 and question 3(b) from 2025 are the same question wearing different numbers.',
        ],
      },
      {
        heading: 'Matching across years',
        paragraphs: [
          'Once the questions are rows, matching runs across the whole database: when the same question surface appears in more than one year, those rows bind into a single ranked entry, and the score grows with each genuine reappearance. The care is in the word genuine. A near-miss that merely shares a topic heading with a real question is not a reappearance, because a matcher that counted vibes would inherit every looseness of its own matching and the ranking would drift upward until the numbers meant nothing. The strictness costs some recall at the margins and buys the one thing the booklet never had: a number that means what it says.',
        ],
      },
      {
        heading: 'The receipt under the rank',
        quote: 'A repeat count you cannot check is just a rumor with formatting.',
        paragraphs: [
          'Every rank carries its proof in the same view: \u201cAsked 6x since 2019, with 2021, 2022 (x2), 2025, 2026\u201d sits right under the question, one line per year, with the RR score beside it. The number and the evidence for the number never live in different places, which is the entire difference between a claim and a receipt. When I pick what to study, I read the year list before the score: six appearances clustered in the last three years are a different animal from six appearances spread across a decade, and the list is what tells you which one you are looking at.',
        ],
      },
      {
        heading: 'What the number is for',
        paragraphs: [
          'The score is a triage tool, not a prophecy. Its job is to settle the argument about where tonight\u2019s hour goes: the question asked six times outvotes the question asked once, and the Important Questions lists are weighted by marks on top of the repeat count, so an 8-marker outranks a 2-marker that repeats equally often. What the number is not is a promise that the examiner read the same database. It summarizes the past with receipts attached; the future gets a fresh mind and no obligation to obey the pattern.',
        ],
      },
      {
        heading: 'Why the proof travels with the rank',
        paragraphs: [
          'This is the same spine the tools on this site run on: limits on the page, receipts next to claims. [The founding essay](/blog/repeat-rank-my-second-site) tells the story of why I built the site at all; this post is the mechanical answer to \u201cwhere does the number come from\u201d. If you want the score inside a full exam-week workflow, [Built for exam week](/blog/built-for-exam-week) walks the week day by day. And if you just want to look, pick any subject on [repeatrank.app](https://repeatrank.app) and read the year list under any ranked question — the whole product is visible from that one screen.',
        ],
      },
    ],
  },
  {
    slug: 'the-pyq-archive-as-a-map',
    title: 'The PYQ archive is the map; the ranking is the route',
    description:
      'Repeat Rank keeps every AKTU previous-year paper since 2007 browsable by year, semester and subject — free PDFs, no login — and reading the raw papers first changes how the ranked list lands.',
    date: '2026-12-02',
    readingMinutes: 5,
    intro:
      'A ranking is a route, and a route without a map is just a confident opinion. That is why [Repeat Rank](https://repeatrank.app) refuses to make the ranked list the only thing on the site: the full archive of previous-year papers, every subject, every year back to 2007, stays browsable right beside the scores. This post is about the half of the product nobody screenshots — the raw papers — and why I think you should read the map before you follow the route.',
    sections: [
      {
        heading: 'What the archive holds',
        paragraphs: [
          'The archive is the raw layer of the whole engine: the actual papers, browsable by year, semester and subject, across the four courses and roughly 50 streams that AKTU\u2019s 750+ affiliated colleges teach. Free PDFs, no login walls — a student who wants to ignore every score I compute and just read the papers can do exactly that, and some do. I never gated it because I never understood the gate: these are papers produced in public exam halls, and all my site adds on top is the plumbing. Anything closer to the ground than that does not belong behind an account form.',
        ],
      },
      {
        heading: 'What the raw paper teaches',
        paragraphs: [
          'Reading two or three recent papers for your subject teaches things no summary carries: the section structure and how many marks each block carries, where the internal choices sit, whether the numericals cluster in one unit or spread across the paper. That shape is the context the ranked list drops you into. A question \u201casked 6x since 2019\u201d reads differently once you have seen the papers it tends to appear in — you know which section it usually sits in, what it tends to be paired with, and how much of the mark scheme it can realistically carry when it shows up.',
        ],
      },
      {
        heading: 'Deliberately ungated',
        quote: 'The archive is the layer anyone can verify, so it stays open to anyone.',
        paragraphs: [
          'The no-login rule is a product decision, not an oversight. The scores on Repeat Rank are only as believable as the papers underneath them: open the archive, check a ranked question against the years it claims, and the trust either holds or it does not — but you got to run the check. A system that asks for your trust before showing its sources has the order backwards, and students have been handed that order by enough booklets already.',
        ],
      },
      {
        heading: 'Pairing the archive with the tools here',
        paragraphs: [
          'On this site, [the PDF shelf](/themes/pdf) picks up where the archive hands off. [PDF Toolkit](/pdf) merges the years you care about into one file so the pile stops multiplying, [PDF Text Extractor](/pdf-text) pulls the text out so you can search a keyword across every year at once, and [PDF Compressor](/compress-pdf) shrinks a scanned paper until a phone can hold the whole course. The archive gives you the papers; these tools make them portable, end to end in the tab, with nothing uploaded anywhere.',
        ],
      },
      {
        heading: 'Map, then route',
        paragraphs: [
          'So the workflow I actually follow: skim the recent papers in the archive to learn the shape, let the repeat score choose what to drill, and close with the predicted paper as a rehearsal. The founding story is in [Repeat Rank, my second site](/blog/repeat-rank-my-second-site), the method behind the score is in [The repeat score](/blog/the-repeat-score-explained), and the whole thing opens course by course, free, at [repeatrank.app](https://repeatrank.app). Map first, route second — the ranking earns its confidence from the papers, not the other way around.',
        ],
      },
    ],
  },
  {
    slug: 'the-ai-teacher-that-reexplains',
    title: 'The AI teacher that re-explains until it clicks',
    description:
      'Repeat Rank\u2019s AI teacher knows the latest AKTU syllabus and marking scheme, teaches step-by-step or exam-sharp, in English or Hinglish, and re-explains until it clicks — unlimited, free.',
    date: '2026-12-13',
    readingMinutes: 5,
    intro:
      'The most valuable teacher I ever had was not the one with the best slides. It was a final-year senior who would re-explain a derivation four times, in whichever language my brain was accepting at 1 a.m., and never once sigh about it. That senior is the design brief for the AI teacher on [Repeat Rank](https://repeatrank.app): not a chatbot bolted on for the demo, but the explanation layer for everything else the site ranks.',
    sections: [
      {
        heading: 'It knows the syllabus you are examined on',
        paragraphs: [
          'The teacher reads your course, branch, semester and subject code before it says anything, and it teaches from the latest A/B-series syllabus with the real marking scheme in view. That grounding is the difference between useful and generic. An answer shaped around \u201cyour syllabus\u201d in the abstract is a fortune cookie; an answer that knows which unit your subject code puts this topic in, and how the marks actually split on the paper, can aim the explanation at the exam you are sitting rather than at the subject as some textbook\u2019s imagination arranges it.',
        ],
      },
      {
        heading: 'Two gears',
        paragraphs: [
          'It teaches step-by-step or exam-sharp, and the two are different skills. Step-by-step builds the understanding: the derivation from the start, every move justified, nothing assumed from a chapter you have not read yet. Exam-sharp is the same knowledge compressed the way an answer is scored: what to write, in what order, where the marks sit. The week before the exam mostly runs on the second gear; the first gear is how you earn the right to trust it, and the teacher switches between them instead of making you choose one forever.',
        ],
      },
      {
        heading: 'English or Hinglish',
        quote: 'A language you translate while learning is a language you half-learn in.',
        paragraphs: [
          'The teacher explains in English or Hinglish, and the Hinglish is not a garnish — for most AKTU students it is the language the concepts actually land in. Every engineering student in this country has met the concept they understood perfectly in a friend\u2019s explanation and not at all in the textbook\u2019s English. That gap is rarely about intelligence; it is one translation layer too many, at the worst hour of the night, in a subject that does not forgive fuzz. Removing that layer does more for understanding than any feature I could have shipped instead.',
        ],
      },
      {
        heading: 'Re-explaining is the feature',
        paragraphs: [
          'The part I insisted on: it re-explains until it clicks, any time, unlimited, free. This sounds obvious and is actually the whole product. A textbook cannot notice that you did not follow. A recorded video re-explains only if you scrub, and it never answers the \u201cbut why does that step follow\u201d you were about to type. A tired human does sigh eventually, and has every right to. The machine\u2019s one job is the fourth explanation at 1 a.m., delivered with the same patience as the first, because the student who needs four explanations is not slow — they are close.',
        ],
      },
      {
        heading: 'What I will not claim for it',
        paragraphs: [
          'It is not a marks guarantee and does not pretend otherwise: it knows the syllabus, not the paper some examiner has not set yet, and the repeat score that ranks the questions beside it carries the same honesty — practice, never prophecy. It teaches; the studying stays yours. If you want the workflow around it, [Built for exam week](/blog/built-for-exam-week) is the day-by-day version, and [the predicted paper](/blog/a-predicted-paper-that-admits-its-a-guess) is the rehearsal it pairs with. The senior who never charges a rupee lives on [Repeat Rank](https://repeatrank.app), right next to everything it explains.',
        ],
      },
    ],
  },
  {
    slug: 'a-predicted-paper-that-admits-its-a-guess',
    title: 'A predicted paper that admits it is a guess',
    description:
      'Repeat Rank\u2019s Next Predicted Paper is generated in AKTU\u2019s exact format from the highest-repetition questions — and prints on itself that it is high-probability practice, never a guarantee.',
    date: '2026-12-19',
    readingMinutes: 4,
    intro:
      'Every \u201csure shot\u201d PDF ever sold to a student has one thing in common: the seller is certain, and the certainty costs them nothing because the exam is not theirs to sit. I wanted the opposite product, which is a strange thing to want — a predicted paper whose first instinct is to understate itself. The Next Predicted Paper on [Repeat Rank](https://repeatrank.app) is that attempt, and the interesting part of it is not the prediction. It is the disclaimer printed on the paper itself.',
    sections: [
      {
        heading: 'How it is built',
        paragraphs: [
          'The paper is generated in AKTU\u2019s exact format: the section structure, the marks distribution, the internal choices, laid out the way the real thing is laid out. The questions in it are sampled from the highest-probability end of the ranked database — the questions the repeat score says come back, each carrying the year list that justifies its rank. Nothing on the paper is invented to fill space; every slot traces back to a question that has genuinely appeared in a previous exam, and the receipts that ranked it are one tap away from the slot.',
        ],
      },
      {
        heading: 'The disclaimer travels with the paper',
        quote: 'A practice paper that swears it is a leak is selling you the exam before the exam.',
        paragraphs: [
          'The site says what the paper is, on the paper itself: high-probability practice, never a guarantee. A paper-setter with a fresh mind can always surprise a hall full of people who studied only the pattern, and any product that hides this is setting students up for the worst kind of surprise — the one you prepared incorrectly for. I would rather lose the sale I was never making than print the word \u201csure\u201d on something a student bets a semester on.',
        ],
      },
      {
        heading: 'How I would sit it',
        paragraphs: [
          'The predicted paper earns its keep as a rehearsal, not a prophecy. Sit it once, full length, timed, notes closed; then mark it honestly and take every miss back to its year list. A miss on a high-repetition question is the most valuable data point you will generate all week, because it is exactly the gap the exam is most likely to find too. One honest sitting of the rehearsal beats three re-readings of the booklet, for the same reason [answering with the source closed is the only recall that counts](/blog/built-for-exam-week).',
        ],
      },
      {
        heading: 'Practice, not prophecy',
        paragraphs: [
          'The honesty is not decoration; it is the same spine this site runs on — limits printed on the page — and it is what makes the prediction usable at all. A forecast you know is a forecast gets checked; a forecast sold as fate gets obeyed, right up until it fails. Build the paper course by course at [repeatrank.app](https://repeatrank.app), read where its numbers come from in [the repeat score](/blog/the-repeat-score-explained), and meet the raw papers it learned from in [the archive post](/blog/the-pyq-archive-as-a-map). Then sit it like a practice set, because that is what it says it is — in writing, on itself.',
        ],
      },
    ],
  },
]
