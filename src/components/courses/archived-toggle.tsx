"use client";

import { Button } from "@/components/ui/button";
import { Archive } from "lucide-react";

interface ArchivedToggleProps {
  showArchived: boolean;
  onToggle: () => void;
  loading?: boolean;
}

export function ArchivedToggle({
  showArchived,
  onToggle,
  loading,
}: ArchivedToggleProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onToggle}
      disabled={loading}
      className="text-muted-foreground"
    >
      <Archive className="mr-2 h-4 w-4" />
      {showArchived ? "Hide Archived" : "Show Archived"}
    </Button>
  );
}
