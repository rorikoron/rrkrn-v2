import { cookies } from "next/headers";
import clsx from "clsx";
import { SOUVENIRS } from "@/data/souvenirs";
import fetchSurveyStates from "@/data/fetchSurveyStates";
import SurveyItemList from "@/components/client/SurveyItemList";
import { VOTER_COOKIE } from "@/lib/survey";

// 自分の票は cookie で見分けるので、リクエストごとに描画する (cookies() を読むと自動でそうなる)
export default async function Survey() {
    const voterId = (await cookies()).get(VOTER_COOKIE)?.value ?? null;
    const states = await fetchSurveyStates(voterId);

    return (
        // 列幅を minmax(0,1fr) にして、中身の最小幅で画面より広がらないようにする
        <div className="h-full grid grid-rows-[auto_1fr] grid-cols-[minmax(0,1fr)] overflow-y-hidden px-4">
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
                    <span className="block">お土産、どうだった？</span>
                    <span className="block">y か n で答えてね。1つにつき1人1票、押し直すと取り消せます</span>
                </p>
            </div>

            <div className="h-full pt-2 pb-8 pr-3 md:pr-4 overflow-y-auto">
                {SOUVENIRS.length === 0 ? (
                    <p className="font-mono">&gt; まだお土産がありません。準備中です</p>
                ) : (
                    <SurveyItemList items={SOUVENIRS} states={states} />
                )}
            </div>
        </div>
    );
}
