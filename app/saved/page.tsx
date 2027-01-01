import type { Metadata } from "next";
import { LibraryList } from "@/components/library/library-list";
import { PageHeader } from "@/components/news/page-header";

export const metadata: Metadata = { title: "Saved stories", robots: { index: false } };

export default function Page() {
  return (
    <div className="page-width">
      <PageHeader title="Saved stories" />
      <LibraryList name="bookmarks" />
    </div>
  );
}
