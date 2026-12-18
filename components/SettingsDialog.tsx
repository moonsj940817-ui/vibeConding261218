"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { DIFFICULTIES, DIFFICULTY_ORDER, type Difficulty } from "@/game/difficulty";
import { updateSettings, useSettings } from "@/lib/storage";

const difficultyItems = DIFFICULTY_ORDER.map((d) => ({ value: d, label: DIFFICULTIES[d].label }));

function Row({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={htmlFor} className="text-sm">
        {label}
      </label>
      {children}
    </div>
  );
}

/** 설정 (PRD 5): 난이도, 볼륨, 효과음/BGM, 화면 흔들림, CRT 필터. 바로 저장된다 */
export function SettingsDialog() {
  const s = useSettings();

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="lg" />}>설정</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>설정</DialogTitle>
          <DialogDescription>바꾼 내용은 바로 저장되고, 난이도는 다음 판부터 적용돼요.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <Row label="난이도">
            <Select
              items={difficultyItems}
              value={s.difficulty}
              onValueChange={(v) => v && updateSettings({ difficulty: v as Difficulty })}
            >
              <SelectTrigger className="w-32" aria-label="난이도">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {difficultyItems.map((d) => (
                  <SelectItem key={d.value} value={d.value}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
          <p className="-mt-2 text-xs text-muted-foreground">
            시작 잔기 {DIFFICULTIES[s.difficulty].lives} · 적 탄속 ×{DIFFICULTIES[s.difficulty].bulletSpeed}
          </p>

          <Row label={`볼륨 ${s.volume}`}>
            <Slider
              className="w-40"
              aria-label="볼륨"
              min={0}
              max={100}
              step={5}
              value={[s.volume]}
              onValueChange={(v) => updateSettings({ volume: Array.isArray(v) ? v[0] : v })}
            />
          </Row>
          <Row label="효과음" htmlFor="sfx">
            <Switch id="sfx" checked={s.sfx} onCheckedChange={(sfx) => updateSettings({ sfx })} />
          </Row>
          <Row label="배경음악" htmlFor="bgm">
            <Switch id="bgm" checked={s.bgm} onCheckedChange={(bgm) => updateSettings({ bgm })} />
          </Row>
          <Row label="화면 흔들림" htmlFor="shake">
            <Switch id="shake" checked={s.shake} onCheckedChange={(shake) => updateSettings({ shake })} />
          </Row>
          <Row label="CRT 스캔라인 필터" htmlFor="crt">
            <Switch id="crt" checked={s.crt} onCheckedChange={(crt) => updateSettings({ crt })} />
          </Row>
        </div>
      </DialogContent>
    </Dialog>
  );
}
