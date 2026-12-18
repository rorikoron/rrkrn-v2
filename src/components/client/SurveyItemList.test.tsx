import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { castVote } from "@/app/survey/actions";
import type { VoteChoice } from "@/lib/survey";
import { playVoteBurst } from "@/lib/voteBurst";
import SurveyItemList from "./SurveyItemList";

jest.mock("../../app/survey/actions", () => ({ castVote: jest.fn() }));
// jsdom には canvas が無いので、何が弾けるかだけを見る
jest.mock("../../lib/voteBurst", () => ({ playVoteBurst: jest.fn() }));

describe("SurveyItemList", () => {
    let root: Root;
    let container: HTMLElement;

    beforeEach(async () => {
        (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
        (playVoteBurst as jest.Mock).mockClear();
        (castVote as jest.Mock).mockImplementation(async (_id: string, mine: VoteChoice | null) => ({
            ok: true,
            state: { tally: { good: mine === "good" ? 1 : 0, bad: mine === "bad" ? 1 : 0 }, mine },
        }));
        container = document.body.appendChild(document.createElement("div"));
        root = createRoot(container);
        await act(async () =>
            root.render(
                <SurveyItemList
                    items={[{ id: "nougat", name: "ヌガー", image: "/survey/nougat.webp" }]}
                    states={{}}
                />
            )
        );
    });

    afterEach(async () => {
        await act(async () => root.unmount());
        container.remove();
    });

    const press = (label: VoteChoice) =>
        act(async () => container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!.click());
    const bursts = () => (playVoteBurst as jest.Mock).mock.calls.map(([, choice]) => choice);

    it("puts n on the left and y on the right, matching the meter", () => {
        const keys = [...container.querySelectorAll("button")].map((b) => b.textContent);
        expect(keys).toEqual(["n", "y"]);
    });

    it("bursts for y and for n, including when switching", async () => {
        await press("good");
        await press("bad");
        expect(bursts()).toEqual(["good", "bad"]);
    });

    it("does not burst when a vote is withdrawn", async () => {
        await press("good");
        await press("good");
        expect(castVote).toHaveBeenLastCalledWith("nougat", null);
        expect(bursts()).toEqual(["good"]);
    });
});
