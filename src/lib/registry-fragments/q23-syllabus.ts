import type { AppDef } from '@/lib/registry'

// Q23's tool: the syllabus builder. The round checked the full 289-tool
// catalog before anything was written, and the write-the-course job came
// back unclaimed. The neighbors were checked and named: Study Planner plans
// the student's own week, Flashcards drill recall, Quiz Generator writes
// questions, Grade Calculator computes a score after the fact — nothing
// wrote the course itself: the weeks, the readings, the assessments with
// weights that must sum, so the job was free and the tool moved in.

export const Q23_SYLLABUS_APPS: AppDef[] = [
  {
    id: 'syllabus',
    name: 'Syllabus Builder',
    category: 'documents',
    status: 'live',
    kind: 'instant',
    icon: 'school',
    tagline:
      'Write the course before it runs \u2014 weeks with readings, assessments with weights that sum live, a grading scale checked for order \u2014 and export it as one script-free HTML file.',
    description:
      'Syllabus Builder writes the course down before it runs, in one tab. The header names the course, its code, the term as free text (\u201CAutumn term \u2014 field sessions meet Saturdays\u201D \u2014 no date picker, the syllabus prints it as typed), the instructor, an optional footer contact line and a description. Up to sixteen weeks, each a label, a topic, up to four readings and a note, printed in row order \u2014 a summer course with six weeks and a term with sixteen both fit, and the rows swap whole so a week that moves prints where you moved it. Up to twelve assessments, each a name, a weight as free text (\u201C15\u201D, \u201C15%\u201D, or words \u2014 what parses sums live, what doesn\u2019t counts \u201Cas written\u201D, never a made-up number), a week reference as free text and a note; the weights banner keeps the arithmetic live \u2014 \u201Csums to 95% \u00B7 5% open\u201D or \u201Csums to 110% \u00B7 10% over\u201D \u2014 flagged amber, counted, never silently rebalanced. A five-band grading scale, editable in place \u2014 the scale is the course\u2019s own, not this tool\u2019s opinion \u2014 with cutoffs checked for descending order and a scale that climbs flagged, never fixed. One renderer draws every section and feeds every consumer: the live preview, the standalone HTML export with zero JavaScript \u2014 header, the week-by-week with its readings, the assessment table with its sum line, the grading bands, and a footer saying the file carries no script \u2014 plus a print path on A4 portrait. The syllabus persists under kontivo-syllabus-v1 in this browser: no account, no sync. A ten-week field-botany course \u2014 readings with page ranges, five assessments deliberately summing to 85% so the \u201C15% open\u201D arithmetic shows itself before you type \u2014 loads on first visit. The neighbors are named: Study Planner plans the student\u2019s own week, Flashcards drill recall, Quiz Generator writes questions, Grade Calculator computes a score after the fact; nothing wrote the course itself; this one does.',
    intents: [
      'syllabus template free editable',
      'course outline maker for teachers',
      'course syllabus creator no signup',
      'semester week by week planner template',
      'assessment weight calculator course',
      'grading scale builder percentages',
      'printable course syllabus html export',
    ],
    features: [
      'A course header: title, code, term as free text \u2014 you type exactly what you mean \u2014 instructor, an optional footer contact line and a description',
      'Up to 16 weeks, each a label, a topic, up to 4 readings and a note, printed in row order; rows swap whole, so a week that moves prints where you moved it',
      'Up to 12 assessments, each a name, a weight as free text (\u201C15\u201D, \u201C15%\u201D, or words), a week reference as free text and a note; what parses sums live, what doesn\u2019t counts as written, never a made-up number',
      'The weights banner: \u201Csums to 95% \u00B7 5% open\u201D or \u201Csums to 110% \u00B7 10% over\u201D \u2014 flagged amber, counted, never silently rebalanced; the fix is yours to make',
      'A five-band grading scale editable in place \u2014 the scale is the course\u2019s own \u2014 with cutoffs checked for descending order and a climbing scale flagged, never fixed',
      'One renderer feeds the live preview and the HTML export \u2014 the syllabus you look at is the syllabus you get',
      'The export is one standalone HTML file with zero JavaScript \u2014 header, weeks, assessments with the sum line, grading bands, every string escaped, working opened straight from disk \u2014 plus a print path on A4 portrait',
      'The syllabus persists under kontivo-syllabus-v1 in this browser only, with a two-step Clear everything and a ten-week field-botany sample \u2014 weights deliberately summing to 85% \u2014 that loads on first visit',
    ],
  },
]

export const Q23_SYLLABUS_SEO_TITLES: Record<string, string> = {
  syllabus: 'Syllabus Builder — write the course before it runs',
}

export const Q23_SYLLABUS_SEO_DESCRIPTIONS: Record<string, string> = {
  syllabus:
    'Write the course down before it runs \u2014 up to 16 weeks with readings, 12 assessments whose weights sum live (open and over shares named, never rebalanced), and a grading scale checked for order \u2014 and export one script-free HTML file. No account; the syllabus saves in this browser.',
}
