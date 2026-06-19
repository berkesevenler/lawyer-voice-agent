import { StaffNav } from "@/components/StaffNav";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#fcfcfd]">
      <StaffNav />
      <main className="lg:pl-60">
        <div className="mx-auto w-full max-w-6xl px-6 py-8 sm:px-8 lg:py-10">{children}</div>
      </main>
    </div>
  );
}
