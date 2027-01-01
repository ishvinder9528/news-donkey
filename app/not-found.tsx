import Link from "next/link";
import { MessageState } from "@/components/news/message-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="page-width pt-6">
      <MessageState heading="h1" title="Page not found" actions={<Button asChild className="h-12 px-6 text-base"><Link href="/">Go to the front page</Link></Button>}>
        The address may be mistyped, or the page may have moved.
      </MessageState>
    </div>
  );
}
