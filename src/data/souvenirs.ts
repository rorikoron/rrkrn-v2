// アンケート (/survey) で満足度を聞くお土産の一覧。
// 画像は public/survey/ に置き、image には "/survey/ファイル名" を書く。
// id は票と結びつくので、一度公開したら変えないこと (変えるとそれまでの票が別物になる)

export interface Souvenir {
    /** 英数字・ハイフン・アンダースコアで、他と重ならない値 */
    id: string;
    name: string;
    image: string;
}

export const SOUVENIRS: Souvenir[] = [
    // 例:
    // { id: "matcha-cookie", name: "抹茶クッキー", image: "/survey/matcha-cookie.webp" },
];

export function findSouvenir(id: string): Souvenir | undefined {
    return SOUVENIRS.find((souvenir) => souvenir.id === id);
}
