import type { Metadata } from "next";
import { LibraryList } from "@/components/library/library-list";
import { PageHeader } from "@/components/news/page-header";

export const metadata: Metadata = { title: "Reading history", robots: { index: false } };

export default function Page() {
  return (
    <div className="page-width">
      <PageHeader title="Reading history" />
      <LibraryList name="history" />
    </div>
  );
}
