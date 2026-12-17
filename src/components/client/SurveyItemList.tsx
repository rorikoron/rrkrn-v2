"use client";
import clsx from "clsx";
import Image from "next/image";
import { useOptimistic, useState, useTransition } from "react";
import { castVote } from "@/app/survey/actions";
import type { Souvenir } from "@/data/souvenirs";
import { applyVote, goodRatio, SurveyItemState, toggleChoice, type VoteChoice } from "@/lib/survey";

const EMPTY_STATE: SurveyItemState = { tally: { good: 0, bad: 0 }, mine: null };

export default function SurveyItemList({
    items,
    states,
}: {
    items: Souvenir[];
    states: Record<string, SurveyItemState>;
}) {
    return (
        <ul className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
            {items.map((item) => (
                <SurveyItem key={item.id} item={item} initial={states[item.id] ?? EMPTY_STATE} />
            ))}
        </ul>
    );
}

function SurveyItem({ item, initial }: { item: Souvenir; initial: SurveyItemState }) {
    // サーバーが返した最新の状態。押した直後は useOptimistic で先に画面へ出し、返事が来たら置き換える
    const [state, setState] = useState(initial);
    const [optimistic, setOptimistic] = useOptimistic(state, applyVote);
    const [pending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    const vote = (clicked: VoteChoice) => {
        const next = toggleChoice(optimistic.mine, clicked);
        setError(null);
        startTransition(async () => {
            setOptimistic(next);
            const result = await castVote(item.id, next);
            if (result.ok) setState(result.state);
            else setError(result.message);
        });
    };

    const ratio = goodRatio(optimistic.tally);
    const total = optimistic.tally.good + optimistic.tally.bad;

    return (
        <li className="min-w-0 flex flex-col p-2 md:p-3 rounded-md border-2 border-primary/60 bg-surface/60 text-foreground">
            {/* 画像は白フチ付きの透過ステッカー。明るいテーマでもフチが見えるよう影を落とす */}
            <div className="aspect-square relative">
                <Image
                    src={item.image}
                    // 名前がすぐ後ろにあるので読み上げが重複しないよう空にする
                    alt=""
                    fill
                    className="object-contain drop-shadow-[0_2px_4px_rgb(0_0_0/0.25)]"
                    unoptimized
                />
            </div>
            <h2 className="font-bold mx-1 mt-3 md:text-lg line-clamp-2">{item.name}</h2>

            {/* 満足度のバー。good の割合 */}
            <div className="mt-auto pt-3">
                <div
                    className="h-1.5 rounded-full bg-primary-wash overflow-hidden"
                    role="img"
                    aria-label={
                        ratio === null ? "まだ票がありません" : `good ${ratio}% (${total}票)`
                    }
                >
                    <div
                        className="h-full bg-primary-strong transition-[width] duration-300"
                        style={{ width: `${ratio ?? 0}%` }}
                    />
                </div>
                <p className="font-mono text-xs text-muted mt-1">
                    {ratio === null ? "no votes yet" : `${ratio}% good / ${total} votes`}
                </p>
            </div>

            <div role="group" aria-label={`${item.name}の満足度`} className="grid grid-cols-2 gap-2 mt-2">
                <VoteButton
                    label="good"
                    emoji="👍"
                    count={optimistic.tally.good}
                    selected={optimistic.mine === "good"}
                    disabled={pending}
                    onClick={() => vote("good")}
                />
                <VoteButton
                    label="bad"
                    emoji="👎"
                    count={optimistic.tally.bad}
                    selected={optimistic.mine === "bad"}
                    disabled={pending}
                    onClick={() => vote("bad")}
                />
            </div>
            <p aria-live="polite" className="text-xs text-primary-ink font-bold min-h-lh mt-1">
                {error && `! ${error}`}
            </p>
        </li>
    );
}

function VoteButton({
    label,
    emoji,
    count,
    selected,
    disabled,
    onClick,
}: {
    label: string;
    emoji: string;
    count: number;
    selected: boolean;
    disabled: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={onClick}
            className={clsx(
                "min-w-0 flex items-center justify-center gap-1 sm:gap-1.5 py-1.5 rounded border-2 cursor-pointer transition-colors font-mono text-sm",
                selected
                    ? "bg-primary border-primary-ink font-bold"
                    : "border-primary/60 hover:border-primary-strong hover:bg-primary-soft/40",
                "disabled:cursor-wait"
            )}
        >
            <span aria-hidden>{emoji}</span>
            {/* 狭い画面では絵文字と数だけにする (読み上げでは label を読む) */}
            <span className="max-sm:sr-only">{label}</span>
            <span className="tabular-nums">{count}</span>
        </button>
    );
}
