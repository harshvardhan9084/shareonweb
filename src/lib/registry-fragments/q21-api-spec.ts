import type { AppDef } from '@/lib/registry'

// Q21's round checked the full 279-tool catalog before anything was written,
// and the API-contract job came back unclaimed. API Tester sends real
// requests and shows what came back; JSON Schema Tool validates payloads;
// Schema Studio draws the database; curl-to-fetch translates commands —
// nobody on the bench designs the contract itself. This one does, before any
// code exists to break it.

export const Q21_API_APPS: AppDef[] = [
  {
    id: 'api-spec',
    name: 'API Spec Studio',
    category: 'developer',
    status: 'live',
    kind: 'instant',
    tagline:
      'Design a REST API contract as OpenAPI 3.0.3 before any code runs: paths, methods, parameters and examples, then export YAML, JSON and a zero-JavaScript docs page.',
    description:
      'API Spec Studio designs the contract before anything runs against it. The meta panel names the API \u2014 title, version, a description, and a base URL validated as https \u2014 and the path list holds up to forty paths, each starting with a slash and carrying up to five operations across get, post, put, patch and delete. Every operation carries an optional operationId, a summary, up to ten parameters (the name, where it lives \u2014 query, path or header \u2014 a required flag and a type), a request-body toggle with one example JSON validated when non-empty and capped at 4,000 characters, and up to eight responses with a three-digit status, a description and an optional example. One renderer lays every endpoint out as a card \u2014 a method badge in its own color, the path, a parameter table, the examples as code blocks \u2014 and that renderer has three consumers: the live docs preview, the standalone HTML export and the print pages, so the docs you look at are the docs you get. Three exports leave the tab: the spec as OpenAPI 3.0.3 YAML written by a hand-rolled serializer with no yaml dependency, the same spec as JSON, and one documentation page with inline styles and zero JavaScript that opens from disk or any static host. The spec persists under kontivo-api-spec-v1 in this browser: no account, no sync, and nothing here sends a request \u2014 designing is the job, firing is someone else\u2019s. The neighbors are named: API Tester sends real requests and shows what came back, JSON Schema Tool validates payloads, Schema Studio draws the database, and curl-to-fetch translates commands \u2014 nobody here designed the contract itself, so this one does.',
    icon: 'api',
    intents: [
      'openapi editor online free',
      'design rest api spec in browser',
      'openapi yaml generator no signup',
      'api documentation builder',
      'create openapi 3.0 contract',
      'rest api design tool free',
      'swagger spec editor online',
    ],
    features: [
      'API meta panel: title, version, a description, and a base URL validated as https \u2014 carried into the spec as written and flagged in the docs when it is not https',
      'Up to forty paths, each starting with a slash and reorderable; up to five operations per path across get, post, put, patch and delete \u2014 the caps named when they bind',
      'Per operation: an optional operationId, a summary, up to ten parameters (name, in query/path/header, a required flag, and a string/integer/number/boolean type)',
      'A request-body toggle with one example JSON, validated as JSON when non-empty and capped at 4,000 characters; up to eight responses per operation with a three-digit status, a description and an optional example \u2014 rows without a valid code are flagged, never faked',
      'One renderer feeds the live preview, the standalone export and the print pages \u2014 endpoint cards with per-method badges, parameter tables and escaped code examples, so the docs you look at are the docs you get',
      'Three exports: OpenAPI 3.0.3 YAML from a hand-rolled serializer (no yaml dependency), the same spec as JSON, and one documentation page with inline styles and zero JavaScript with a contents list and anchor links',
      'Copy the YAML to the clipboard; every download is named from the API title',
      'The spec persists under kontivo-api-spec-v1 in this browser only, with a two-step Clear everything; a two-path Task Notes API sample loads on first visit so the shape is visible before you type a word',
    ],
  },
]

export const Q21_API_SPEC_SEO_TITLES: Record<string, string> = {
  'api-spec': 'API Spec Studio — design an OpenAPI contract in your browser',
}

export const Q21_API_SPEC_SEO_DESCRIPTIONS: Record<string, string> = {
  'api-spec':
    'Design a REST API contract as OpenAPI 3.0.3 in your browser: paths, methods, parameters and examples, exported as YAML, JSON and a zero-JavaScript docs page. No account; the spec saves in this browser.',
}
