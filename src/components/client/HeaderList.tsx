"use client";
import clsx from "clsx";
import BashWindow from "@/components/ui/BashWindow";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ExistLink } from "@/store/atoms";

const explanations: Record<ExistLink, string> = {
    home: "ホーム画面です。\nなんの変哲もない。",
    about: "自分語りゾーンです。",
    archive: "フレンドとの写真。\nまたはフレンドの写真。",
    booth: "Boothの商品一覧です。\nよかったら見てってね。",
    survey: "オフしたことある人向け。是非みてって",
    contact: "お問い合わせはここから。\nすぐ返します",
};
const UNKNOWN_EXPLANATION = "このメッセージが　みれるのは　おかしいよ🍄\nみえたら　おしえてね";

export interface LinksInterface {
    name: ExistLink;
    href: string;
}

/** 今のパスがどのリンクの下にあるか。/booth/123 は booth */
function findCurrentLink(links: LinksInterface[], pathname: string) {
    return links.find(({ href }) =>
        href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/")
    );
}

export default function HeaderList({ links }: { links: LinksInterface[] }) {
    const pathname = usePathname();
    const [hoveredLink, setHoveredLink] = useState<ExistLink | null>(null);
    const current = findCurrentLink(links, pathname);

    // ホバー (またはフォーカス) 中のリンク先の説明。なければ今いるページの説明
    const explained = hoveredLink ?? current?.name;
    const explanation = explained ? explanations[explained] : UNKNOWN_EXPLANATION;

    return (
        <div className="flex flex-col">
            <BashWindow command="cd" className="ml-8 mr-6 short:py-2">
                <nav aria-label="サイト内">
                    <ul className="flex flex-col text-xl text-muted py-4 gap-1 short:py-2 short:gap-0 tight:py-0 overflow-hidden">
                        {links.map(({ name, href }) => {
                            const isCurrent = current?.name === name;
                            return (
                                <li
                                    key={name}
                                    className={clsx(
                                        "cursor-pointer transition-all",
                                        "hover:text-foreground hover:bg-linear-to-r from-primary-soft",
                                        isCurrent && "text-foreground bg-linear-to-r"
                                    )}
                                    onMouseEnter={() => setHoveredLink(name)}
                                    onMouseLeave={() => setHoveredLink(null)}
                                >
                                    <Link
                                        href={href}
                                        aria-current={isCurrent ? "page" : undefined}
                                        onFocus={() => setHoveredLink(name)}
                                        onBlur={() => setHoveredLink(null)}
                                        className={clsx(
                                            "pl-8 py-1.5 tight:py-1 block transform-gpu origin-left",
                                            "hover:scale-140",
                                            isCurrent && "font-bold"
                                        )}
                                    >
                                        <span className="pr-1">/</span>
                                        {name}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            </BashWindow>
            <BashWindow
                className="ml-16 -top-4 tight:-top-1.5 pr-2 mr-8 short:py-4 short:mr-2 tight:pl-4 tiny:hidden"
                command="cat"
                isCustomCommand
                title={<span>&gt; Explain:</span>}
            >
                <div className="text-sm pt-2">
                    {explanation
                        .split("\n")
                        .filter((notEmpty) => notEmpty)
                        .map((phrase) => (
                            <p key={phrase}>&gt; {phrase}</p>
                        ))}
                </div>
            </BashWindow>
        </div>
    );
}
