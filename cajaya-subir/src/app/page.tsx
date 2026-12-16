import { PosTerminal } from "@/components/PosTerminal";
import { getAllTransactions } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialTransactions = await getAllTransactions();
  return <PosTerminal initialTransactions={initialTransactions} />;
}
