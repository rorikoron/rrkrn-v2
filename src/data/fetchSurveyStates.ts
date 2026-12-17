import { d1Query } from "@/lib/d1-client";
import { choiceFromValue, SurveyItemState } from "@/lib/survey";

interface TallyRow {
    item_id: string;
    good: number;
    bad: number;
    mine: number | null;
}

/**
 * 商品ごとの good / bad の数と、voterId が入れている票。
 * 票の無い商品は含まれないので、呼ぶ側で 0 票として扱う
 */
export default async function fetchSurveyStates(
    voterId: string | null
): Promise<Record<string, SurveyItemState>> {
    try {
        const rows = await d1Query<TallyRow>(
            `SELECT item_id,
                    SUM(vote = 1)  AS good,
                    SUM(vote = -1) AS bad,
                    MAX(CASE WHEN voter_id = ?1 THEN vote END) AS mine
             FROM survey_votes
             GROUP BY item_id`,
            [voterId ?? ""]
        );
        return Object.fromEntries(
            rows.map((row) => [
                String(row.item_id),
                {
                    tally: { good: row.good ?? 0, bad: row.bad ?? 0 },
                    mine: row.mine === null ? null : choiceFromValue(row.mine),
                },
            ])
        );
    } catch (err) {
        console.error("Failed to fetch survey votes:", err);
        return {};
    }
}
