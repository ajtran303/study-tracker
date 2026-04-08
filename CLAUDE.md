# Study Tracker — Claude Code Guide

## Quick Reference

- **Test**: `npm test` (vitest, 289 tests, runs in ~600ms)
- **Type check**: `npx tsc --noEmit`
- **Dev server**: `npm run dev`
- **Build**: `npm run build`

## Architecture

- Next.js App Router with route groups: `(auth)` for login, `(app)` for authenticated pages
- REST API under `src/app/api/v1/` with `{ data, error }` response envelope
- Prisma 7 with PostgreSQL, client generated to `src/generated/prisma/`
- NextAuth v5 with dual auth: browser sessions + Bearer JWT for API consumers
- Single-user model: registration locked after first user created

## Conventions

### API Routes
- Use `getAuthUser(req)` from `@/lib/api-helpers` for auth — returns null if unauthenticated
- Use `successResponse(data, status)` and `errorResponse(code, message, status)` for responses
- Validate request bodies with Zod schemas from `src/lib/schemas/`
- Verify resource ownership through `course.userId` joins (topics, assignments, exams, flashcards all go through their parent course)
- Next.js 15+: route params are `Promise<{ id: string }>` — must `await params`

### Data Model
- Topics map 1:1 to chapters (unique constraint on [courseId, chapter])
- Flashcards have per-card SM-2 fields (nextReviewAt, reviewInterval, easeFactor, repetitions)
- ExamTopic join table links exams to topics — drives exam-scoped SRS activation
- All date-only fields stored as noon UTC via `toNoonUTC()` to prevent timezone day-shifting
- Course status: ACTIVE/ARCHIVED. Topic status: NOT_STARTED/STARTED/DONE

### SRS Algorithm
- SM-2 in `src/lib/srs.ts`: `computeSrs({ quality, currentInterval, currentEaseFactor, currentRepetitions })`
- Quality 0-5: < 3 resets interval to 1 and repetitions to 0; >= 3 progresses
- Interval: 1 → 6 → Math.round(interval × easeFactor)
- EF floor: 1.3
- Exam-scoped: only cards for topics linked to UPCOMING exams appear in review

### Testing
- Vitest with globals enabled
- Mock pattern: `vi.hoisted()` for mock fns, `vi.mock("@/lib/prisma")`, `vi.mock("@/lib/api-helpers")`
- Route tests import handlers directly and call with `NextRequest`
- Integration tests use in-memory stores + real pure functions
- Use `vi.useFakeTimers()` + `vi.setSystemTime()` for date-dependent tests

### Frontend
- Mobile-first: bottom nav on mobile, sidebar on desktop
- All app pages are client components fetching from the API
- Auth gate in `(app)/layout.tsx` (server component) redirects to /login
- Study timer state in React context + localStorage
- shadcn/ui components in `src/components/ui/`
- Dark theme, oklch color system in globals.css

## Key Files
- `src/lib/srs.ts` — SM-2 algorithm
- `src/lib/api-helpers.ts` — Response helpers + auth
- `src/lib/schemas/import.ts` — Syllabus import validation
- `src/app/api/v1/flashcards/review/route.ts` — Exam-scoped SRS query
- `src/contexts/study-timer-context.tsx` — Timer state management
- `prisma/schema.prisma` — Full data model
