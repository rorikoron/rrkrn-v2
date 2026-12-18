"use client";

import HeaderTitle from "./HeaderTitle";
import BashWindow from "@/components/ui/BashWindow";
import Icon from "@/components/ui/Icon";
import HeaderList, { LinksInterface } from "./HeaderList";
import { useAtom } from "jotai";
import { isHeaderOpenAtom } from "@/store/atoms";
import clsx from "clsx";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import ThemeToggleButton from "./ThemeToggleButton";

const links: LinksInterface[] = [
    { name: "home", href: "/" },
    { name: "about", href: "/about" },
    { name: "archive", href: "/archive" },
    { name: "booth", href: "/booth" },
    { name: "survey", href: "/survey" },
    { name: "contact", href: "/contact" },
];

export default function Header() {
    const pathname = usePathname();
    const [isOpen, setIsOpen] = useAtom(isHeaderOpenAtom);
    useEffect(() => {
        setIsOpen(false);
    }, [pathname, setIsOpen]);

    return (
        <>
            <header
                className={clsx(
                    `h-dvh px-2 py-12 short:py-6 tight:py-4 z-12 bg-surface border-r-2 border-primary/60 text-foreground tracking-widest flex flex-col fixed lg:w-auto! lg:relative transition-all ease-in`,
                    // 幅の狭い端末でも、外側に付く開閉ボタンの分を残す
                    "[--sidebar-w:min(330px,calc(100dvw-48px))] w-(--sidebar-w)",
                    isOpen ? "left-0" : "-left-(--sidebar-w) lg:left-0"
                )}
            >
                {/* 中身。lg 未満で閉じている間は画面外にあるので invisible にして、
                    Tab でフォーカスが入ったり読み上げられたりしないようにする。
                    visibility は遷移の終わりで切り替わるので、閉じるアニメーション中は見えたまま */}
                <div
                    id="site-sidebar"
                    className={clsx(
                        "contents transition-[visibility] ease-in",
                        !isOpen && "max-lg:invisible"
                    )}
                >
                    <BashWindow
                        className={"ml-4 lg:ml-6 lg:mr-6 mb-20 short:mb-8 tight:mb-5 tight:py-3 tiny:hidden"}
                        command="pwd"
                        title={<HeaderTitle />}
                        isUserActive
                    />

                    <HeaderList links={links} />

                    {/* 高さが足りないときは Explain の左の空きに置く */}
                    <div className="mt-auto ml-4 tight:absolute tight:left-2 tight:bottom-4 tight:ml-0">
                        <ThemeToggleButton />
                    </div>
                </div>

                {/* 開閉ボタン */}
                <button
                    type="button"
                    aria-label={isOpen ? "メニューを閉じる" : "メニューを開く"}
                    aria-expanded={isOpen}
                    aria-controls="site-sidebar"
                    className={clsx(
                        "absolute cursor-pointer bottom-4 -right-1 translate-x-full px-2 py-3 bg-surface border-foreground z-12 rounded-xl transition-all",
                        !isOpen && "rotate-180",
                        "lg:hidden"
                    )}
                    onClick={() => setIsOpen((prev) => !prev)}
                >
                    <Icon
                        name="arrow-left"
                        className="size-6 hover:scale-110 transition-transform"
                    />
                </button>
            </header>

            {/* マスク */}
            <div
                aria-hidden
                className={clsx(
                    "z-11 h-dvh w-dvw bg-white fixed left-0 top-0 transition-all",
                    isOpen && "opacity-20",
                    !isOpen && "opacity-0 pointer-events-none"
                )}
                onClick={() => setIsOpen(false)}
            />
        </>
    );
}
