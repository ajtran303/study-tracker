import { describe, it, expect } from "vitest";
import { FlashcardUploadSchema } from "@/lib/schemas/flashcard";

describe("FlashcardUploadSchema", () => {
  it("accepts valid payload", () => {
    const result = FlashcardUploadSchema.safeParse({
      topicId: "topic-1",
      cards: [{ front: "Q1", back: "A1" }],
    });
    expect(result.success).toBe(true);
  });

  it("accepts replace=true", () => {
    const result = FlashcardUploadSchema.safeParse({
      topicId: "topic-1",
      cards: [{ front: "Q1", back: "A1" }],
      replace: true,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.replace).toBe(true);
    }
  });

  it("accepts replace=false", () => {
    const result = FlashcardUploadSchema.safeParse({
      topicId: "topic-1",
      cards: [{ front: "Q1", back: "A1" }],
      replace: false,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.replace).toBe(false);
    }
  });

  it("defaults replace to false when omitted", () => {
    const result = FlashcardUploadSchema.safeParse({
      topicId: "topic-1",
      cards: [{ front: "Q1", back: "A1" }],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.replace).toBe(false);
    }
  });

  it("accepts multiple cards", () => {
    const result = FlashcardUploadSchema.safeParse({
      topicId: "topic-1",
      cards: [
        { front: "Q1", back: "A1" },
        { front: "Q2", back: "A2" },
        { front: "Q3", back: "A3" },
      ],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.cards).toHaveLength(3);
    }
  });

  it("rejects missing topicId", () => {
    const result = FlashcardUploadSchema.safeParse({
      cards: [{ front: "Q1", back: "A1" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty cards array", () => {
    const result = FlashcardUploadSchema.safeParse({
      topicId: "topic-1",
      cards: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects card with empty front", () => {
    const result = FlashcardUploadSchema.safeParse({
      topicId: "topic-1",
      cards: [{ front: "", back: "A1" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects card with empty back", () => {
    const result = FlashcardUploadSchema.safeParse({
      topicId: "topic-1",
      cards: [{ front: "Q1", back: "" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects card missing front field", () => {
    const result = FlashcardUploadSchema.safeParse({
      topicId: "topic-1",
      cards: [{ back: "A1" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects card missing back field", () => {
    const result = FlashcardUploadSchema.safeParse({
      topicId: "topic-1",
      cards: [{ front: "Q1" }],
    });
    expect(result.success).toBe(false);
  });
});
