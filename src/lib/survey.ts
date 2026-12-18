// アンケート (/survey) の、サーバーとクライアントの両方から使う純粋な部分

export type VoteChoice = "good" | "bad";

export interface Tally {
    good: number;
    bad: number;
}

/** 1つの商品の集計と、自分が入れている票 */
export interface SurveyItemState {
    tally: Tally;
    mine: VoteChoice | null;
}

/** 投票者 ID を入れる cookie */
export const VOTER_COOKIE = "survey_voter";

/** 同じ回線 (IP) から1つの商品に入れられる票の上限。家族や学校などで回線を共有していても困らない程度 */
export const MAX_VOTES_PER_IP = 5;

const VOTE_VALUE: Record<VoteChoice, 1 | -1> = { good: 1, bad: -1 };

export function voteValue(choice: VoteChoice): 1 | -1 {
    return VOTE_VALUE[choice];
}

export function choiceFromValue(value: number): VoteChoice | null {
    if (value === 1) return "good";
    if (value === -1) return "bad";
    return null;
}

/** クライアントから来た値を検証する。null は「票を取り消す」 */
export function parseChoice(value: unknown): VoteChoice | null | undefined {
    if (value === null) return null;
    if (value === "good" || value === "bad") return value;
    return undefined;
}

/** 同じボタンをもう一度押したら取り消し、違うほうなら入れ替える */
export function toggleChoice(mine: VoteChoice | null, clicked: VoteChoice): VoteChoice | null {
    return mine === clicked ? null : clicked;
}

/** 自分の票を next に変えたときの集計。サーバーの返事を待たずに画面へ出す用 */
export function applyVote(state: SurveyItemState, next: VoteChoice | null): SurveyItemState {
    const tally = { ...state.tally };
    if (state.mine) tally[state.mine] = Math.max(0, tally[state.mine] - 1);
    if (next) tally[next] += 1;
    return { tally, mine: next };
}

/** スコア。good が +1、bad が -1 */
export function score({ good, bad }: Tally): number {
    return good - bad;
}

/** 自分の票を prev から next に変えたときに、スコアがいくつ動くか (押したときに浮かぶ「+1」の数) */
export function scoreDelta(prev: VoteChoice | null, next: VoteChoice | null): number {
    const value = (choice: VoteChoice | null) => (choice ? voteValue(choice) : 0);
    return value(next) - value(prev);
}

/** "+3" / "-2" / "±0" */
export function formatSigned(n: number): string {
    return n > 0 ? `+${n}` : n < 0 ? `${n}` : "±0";
}
