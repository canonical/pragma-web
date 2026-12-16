import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Button from "./Button.js";

describe("Button", () => {
  it("renders a button with the label", () => {
    render(<Button>Log out</Button>);
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
  });

  it("calls onClick when activated", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Log out</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("supports the native disabled attribute", () => {
    render(<Button disabled>Log out</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("renders the trailing slot", () => {
    render(<Button slot={<span>3</span>}>Notifications</Button>);
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("always renders a button type, not submit", () => {
    render(<Button>Log out</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "button");
  });
});
