import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { TeacherDashboard } from "@/components/TeacherDashboard";

export default function TeacherPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <TeacherDashboard />
      <AppFooter />
    </div>
  );
}
