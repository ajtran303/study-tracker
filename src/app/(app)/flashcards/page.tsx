"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { FlashcardDeck } from "@/components/flashcards/flashcard-deck";

export default function FlashcardsPage() {
  const [mode, setMode] = useState<"review" | "browse">("review");

  return (
    <div className="mx-auto max-w-lg space-y-6 px-4 py-6">
      <h1 className="text-2xl font-bold tracking-tight">Flashcards</h1>

      <Tabs value={mode} onValueChange={(v) => setMode(v as "review" | "browse")}>
        <TabsList className="w-full grid grid-cols-2">
          <TabsTrigger value="review">Review</TabsTrigger>
          <TabsTrigger value="browse">Browse</TabsTrigger>
        </TabsList>
        <TabsContent value="review">
          <FlashcardDeck mode="review" />
        </TabsContent>
        <TabsContent value="browse">
          <FlashcardDeck mode="browse" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
