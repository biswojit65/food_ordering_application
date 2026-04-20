import { statusTone } from "./statusTone";

describe("statusTone", () => {
  it("maps delivered → success", () => {
    expect(statusTone("delivered")).toBe("success");
  });
  it("maps cancelled → destructive", () => {
    expect(statusTone("cancelled")).toBe("destructive");
  });
  it("maps in-flight statuses to default/warning", () => {
    expect(statusTone("out_for_delivery")).toBe("default");
    expect(statusTone("ready_for_pickup")).toBe("default");
    expect(statusTone("preparing")).toBe("warning");
    expect(statusTone("confirmed")).toBe("warning");
  });
  it("maps anything else to secondary", () => {
    expect(statusTone("pending")).toBe("secondary");
  });
});
