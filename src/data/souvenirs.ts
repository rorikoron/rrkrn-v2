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
    { id: "taro-pie", name: "タロイモパイ", image: "/survey/taro-pie.webp" },
    { id: "nougat", name: "ヌガー", image: "/survey/nougat.webp" },
    { id: "pineapple-cake", name: "パイナップルケーキ", image: "/survey/pineapple-cake.webp" },
    { id: "sesame-crunch", name: "ゴマクッキー（サクサク）", image: "/survey/sesame-crunch.webp" },
    { id: "sesame-paste", name: "ゴマペースト（ぬちゃぬちゃ）", image: "/survey/sesame-paste.webp" },
    { id: "sun-cake", name: "太陽餅", image: "/survey/sun-cake.webp" },
    { id: "peanut-cookie", name: "ピーナッツクッキー", image: "/survey/peanut-cookie.webp" },
    { id: "garlic-beans", name: "にんにく豆", image: "/survey/garlic-beans.webp" },
];

export function findSouvenir(id: string): Souvenir | undefined {
    return SOUVENIRS.find((souvenir) => souvenir.id === id);
}
