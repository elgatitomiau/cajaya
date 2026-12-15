import { PosTerminal } from "@/components/PosTerminal";
import { getDailySummary } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialSummary = await getDailySummary();
  return <PosTerminal initialSummary={initialSummary} />;
}
