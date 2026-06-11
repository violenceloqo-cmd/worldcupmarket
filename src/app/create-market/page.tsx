import { CreateMarketForm } from "@/components/markets/CreateMarketForm";

export const metadata = { title: "Create Market" };

export default function CreateMarketPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold mb-2">Create a Market</h1>
      <p className="text-sm text-muted mb-8">
        Propose a new prediction market. An admin will review it before it goes live.
      </p>
      <CreateMarketForm />
    </div>
  );
}
