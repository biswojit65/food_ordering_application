import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./button";

describe("<Button />", () => {
  it("renders its children", () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole("button", { name: /click me/i })).toBeInTheDocument();
  });

  it("applies variant + size classes", () => {
    render(
      <Button variant="destructive" size="lg">
        Delete
      </Button>,
    );
    const btn = screen.getByRole("button", { name: /delete/i });
    expect(btn.className).toContain("bg-destructive");
    expect(btn.className).toContain("h-11");
  });

  it("fires onClick handler", async () => {
    const spy = jest.fn();
    render(<Button onClick={spy}>Press</Button>);
    await userEvent.click(screen.getByRole("button", { name: /press/i }));
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("respects the disabled prop", async () => {
    const spy = jest.fn();
    render(
      <Button onClick={spy} disabled>
        Disabled
      </Button>,
    );
    const btn = screen.getByRole("button", { name: /disabled/i });
    expect(btn).toBeDisabled();
    await userEvent.click(btn);
    expect(spy).not.toHaveBeenCalled();
  });

  it("renders the asChild slot (preserves anchor semantics)", () => {
    render(
      <Button asChild>
        <a href="/foo">Link</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: /link/i });
    expect(link).toHaveAttribute("href", "/foo");
  });
});
