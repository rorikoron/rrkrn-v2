import type { VoteChoice } from "./survey";

// アンケートで y/n を押したときの演出。ドット文字の「+1」「-1」がボタンから弾け、四角い粒が飛び散る。
// カードやスクロール領域で切れたり、はみ出してスクロールバーが出たりしないよう、body に固定配置の canvas を重ねて描く

const DURATION = 1.2; // 秒
const WIDTH = 320;
const HEIGHT = 320;
/** 数字のドット1つの大きさ (px) */
const DOT = 3;

const ONE = ["..XX..", ".XXX..", "XXXX..", "..XX..", "..XX..", "..XX..", "..XX..", "XXXXXX", "XXXXXX"];
const PLUS = ["......", "......", "..XX..", "..XX..", "XXXXXX", "XXXXXX", "..XX..", "..XX..", "......"];
const MINUS = ["......", "......", "......", "......", "XXXXXX", "XXXXXX", "......", "......", "......"];
const beside = (sign: string[]) => sign.map((row, i) => `${row}..${ONE[i]}`);

// 白フチのステッカーに合わせ、どちらのテーマでも同じ色にする
const WHITE = "#fff";
const SHADOW = "#392727";
const YELLOW = "#ffca44";
const PINK = "#ff8181";

const LOOK = {
    good: {
        sprite: beside(PLUS),
        color: "#3fa860",
        ring: YELLOW,
        particles: { count: 22, colors: ["#3fa860", YELLOW, WHITE, PINK], speed: 235, lift: 165 },
    },
    bad: {
        sprite: beside(MINUS),
        color: "#e5403a",
        ring: "#e5403a",
        particles: { count: 14, colors: ["#e5403a", SHADOW, PINK], speed: 170, lift: 65 },
    },
} as const;

const progress = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
/** 行きすぎてから戻る */
const overshoot = (t: number) => 1 + 2.9 * (t - 1) ** 3 + 1.9 * (t - 1) ** 2;

function drawSprite(ctx: CanvasRenderingContext2D, rows: string[], cx: number, cy: number, dot: number, color: string) {
    const left = cx - (rows[0].length * dot) / 2;
    const top = cy - (rows.length * dot) / 2;
    const fill = (style: string, grow: number, shift: number) => {
        ctx.fillStyle = style;
        rows.forEach((row, y) =>
            [...row].forEach((c, x) => {
                if (c === "X")
                    ctx.fillRect(
                        left + x * dot - grow + shift,
                        top + y * dot - grow + shift,
                        dot + grow * 2 + 0.5,
                        dot + grow * 2 + 0.5
                    );
            })
        );
    };
    fill(SHADOW, dot, dot);
    fill(WHITE, dot, 0);
    fill(color, 0, 0);
}

interface Particle {
    vx: number;
    vy: number;
    size: number;
    color: string;
}

function createParticles(choice: VoteChoice): Particle[] {
    const { count, colors, speed, lift } = LOOK[choice].particles;
    return Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const v = speed * (0.55 + 0.7 * Math.random());
        return {
            vx: Math.cos(angle) * v,
            vy: Math.sin(angle) * v - lift,
            size: 8 * (0.6 + 0.6 * Math.random()),
            color: colors[i % colors.length],
        };
    });
}

/** t 秒目の絵。(cx, cy) はボタンの中心 */
function drawFrame(
    ctx: CanvasRenderingContext2D,
    choice: VoteChoice,
    particles: Particle[],
    t: number,
    cx: number,
    cy: number
) {
    const { sprite, color, ring } = LOOK[choice];

    const ringT = progress(t, 0.02, 0.24);
    if (ringT > 0 && ringT < 1) {
        const eased = 1 - (1 - ringT) ** 3;
        const size = 6 * (1 - eased) + 2;
        ctx.fillStyle = ring;
        for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            ctx.fillRect(cx + Math.cos(a) * 52 * eased - size / 2, cy + Math.sin(a) * 52 * eased - size / 2, size, size);
        }
    }

    const life = progress(t, 0.02, 0.72);
    if (life < 1)
        for (const p of particles) {
            const size = Math.round(p.size * (1 - life ** 2));
            ctx.fillStyle = p.color;
            ctx.fillRect(
                Math.round(cx + p.vx * t * (1 - t * 0.4) - size / 2),
                Math.round(cy - 6 + p.vy * t + 340 * t * t - size / 2),
                size,
                size
            );
        }

    // 数字は大きく弾けてから落ち着き、最後は点滅して消える
    const pop = overshoot(progress(t, 0.02, 0.17)) * (1 + 0.35 * (1 - progress(t, 0.1, 0.26)));
    const visible = t < 0.95 || Math.floor((t - 0.95) / 0.05) % 2 === 1;
    if (t > 0.02 && visible) {
        const shake = choice === "bad" ? Math.sin(t * 75) * 6 * (1 - progress(t, 0.05, 0.4)) : 0;
        drawSprite(ctx, sprite, cx + shake, cy - 46, DOT * Math.max(0, pop), color);
    }
}

export function playVoteBurst(button: HTMLElement, choice: VoteChoice) {
    const rect = button.getBoundingClientRect();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 動きを減らす設定の人には、弾けた後の数字だけを静止画で見せる
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ratio = window.devicePixelRatio || 1;
    const left = Math.round(rect.left + rect.width / 2 - WIDTH / 2);
    const top = Math.round(rect.top + rect.height / 2 - HEIGHT / 2);
    canvas.width = WIDTH * ratio;
    canvas.height = HEIGHT * ratio;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = `position:fixed;left:${left}px;top:${top}px;width:${WIDTH}px;height:${HEIGHT}px;pointer-events:none;z-index:10`;
    ctx.scale(ratio, ratio);
    document.body.appendChild(canvas);

    if (still) {
        drawFrame(ctx, choice, [], 0.9, WIDTH / 2, HEIGHT / 2);
        setTimeout(() => canvas.remove(), 900);
        return;
    }

    button.animate(
        [
            { transform: "scale(0.75)" },
            { transform: "scale(1.2)", offset: 0.45 },
            { transform: "scale(1)" },
        ],
        { duration: 300, easing: "ease-out" }
    );

    const particles = createParticles(choice);
    let start: number | undefined;
    const tick = (now: number) => {
        start ??= now;
        const t = (now - start) / 1000;
        if (t >= DURATION) return canvas.remove();
        ctx.clearRect(0, 0, WIDTH, HEIGHT);
        drawFrame(ctx, choice, particles, t, WIDTH / 2, HEIGHT / 2);
        requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}
