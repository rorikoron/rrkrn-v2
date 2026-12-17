import { applyVote, choiceFromValue, goodRatio, parseChoice, toggleChoice, voteValue } from "./survey";

describe("survey", () => {
    it("adds a first vote", () => {
        expect(applyVote({ tally: { good: 2, bad: 1 }, mine: null }, "good")).toEqual({
            tally: { good: 3, bad: 1 },
            mine: "good",
        });
    });

    it("moves a vote from good to bad without double counting", () => {
        expect(applyVote({ tally: { good: 3, bad: 1 }, mine: "good" }, "bad")).toEqual({
            tally: { good: 2, bad: 2 },
            mine: "bad",
        });
    });

    it("withdraws a vote", () => {
        expect(applyVote({ tally: { good: 3, bad: 1 }, mine: "bad" }, null)).toEqual({
            tally: { good: 3, bad: 0 },
            mine: null,
        });
    });

    it("never goes below zero", () => {
        expect(applyVote({ tally: { good: 0, bad: 0 }, mine: "good" }, null).tally).toEqual({
            good: 0,
            bad: 0,
        });
    });

    it("toggles off when the same button is pressed again", () => {
        expect(toggleChoice("good", "good")).toBeNull();
        expect(toggleChoice("good", "bad")).toBe("bad");
        expect(toggleChoice(null, "bad")).toBe("bad");
    });

    it("only accepts known choices", () => {
        expect(parseChoice("good")).toBe("good");
        expect(parseChoice(null)).toBeNull();
        expect(parseChoice("great")).toBeUndefined();
        expect(parseChoice(1)).toBeUndefined();
    });

    it("maps between choices and stored values", () => {
        expect(choiceFromValue(voteValue("good"))).toBe("good");
        expect(choiceFromValue(voteValue("bad"))).toBe("bad");
        expect(choiceFromValue(0)).toBeNull();
    });

    it("computes the good ratio", () => {
        expect(goodRatio({ good: 0, bad: 0 })).toBeNull();
        expect(goodRatio({ good: 2, bad: 1 })).toBe(67);
    });
});
