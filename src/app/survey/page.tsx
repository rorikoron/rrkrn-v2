import { cookies } from "next/headers";
import clsx from "clsx";
import fetchBoothItems from "@/data/fetchBoothItems";
import fetchSurveyStates from "@/data/fetchSurveyStates";
import SurveyItemList from "@/components/client/SurveyItemList";
import { VOTER_COOKIE } from "@/lib/survey";

// 自分の票は cookie で見分けるので、リクエストごとに描画する (cookies() を読むと自動でそうなる)
export default async function Survey() {
    const voterId = (await cookies()).get(VOTER_COOKIE)?.value ?? null;
    const [items, states] = await Promise.all([fetchBoothItems(), fetchSurveyStates(voterId)]);

    return (
        <div className="h-full grid grid-rows-[auto_1fr] overflow-y-hidden px-4">
            <div className="pb-4 md:pt-0 md:flex justify-between items-center">
                <h1 className="inline-block text-[42px] md:text-[64px] before:content-['#'] before:mr-[4px] pr-4 font-bold after:block after:w-14 after:h-1 after:mt-1 after:rounded-full after:bg-primary-strong">
                    Survey
                </h1>
                <p
                    className={clsx(
                        "inline-block text-sm tracking-wider mt-2 py-2 border-primary/60",
                        "md:mt-4 md:py-4 md:border-l-3 md:pl-[30px]"
                    )}
                >
                    <span className="block">使ってみてどうだった？</span>
                    <span className="block">1つの商品に1人1票。もう一度押すと取り消せます</span>
                </p>
            </div>

            <div className="h-full pt-2 pb-8 pr-3 md:pr-4 overflow-y-auto">
                {items.length === 0 ? (
                    <p className="font-mono">&gt; 商品を読み込めませんでした。時間をおいて開き直してください</p>
                ) : (
                    <SurveyItemList items={items} states={states} />
                )}
            </div>
        </div>
    );
}
