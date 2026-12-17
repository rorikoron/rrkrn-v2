"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies, headers } from "next/headers";
import {
    choiceFromValue,
    MAX_VOTES_PER_IP,
    parseChoice,
    SurveyItemState,
    VOTER_COOKIE,
    voteValue,
    type VoteChoice,
} from "@/lib/survey";

export type VoteResult =
    | { ok: true; state: SurveyItemState }
    | { ok: false; message: string };

const ONE_YEAR = 60 * 60 * 24 * 365;
const VOTER_ID_PATTERN = /^[0-9a-f-]{36}$/;

/** 自分の票を choice にする。null なら取り消す。1人1商品1票 (主キーで保証) */
export async function castVote(itemId: unknown, choice: VoteChoice | null): Promise<VoteResult> {
    const parsedChoice = parseChoice(choice);
    if (typeof itemId !== "string" || !itemId || itemId.length > 64 || parsedChoice === undefined) {
        return { ok: false, message: "うまく受け取れませんでした" };
    }

    const voterId = await getOrCreateVoterId();
    const { env } = await getCloudflareContext({ async: true });
    const db = env.BOOTH_ITEM_LIST;
    const now = new Date().toISOString();

    const write =
        parsedChoice === null
            ? db
                  .prepare(`DELETE FROM survey_votes WHERE item_id = ?1 AND voter_id = ?2`)
                  .bind(itemId, voterId)
            : db
                  // 実在する商品にだけ入れる。cookie を作り直して何度も入れる人は、同じ回線から MAX_VOTES_PER_IP 票までで止める
                  .prepare(
                      `INSERT INTO survey_votes (item_id, voter_id, vote, ip_hash, updated_at)
                       SELECT ?1, ?2, ?3, ?4, ?5
                       WHERE EXISTS (SELECT 1 FROM booth_items WHERE id = ?1)
                         AND (SELECT COUNT(*) FROM survey_votes
                              WHERE item_id = ?1 AND ip_hash = ?4 AND voter_id != ?2) < ?6
                       ON CONFLICT (item_id, voter_id)
                       DO UPDATE SET vote = excluded.vote, updated_at = excluded.updated_at`
                  )
                  .bind(
                      itemId,
                      voterId,
                      voteValue(parsedChoice),
                      await hashClientIp(env),
                      now,
                      MAX_VOTES_PER_IP
                  );

    const tally = db
        .prepare(
            `SELECT COALESCE(SUM(vote = 1), 0)  AS good,
                    COALESCE(SUM(vote = -1), 0) AS bad,
                    MAX(CASE WHEN voter_id = ?2 THEN vote END) AS mine
             FROM survey_votes WHERE item_id = ?1`
        )
        .bind(itemId, voterId);

    try {
        const [written, counted] = await db.batch<{ good: number; bad: number; mine: number | null }>([
            write,
            tally,
        ]);
        const row = counted.results[0] ?? { good: 0, bad: 0, mine: null };
        const state: SurveyItemState = {
            tally: { good: row.good, bad: row.bad },
            mine: row.mine === null ? null : choiceFromValue(row.mine),
        };
        if (parsedChoice !== null && written.meta.changes === 0) {
            return { ok: false, message: "この回線からの投票が多すぎるみたいです" };
        }
        return { ok: true, state };
    } catch (err) {
        console.error(`Failed to vote on "${itemId}":`, err);
        return { ok: false, message: "投票に失敗しました。時間をおいてもう一度試してください" };
    }
}

async function getOrCreateVoterId(): Promise<string> {
    const store = await cookies();
    const existing = store.get(VOTER_COOKIE)?.value;
    if (existing && VOTER_ID_PATTERN.test(existing)) return existing;

    const voterId = crypto.randomUUID();
    store.set(VOTER_COOKIE, voterId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: ONE_YEAR,
        path: "/",
    });
    return voterId;
}

/**
 * 接続元 IP の HMAC。IP そのものは保存しない。
 * 秘密 (SURVEY_IP_SALT) が無いと総当たりで IP に戻せてしまうので、そのときは null にして回線ごとの制限をかけない
 */
async function hashClientIp(env: CloudflareEnv): Promise<string | null> {
    const salt = (env as CloudflareEnv & { SURVEY_IP_SALT?: string }).SURVEY_IP_SALT;
    const ip = (await headers()).get("cf-connecting-ip");
    if (!salt || !ip) return null;

    const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(salt),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
    );
    const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(ip));
    return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, "0")).join("");
}
