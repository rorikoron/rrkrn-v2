-- 商品ごとの満足度アンケート (/survey) の票。
-- 主キーが (item_id, voter_id) なので、同じ人が同じ商品に入れられるのは1票だけ。入れ直すと上書きされる
CREATE TABLE IF NOT EXISTS survey_votes (
    item_id    TEXT    NOT NULL,
    -- 投票者ごとのランダムな ID (httpOnly の cookie に入れている)
    voter_id   TEXT    NOT NULL,
    -- 1 = good, -1 = bad
    vote       INTEGER NOT NULL CHECK (vote IN (1, -1)),
    -- 接続元 IP の HMAC。cookie を消して入れ直すのを、同じ回線からは数票までに抑える。
    -- 秘密 (SURVEY_IP_SALT) が無いときは NULL で、この制限はかからない
    ip_hash    TEXT,
    updated_at TEXT    NOT NULL,
    PRIMARY KEY (item_id, voter_id)
);

CREATE INDEX IF NOT EXISTS survey_votes_item_ip ON survey_votes (item_id, ip_hash);
