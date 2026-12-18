"use client";
import clsx from "clsx";
import Image from "next/image";
import { useOptimistic, useRef, useState, useTransition } from "react";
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
    voteValue,
} from "@/lib/survey";

const EMPTY_STATE: SurveyItemState = { tally: { good: 0, bad: 0 }, mine: null };

/** メーターの片側のマス数。左が bad、右が good */
const METER_HALF = 5;

/** 「+1」を出しておく時間 */
const POP_MS = 600;

interface Pop {
    id: number;
    on: VoteChoice;
}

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
    const [pops, setPops] = useState<Pop[]>([]);
    const popId = useRef(0);

    const vote = (clicked: VoteChoice) => {
        const next = toggleChoice(optimistic.mine, clicked);

        // 押したボタンの上に、y なら +1、n なら -1 をパッと出す。取り消しのときは出さない
        if (next) {
            const pop = { id: popId.current++, on: next };
            setPops((prev) => [...prev, pop]);
            setTimeout(() => setPops((prev) => prev.filter((p) => p.id !== pop.id)), POP_MS);
        }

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
                        aria-label={`${item.name}、Like it?`}
                        className="font-mono flex flex-wrap items-center gap-1.5 mt-3 text-sm"
                    >
                        <span aria-hidden className="max-sm:basis-full sm:mr-auto text-muted">
                            &gt; Like it?
                        </span>
                        {/* y と n は離れないようにまとめ、入りきらないときは一緒に次の行へ送る */}
                        <span className="flex gap-1.5">
                            {(["good", "bad"] as const).map((choice) => (
                                <AnswerButton
                                    key={choice}
                                    keyLabel={choice === "good" ? "y" : "n"}
                                    label={choice}
                                    selected={optimistic.mine === choice}
                                    disabled={pending}
                                    pops={pops.filter((p) => p.on === choice)}
                                    onClick={() => vote(choice)}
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
function Meter({ tally }: { tally: Tally }) {
    const value = score(tally);
    const cells = Math.min(Math.abs(value), METER_HALF);

    const cell = (filled: boolean, color: string, key: string) => (
        <span
            key={key}
            className={clsx("h-2 flex-1 rounded-[1px] transition-colors", filled ? color : "bg-primary-wash")}
        />
    );

    return (
        <div className="font-mono text-xs mt-4 flex items-center gap-2">
            <span className="text-muted">score</span>
            <span aria-hidden className="flex-1 flex items-center gap-[2px]">
                {/* 左半分 (bad)。真ん中寄りから埋める */}
                {Array.from({ length: METER_HALF }, (_, i) =>
                    cell(value < 0 && i >= METER_HALF - cells, "bg-bad", `l${i}`)
                )}
                {/* 0 の目盛り */}
                <span className="w-[2px] h-3 bg-foreground/60 mx-[1px]" />
                {Array.from({ length: METER_HALF }, (_, i) =>
                    cell(value > 0 && i < cells, "bg-good", `r${i}`)
                )}
            </span>
            <span
                className={clsx(
                    "tabular-nums text-right min-w-[3ch] font-bold",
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
    pops,
    onClick,
}: {
    keyLabel: string;
    label: string;
    selected: boolean;
    disabled: boolean;
    pops: Pop[];
    onClick: () => void;
}) {
    return (
        <span className="relative shrink-0">
            <button
                type="button"
                aria-label={label}
                aria-pressed={selected}
                disabled={disabled}
                onClick={onClick}
                className={clsx(
                    "size-8 grid place-items-center border-2 cursor-pointer transition-colors",
                    selected
                        ? "bg-foreground text-surface border-foreground font-bold"
                        : "border-foreground hover:bg-primary",
                    "disabled:cursor-wait"
                )}
            >
                {keyLabel}
            </button>
            {/* 押したときに出る「+1」。読み上げはメーターの数字に任せる */}
            {pops.map((pop) => (
                <span
                    key={pop.id}
                    aria-hidden
                    className={clsx(
                        "pixel-pop pointer-events-none absolute z-10 left-1/2 -translate-x-1/2 -top-4 font-mono font-bold text-base leading-none",
                        pop.on === "good" ? "text-good-ink" : "text-bad-ink"
                    )}
                >
                    {formatSigned(voteValue(pop.on))}
                </span>
            ))}
        </span>
    );
}
