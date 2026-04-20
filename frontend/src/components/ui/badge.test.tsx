import { render, screen } from "@testing-library/react";
import { Badge } from "./badge";

describe("<Badge />", () => {
  it("renders children", () => {
    render(<Badge>New</Badge>);
    expect(screen.getByText("New")).toBeInTheDocument();
  });

  it.each([
    ["default", "bg-primary"],
    ["destructive", "bg-destructive"],
    ["success", "bg-emerald-500"],
    ["warning", "bg-amber-500"],
  ] as const)("applies variant=%s styling", (variant, marker) => {
    const { container } = render(<Badge variant={variant}>X</Badge>);
    expect(container.firstChild).toHaveClass(marker);
  });
});
