import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { castVote } from "@/app/survey/actions";
import type { VoteChoice } from "@/lib/survey";
import SurveyItemList from "./SurveyItemList";

jest.mock("../../app/survey/actions", () => ({ castVote: jest.fn() }));

describe("SurveyItemList", () => {
    let root: Root;
    let container: HTMLElement;

    beforeEach(async () => {
        (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
        jest.useFakeTimers();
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
        jest.useRealTimers();
    });

    const press = (label: VoteChoice) =>
        act(async () => container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!.click());
    const pops = () => [...container.querySelectorAll(".pixel-pop")].map((el) => el.textContent);
    const finishPops = () => act(async () => jest.runAllTimers());

    it("pops +1 for y and -1 for n, even when switching", async () => {
        await press("good");
        expect(pops()).toEqual(["+1"]);
        await finishPops();
        expect(pops()).toEqual([]);
        await press("bad");
        expect(pops()).toEqual(["-1"]);
    });

    it("does not pop when a vote is withdrawn", async () => {
        await press("good");
        await finishPops();
        await press("good");
        expect(castVote).toHaveBeenLastCalledWith("nougat", null);
        expect(pops()).toEqual([]);
    });
});
