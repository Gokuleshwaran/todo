import { healthSchema, type Health } from "@todo/shared";

const scaffold: Health = healthSchema.parse({ status: "ok" });

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-2 p-8">
      <h1 className="text-3xl font-semibold tracking-tight">Daily Work Todo</h1>
      <p className="text-sm opacity-70">Scaffold status: {scaffold.status}</p>
    </main>
  );
}
