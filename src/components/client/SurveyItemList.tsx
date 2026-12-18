"use client";
import clsx from "clsx";
import Image from "next/image";
import { useOptimistic, useState, useTransition } from "react";
import { castVote } from "@/app/survey/actions";
import type { Souvenir } from "@/data/souvenirs";
import { applyVote, SurveyItemState, toggleChoice, type Tally, type VoteChoice } from "@/lib/survey";

const EMPTY_STATE: SurveyItemState = { tally: { good: 0, bad: 0 }, mine: null };

/** メーターのマス数 */
const METER_CELLS = 10;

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
                    <Meter tally={optimistic.tally} />

                    {/* ターミナルの問いかけ風。y/n で答える。狭い画面では問いかけを1行に置き、ボタンをその下に並べる */}
                    <div
                        role="group"
                        aria-label={`${item.name}はどうだった？`}
                        className="font-mono flex flex-wrap items-center gap-1.5 mt-3 text-sm"
                    >
                        <span aria-hidden className="max-sm:basis-full sm:mr-auto text-muted">
                            &gt; どうだった？
                        </span>
                        <AnswerButton
                            keyLabel="y"
                            label="good"
                            selected={optimistic.mine === "good"}
                            disabled={pending}
                            onClick={() => vote("good")}
                        />
                        <AnswerButton
                            keyLabel="n"
                            label="bad"
                            selected={optimistic.mine === "bad"}
                            disabled={pending}
                            onClick={() => vote("bad")}
                        />
                    </div>
                    <p aria-live="polite" className="font-mono text-xs text-primary-ink font-bold mt-1 empty:hidden">
                        {error && `! ${error}`}
                    </p>
                </div>
            </div>
        </li>
    );
}

/** good / bad の数を、10マスのメーターで並べる */
function Meter({ tally }: { tally: Tally }) {
    const total = tally.good + tally.bad;
    const rows: { label: string; count: number; filled: string }[] = [
        { label: "good", count: tally.good, filled: "bg-primary-strong" },
        { label: "bad", count: tally.bad, filled: "bg-muted" },
    ];

    return (
        <dl className="font-mono text-xs mt-4 grid grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-1">
            {rows.map(({ label, count, filled }) => {
                const cells = total === 0 ? 0 : Math.round((count / total) * METER_CELLS);
                return (
                    <div key={label} className="contents">
                        <dt className="text-muted">{label}</dt>
                        <dd aria-hidden className="flex gap-[2px]">
                            {Array.from({ length: METER_CELLS }, (_, i) => (
                                <span
                                    key={i}
                                    className={clsx(
                                        "h-2 flex-1 rounded-[1px] transition-colors",
                                        i < cells ? filled : "bg-primary-wash"
                                    )}
                                />
                            ))}
                        </dd>
                        <dd className="tabular-nums text-right">{count}</dd>
                    </div>
                );
            })}
        </dl>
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
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            aria-label={label}
            aria-pressed={selected}
            disabled={disabled}
            onClick={onClick}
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
