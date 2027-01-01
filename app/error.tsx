"use client";

import { useEffect } from "react";
import { MessageState } from "@/components/news/message-state";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="page-width pt-6">
      <MessageState heading="h1" title="This page didn't load" actions={<Button className="h-12 px-6 text-base" onClick={reset}>Try again</Button>}>
        Something went wrong on our side.
      </MessageState>
    </div>
  );
}
