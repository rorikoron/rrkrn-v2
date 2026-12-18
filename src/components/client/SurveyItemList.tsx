"use client";
import clsx from "clsx";
import Image from "next/image";
import { useOptimistic, useState, useTransition } from "react";
import { castVote } from "@/app/survey/actions";
import type { Souvenir } from "@/data/souvenirs";
import {
    applyVote,
    formatSigned,
    score,
    SurveyItemState,
    toggleChoice,
    type Tally,
    type VoteChoice,
} from "@/lib/survey";
import { playVoteBurst } from "@/lib/voteBurst";

const EMPTY_STATE: SurveyItemState = { tally: { good: 0, bad: 0 }, mine: null };

/** メーターの片側のマス数。左が bad、右が good */
const METER_HALF = 5;

export default function SurveyItemList({
    items,
    states,
}: {
    items: Souvenir[];
    states: Record<string, SurveyItemState>;
}) {
    return (
        <ul className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
            {items.map((item, i) => (
                <SurveyItem
                    key={item.id}
                    item={item}
                    index={i}
                    initial={states[item.id] ?? EMPTY_STATE}
                />
            ))}
        </ul>
    );
}

function SurveyItem({
    item,
    index,
    initial,
}: {
    item: Souvenir;
    index: number;
    initial: SurveyItemState;
}) {
    // サーバーが返した最新の状態。押した直後は useOptimistic で先に画面へ出し、返事が来たら置き換える
    const [state, setState] = useState(initial);
    const [optimistic, setOptimistic] = useOptimistic(state, applyVote);
    const [pending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);
    // 投票するたびに増やし、メーターを跳ねさせる。0 なら跳ねない
    const [bump, setBump] = useState(0);

    const vote = (clicked: VoteChoice, button: HTMLElement) => {
        const next = toggleChoice(optimistic.mine, clicked);

        // y なら +1、n なら -1 がボタンから弾ける。取り消しのときは出さない
        if (next) playVoteBurst(button, next);
        setBump((n) => (next ? n + 1 : 0));

        setError(null);
        startTransition(async () => {
            setOptimistic(next);
            const result = await castVote(item.id, next);
            if (result.ok) setState(result.state);
            else setError(result.message);
        });
    };

    return (
        <li className="min-w-0 flex flex-col rounded-md border-2 border-primary/60 bg-surface text-foreground overflow-hidden">
            {/* 画像欄。詳細ページの画像ビューアと同じピンクのドット面に、ステッカーを置く */}
            <div className="bg-primary dot-grid-white p-2 md:p-3">
                <div className="font-mono flex justify-between gap-2 text-[11px] tracking-wider">
                    <span className="shrink-0">{String(index + 1).padStart(2, "0")}</span>
                    <span className="truncate">{item.id}</span>
                </div>
                <div className="aspect-square relative mt-1">
                    <Image
                        src={item.image}
                        // 名前がすぐ後ろにあるので読み上げが重複しないよう空にする
                        alt=""
                        fill
                        className="object-contain p-1 md:p-2"
                        unoptimized
                    />
                </div>
            </div>

            <div className="flex-1 flex flex-col px-3 md:px-4 pt-3 pb-3">
                <h2
                    className={clsx(
                        // 「ゴマクッキー（サクサ/ク）」のように変な所で折れないよう、文節で折り返す
                        "font-bold md:text-lg leading-snug [word-break:auto-phrase]",
                        "after:block after:w-6 after:h-[3px] after:mt-2 after:rounded-full after:bg-primary-strong"
                    )}
                >
                    {item.name}
                </h2>

                {/* 名前が2行になっても、メーターとボタンはカードの下端にそろえる */}
                <div className="mt-auto">
                    <Meter tally={optimistic.tally} bump={bump} />

                    {/* ターミナルの問いかけ風。y/n で答える。狭い画面では問いかけを1行に置き、ボタンをその下に並べる */}
                    <div
                        role="group"
                        aria-label={`${item.name}、Like it?`}
                        className="font-mono flex flex-wrap items-center gap-1.5 mt-3 text-sm"
                    >
                        <span aria-hidden className="max-sm:basis-full sm:mr-auto text-muted">
                            &gt; Like it?
                        </span>
                        {/* メーターの向き (左が bad、右が good) にそろえて n、y の順。
                            離れないようにまとめ、入りきらないときは一緒に次の行へ送る */}
                        <span className="flex gap-1.5">
                            {(["bad", "good"] as const).map((choice) => (
                                <AnswerButton
                                    key={choice}
                                    keyLabel={choice === "good" ? "y" : "n"}
                                    label={choice}
                                    selected={optimistic.mine === choice}
                                    disabled={pending}
                                    onClick={(button) => vote(choice, button)}
                                />
                            ))}
                        </span>
                    </div>
                    <p aria-live="polite" className="font-mono text-xs text-primary-ink font-bold mt-1 empty:hidden">
                        {error && `! ${error}`}
                    </p>
                </div>
            </div>
        </li>
    );
}

/**
 * スコア (good - bad) のメーター。真ん中が 0 で、プラスなら右へ緑、マイナスなら左へ赤が伸びる。
 * スコア 1 につき 1 マス。マスが足りない分は端で止め、正確な値は横の数字で見せる
 */
function Meter({ tally, bump }: { tally: Tally; bump: number }) {
    const value = score(tally);
    const cells = Math.min(Math.abs(value), METER_HALF);

    // distance は真ん中からの距離 (1〜)。いちばん外側の埋まったマスだけ跳ねさせる
    const cell = (filled: boolean, color: string, distance: number, key: string) => {
        const bumping = bump > 0 && filled && distance === cells;
        return (
            <span
                key={bumping ? `${key}-${bump}` : key}
                className={clsx(
                    "h-2 flex-1 rounded-[1px] transition-colors",
                    filled ? color : "bg-primary-wash",
                    bumping && "meter-bump"
                )}
            />
        );
    };

    return (
        <div className="font-mono text-xs mt-4 flex items-center gap-2">
            <span className="text-muted">score</span>
            <span aria-hidden className="flex-1 flex items-center gap-[2px]">
                {/* 左半分 (bad)。真ん中寄りから埋める */}
                {Array.from({ length: METER_HALF }, (_, i) =>
                    cell(value < 0 && i >= METER_HALF - cells, "bg-bad", METER_HALF - i, `l${i}`)
                )}
                {/* 0 の目盛り */}
                <span className="w-[2px] h-3 bg-foreground/60 mx-[1px]" />
                {Array.from({ length: METER_HALF }, (_, i) =>
                    cell(value > 0 && i < cells, "bg-good", i + 1, `r${i}`)
                )}
            </span>
            <span
                key={bump}
                className={clsx(
                    "tabular-nums text-right min-w-[3ch] font-bold",
                    bump > 0 && "score-bump",
                    value > 0 ? "text-good-ink" : value < 0 ? "text-bad-ink" : "text-muted"
                )}
            >
                <span className="sr-only">スコア </span>
                {formatSigned(value)}
                <span className="sr-only">
                    {" "}
                    (good {tally.good}、bad {tally.bad})
                </span>
            </span>
        </div>
    );
}

function AnswerButton({
    keyLabel,
    label,
    selected,
    disabled,
    onClick,
}: {
    keyLabel: string;
    label: string;
    selected: boolean;
    disabled: boolean;
    onClick: (button: HTMLElement) => void;
}) {
    return (
        <button
            type="button"
            aria-label={label}
            aria-pressed={selected}
            disabled={disabled}
            onClick={(e) => onClick(e.currentTarget)}
            className={clsx(
                "shrink-0 size-8 grid place-items-center border-2 cursor-pointer transition-colors",
                selected
                    ? "bg-foreground text-surface border-foreground font-bold"
                    : "border-foreground hover:bg-primary",
                "disabled:cursor-wait"
            )}
        >
            {keyLabel}
        </button>
    );
}
