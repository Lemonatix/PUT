import LoginForm from "@/components/LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto mt-16 max-w-xs space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Anmelden</h1>
        <p className="text-sm text-black/55 dark:text-white/55">PUT ist privat.</p>
      </div>
      <LoginForm next={next ?? "/"} />
    </div>
  );
}
