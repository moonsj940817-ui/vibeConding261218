"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Props {
  open: boolean;
  onResume: () => void;
  onRestart: () => void;
}

/** 일시정지 (PRD 5). Esc나 바깥 클릭으로 닫으면 재개 */
export function PauseDialog({ open, onResume, onRestart }: Props) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onResume()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xs">
        <DialogHeader>
          <DialogTitle className="font-mono tracking-widest">PAUSED</DialogTitle>
          <DialogDescription>Esc를 누르면 바로 이어서 할 수 있어요.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Button autoFocus onClick={onResume}>
            계속하기
          </Button>
          <Button variant="outline" onClick={onRestart}>
            처음부터 다시
          </Button>
          <Button variant="ghost" nativeButton={false} render={<Link href="/" />}>
            타이틀로
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
