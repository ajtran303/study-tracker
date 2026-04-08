# Flashcard Upload Template

## Purpose

This template defines the expected JSON format for uploading flashcards to a topic in the Study Tracker app via `POST /api/v1/flashcards/upload`. Use this as a reference when generating flashcards from study notes, lecture content, or chapter summaries.

## Instructions for Claude

When given study notes, lecture content, or a chapter summary, create flashcards in the following JSON format. Each card should test one concept. Use clear, concise language on both sides. Aim for cards that are easy to review quickly but still capture the essential knowledge.

---

## JSON Schema

```json
{
  "topicId": "(required) string - the ID of the topic these flashcards belong to",
  "cards": [
    {
      "front": "(required) string - the question or prompt",
      "back": "(required) string - the answer or explanation"
    }
  ],
  "replace": "(optional) boolean - if true, deletes all existing cards for the topic first. Default: false"
}
```

### Field Details

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `topicId` | Yes | string | The ID of the topic these flashcards belong to. Get this from the Study Tracker app or API. |
| `cards` | Yes | array (min 1) | Array of flashcard objects. Must contain at least one card. |
| `cards[].front` | Yes | string | The question, term, or prompt shown on the front of the card. |
| `cards[].back` | Yes | string | The answer, definition, or explanation shown on the back of the card. |
| `replace` | No | boolean | Whether to replace all existing flashcards for the topic. Default: `false`. |

---

## Example

```json
{
  "topicId": "clxyz123abc",
  "cards": [
    {
      "front": "What is TCP?",
      "back": "Transmission Control Protocol — a connection-oriented transport layer protocol that provides reliable, ordered delivery of data between applications."
    },
    {
      "front": "What is the difference between TCP and UDP?",
      "back": "TCP is connection-oriented and guarantees delivery with error checking and ordering. UDP is connectionless, faster, but does not guarantee delivery or ordering."
    },
    {
      "front": "What port does HTTPS use by default?",
      "back": "Port 443"
    },
    {
      "front": "What is a subnet mask?",
      "back": "A 32-bit number that divides an IP address into network and host portions, determining which part of the address identifies the network and which part identifies the device."
    }
  ],
  "replace": false
}
```

---

## Tips for Creating Good Flashcards

- **One concept per card.** Do not combine multiple facts into a single card. If a topic has five key points, make five cards.
- **Keep the front side as a clear question.** Avoid vague prompts. "What is TCP?" is better than "TCP".
- **Keep the back side concise but complete.** Include enough detail to confirm understanding without overwhelming the reviewer.
- **Use the minimum information principle.** Break complex topics into multiple simple cards rather than one dense card.
- **Include examples where helpful.** A short example can make an abstract concept concrete.
- **For definitions**, put the term on the front and the definition on the back.
- **For processes**, break each step into its own card. For example, "What is step 1 of the TCP handshake?" rather than listing all steps on one card.
- **For comparisons**, create separate cards for each item and a card that asks about the differences.

---

## Replacing vs. Appending

The `replace` field controls how new cards interact with existing ones for the same topic.

- **`replace: false`** (default) -- Adds the new cards alongside any existing flashcards for the topic. Use this when adding supplementary cards or building up a deck incrementally.
- **`replace: true`** -- Deletes ALL existing flashcards for the topic first, then creates the new ones. Use this when regenerating a complete deck from updated notes. Note that this resets all spaced repetition progress for the topic's cards.

---

## Finding the topicId

You need a valid `topicId` to upload flashcards. There are two ways to get it from the API:

**Option 1 -- Get full course details (includes topics with IDs):**

```bash
curl https://your-app.com/api/v1/courses/{courseId} \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

The response includes a `topics` array where each topic has an `id` field.

**Option 2 -- List topics for a course directly:**

```bash
curl https://your-app.com/api/v1/courses/{courseId}/topics \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

Returns a list of topics with their IDs, titles, and chapter numbers.

---

## API Usage

```bash
curl -X POST https://your-app.com/api/v1/flashcards/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d @flashcards.json
```

On success, the endpoint returns the created flashcards with their generated IDs and initial spaced repetition metadata (ease factor of 2.5, zero repetitions).
