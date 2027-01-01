import { NotePage } from "@/components/note-page";

export default async function Page({ params }: PageProps<"/documents/[documentId]">) {
  return <NotePage id={decodeURIComponent((await params).documentId)} ai={!!process.env.GROQ_API_KEY} />;
}
