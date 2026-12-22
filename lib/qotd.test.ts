import { describe, expect, it } from "vitest";
import { qotdState } from "./qotd";

const s = { meeting_start: "08:30:00", timezone: "America/New_York" };
const q = { question: "What's one tool you couldn't work without?", credit_member_id: null, sent_at: null, sent_for: null };

describe("Question of the Day", () => {
  it("is empty with no question, and a draft once written", () => {
    expect(qotdState(null, s)).toBe("empty");
    expect(qotdState({ ...q, question: "  " }, s)).toBe("empty");
    expect(qotdState(q, s)).toBe("draft");
  });
  it("locks once sent, and clears when the meeting starts (Eastern time)", () => {
    const sent = { ...q, sent_at: "2027-01-04T21:00:00Z", sent_for: "2027-01-05" };
    expect(qotdState(sent, s, new Date("2027-01-04T21:05:00Z"))).toBe("sent"); // Monday 4:05pm
    expect(qotdState(sent, s, new Date("2027-01-05T13:29:00Z"))).toBe("sent"); // Tuesday 8:29am
    expect(qotdState(sent, s, new Date("2027-01-05T13:30:00Z"))).toBe("empty"); // 8:30am
    expect(qotdState(sent, s, new Date("2027-01-09T13:30:00Z"))).toBe("empty");
  });
});
