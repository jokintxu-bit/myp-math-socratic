import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { KnowledgeMap } from "@/components/KnowledgeMap";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <KnowledgeMap />
      <AppFooter />
    </div>
  );
}
