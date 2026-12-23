"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyButton({ text, children }: { text: string; children: string }) {
  const [result, setResult] = useState("");
  return (
    <>
      <Button
        size="xl"
        variant="outline"
        pill
        className="min-h-11 w-full min-[450px]:w-auto min-[450px]:px-7"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setResult("Copied. Paste it into any email.");
          } catch {
            setResult("That didn’t copy. Please select the questions above instead.");
          }
        }}
      >
        {children}
      </Button>
      <p role="status" className="min-h-7 w-full text-base leading-7">{result}</p>
    </>
  );
}
