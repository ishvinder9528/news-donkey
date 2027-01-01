import Link from "next/link";
import { MessageState } from "@/components/news/message-state";
import { Button } from "@/components/ui/button";

export default function ArticleNotFound() {
  return (
      <MessageState
        heading="h1"
        title="This story is no longer here"
        actions={
          <>
            <Button asChild className="h-12 px-6 text-base"><Link href="/latest">Latest news</Link></Button>
            <Button asChild variant="outline" className="h-12 px-6 text-base"><Link href="/saved">Saved stories</Link></Button>
          </>
        }
      >
        Stories are kept for a week. If you saved it, your saved list still links to the publisher.
      </MessageState>
  );
}
