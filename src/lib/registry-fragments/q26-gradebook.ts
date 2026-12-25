import type { AppDef } from '@/lib/registry'

// Q26 — the settle-up five. The round checked the full catalog before
// anything was written, and the keep-the-term's-marks job came back
// unclaimed. The neighbors were checked and named: Attendance Register
// marks who showed up, Syllabus Builder plans the course, the CGPA and
// Grade tools convert one student's number — nothing kept a whole class's
// marks for a term with weighted averages over what is actually written,
// so the job was free and the tool moved in.

export const Q26_GRADEBOOK_APPS: AppDef[] = [
  {
    id: 'gradebook',
    name: 'Gradebook',
    category: 'business',
    status: 'live',
    kind: 'instant',
    icon: 'school',
    tagline:
      'Students down the side, assignments across the top \u2014 weighted averages computed only over what is written; blanks never zero.',
    description:
      'Gradebook keeps a term\u2019s marks honestly: students down the side, assignments across the top. The header carries the course (\u201CAlgebra II \u2014 Period 3\u201D), the term and an optional owner line, onto the export and printout. Up to 40 students with free-text names and stable color dots, kept in manual order, never sorted; up to 20 assignments with a plain-number max and an optional weight. A blank max sits the column out of the percentage math, flagged amber, scores shown as written; a blank weight counts as 1, printed above the averages. Cells take free text or plain numbers, printed verbatim; a blank is not graded yet, never a zero; a mark that does not parse stays out of the math. The math runs only over what parses: a student\u2019s average is \u03A3(score \u00F7 max \u00D7 weight) \u00F7 \u03A3(weights) where the mark and the max both parse, a dash otherwise; the class mean per column is the parsed mean \u00F7 the max; a totals band counts students, assignments, marks entered and blanks. Amber flags are counted, never blocking: duplicate names, a score above its max (kept as written), a blank or unparsable max, weights half-written \u2014 blanks count as 1. One renderer builds the sheet for every consumer: the live preview, the zero-JavaScript HTML export, the print path on A4 landscape \u2014 the grid needs the width. It persists under kontivo-gradebook-v1 in this browser. A sample \u2014 Algebra II \u2014 Period 3, six students, four assignments and a no-max column \u2014 loads on first visit. It says what it is not: not a report card, not grading advice \u2014 arithmetic over what is written; the grade book never grades the teacher. The neighbors are named: Attendance Register marks who showed up, Syllabus Builder plans the course, the CGPA and Grade tools convert one student\u2019s number \u2014 nothing kept the term\u2019s marks; this one does.',
    intents: [
      'grade book template free',
      'teacher gradebook no signup',
      'weighted grade calculator grid',
      'class marks tracker printable',
      'grade average calculator by weight',
      'student marks sheet printable a4',
      'gradebook no account offline',
    ],
    features: [
      'A header with the course, the term and an optional owner line, carried onto the export and the printout',
      'Up to 40 students with stable color dots in manual order, and up to 20 assignments with a plain-number max and an optional weight',
      'A marks grid edited cell by cell \u2014 scores as free text or plain numbers, printed verbatim; a blank cell is not graded yet, never a zero',
      'Honest math: \u03A3(score \u00F7 max \u00D7 weight) \u00F7 \u03A3(weights) per student over the columns where the mark and the max both parse, the class mean per column, and a totals band of students, assignments, entered marks and blanks \u2014 a dash when the math cannot honestly run',
      'Amber flags counted, never blocking: duplicate student or assignment names, a score above its max kept as written, a blank or unparsable max sitting the column out, and weights half-written \u2014 blanks count as 1',
      'One renderer feeds the live preview, the zero-JavaScript HTML export, and the print path on A4 landscape with student rows kept whole and the header row repeating',
      'JSON export and import through a validator that refuses a defective file by name (\u201Cimport refused: student 5 has no name\u201D), never applied half-way',
      'Persists under kontivo-gradebook-v1 in this browser only, with a two-step erase naming the count and a first-visit sample (Algebra II \u2014 Period 3) that shows the flags working',
    ],
  },
]

export const Q26_GRADEBOOK_SEO_TITLES: Record<string, string> = {
  gradebook: 'Gradebook \u2014 the term\u2019s marks in one honest grid',
}

export const Q26_GRADEBOOK_SEO_DESCRIPTIONS: Record<string, string> = {
  gradebook:
    'Students down the side, assignments across the top \u2014 weighted averages over what is written, blanks never zero, A4 landscape print. Saves in this browser.',
}
