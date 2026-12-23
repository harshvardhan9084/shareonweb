import type { AppDef } from '@/lib/registry'

// Q22's tool: the meal plan studio. The round checked the full 279-tool
// catalog before anything was written, and the week-feeding job came back
// unclaimed. The neighbors were checked and named: Recipe Converter turns
// one recipe's cups into grams and scales one ingredient line at a time,
// Expense Tracker keeps score of food money after it is spent, and Event
// Planner runs ONE event's dashboard — nothing here planned the week's meals
// and walked anybody out the door with one grocery list, so the job was free
// and the tool moved in.

export const Q22_MEAL_APPS: AppDef[] = [
  {
    id: 'meal-plan',
    name: 'Meal Plan Studio',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    tagline:
      'Plan a week of meals from your own recipe library, scale every quantity by servings, and walk out with one grocery list.',
    description:
      'Meal Plan Studio plans the week before it happens, in one tab. The plan header names the title, the week as free text (\u201CWeek of 4 January\u201D \u2014 no calendar picker, you type exactly what you mean and the plan prints it as typed), a household line, and an optional footer contact line. The recipe library holds up to thirty recipes, each with a name, a base servings count between 1 and 24, up to fifteen ingredients \u2014 free-text quantities (2, 1.5, 1 1/2 and \u00BD all parse; \u201Cto taste\u201D stays as written), a unit, an item, and a produce, proteins, dairy, pantry, frozen or other aisle \u2014 and a short note; recipes collapse, duplicate and delete, and both caps are named where they bind. The week grid is seven days by four meal slots \u2014 Monday to Sunday across breakfast, lunch, dinner and snack \u2014 twenty-eight slots, each holding one recipe and a servings count from 1 to 24; empty slots stay honest, and the filled count reads \u201C18 of 28 slots filled\u201D. The grocery list is computed live from all of it: every assigned slot scales its recipe\u2019s lines by servings \u00F7 base servings (\u00D7\u00BC to \u00D724 across the caps), lines merge by item and unit across the week, parseable quantities sum, and quantities that never became numbers are listed verbatim, joined with \u201C + \u201D, and flagged \u201Cqty as written\u201D. Output is grouped by aisle in a fixed order, each aisle with its line subtotal. One renderer draws the header, the week grid and every recipe card and feeds the live preview, the export and the print path, so the plan you look at is the plan you get. The export is one standalone HTML file with zero JavaScript: the plan header, the week grid, every recipe card at base servings with its schedule note, and the grocery list by aisle, everything escaped, and a footer that says the file carries no script. The plan persists under kontivo-meal-plan-v1 in this browser: no account, no sync. A \u201CWeek of 4 January\u201D sample with six recipes and eighteen filled slots loads on first visit so the shape is visible before you type. The neighbors are named: Recipe Converter turns one recipe\u2019s cups into grams one line at a time, Expense Tracker keeps score after the money is spent, and Event Planner runs one event\u2019s dashboard \u2014 this one plans the week\u2019s meals and walks you out the door with one list.',
    icon: 'utensils',
    intents: [
      'weekly meal planner',
      'meal plan with grocery list',
      'meal prep planner free',
      'weekly menu planner no signup',
      'grocery list from recipes',
      'meal plan printable html export',
      'plan a week of meals in browser',
    ],
    features: [
      'A plan header: title, the week as free text \u2014 no calendar picker, you type exactly what you mean \u2014 plus a household line and an optional footer contact line',
      'Up to thirty recipes, each with a name, a base servings count (1\u201324) and up to fifteen ingredients; recipes collapse, duplicate and delete, and both caps are named when they bind',
      'Ingredient quantities are free text: 2, 1.5, 1 1/2 and \u00BD all parse; anything else \u2014 \u201Cto taste\u201D \u2014 stays as written and is flagged \u201Cqty as written\u201D in the grocery list, never turned into a number',
      'A 7\u00D74 week grid \u2014 Monday to Sunday by breakfast, lunch, dinner, snack \u2014 each of the 28 slots holds one recipe and a servings count from 1 to 24; empty slots stay honest and the filled count is stated',
      'The grocery list computed live: quantities scale by servings \u00F7 base servings (\u00D7\u00BC\u2013\u00D724), lines merge by item and unit across the week, and output is grouped by aisle in a fixed order with a per-aisle line subtotal',
      'One renderer feeds the live preview, the export and the print path \u2014 the plan you look at is the plan you get',
      'One standalone HTML export with zero JavaScript: plan header, week grid, recipe cards at base servings with their schedule notes, and the grocery list by aisle, everything escaped',
      'The plan persists under kontivo-meal-plan-v1 in this browser only, with a two-step Clear everything; a Week of 4 January sample with six recipes and eighteen filled slots loads on first visit',
    ],
  },
]

export const Q22_MEAL_PLAN_SEO_TITLES: Record<string, string> = {
  'meal-plan': 'Meal Plan Studio — a week of meals and one grocery list',
}

export const Q22_MEAL_PLAN_SEO_DESCRIPTIONS: Record<string, string> = {
  'meal-plan':
    'Plan a week of meals from your recipe library, scale every quantity by servings, and get one grocery list merged by aisle — exported as a script-free HTML file. No account; the plan saves in this browser.',
}
