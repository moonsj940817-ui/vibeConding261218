import type { Metadata } from "next";
import { PlayScreen } from "@/components/game/PlayScreen";

export const metadata: Metadata = {
  title: "Play · SKY STRIKER",
};

export default function PlayPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-black">
      <PlayScreen />
    </main>
  );
}
