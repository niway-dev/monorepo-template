import * as stylex from "@stylexjs/stylex";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../ui/button";

const overrides = stylex.create({
  wide: { width: "100%" },
});

describe("Button", () => {
  it("renders its children as an accessible button", () => {
    render(<Button>Save</Button>);
    // getByRole with the accessible name reflects what a user actually sees.
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("reflects the disabled state", () => {
    render(<Button disabled>Nope</Button>);
    expect(screen.getByRole("button", { name: "Nope" })).toBeDisabled();
  });

  it("styles itself with StyleX classes", () => {
    const { container } = render(<Button>Save</Button>);
    const className = within(container).getByRole("button").getAttribute("class") ?? "";
    expect(className).not.toBe("");
  });

  it("gives each variant its own class set", () => {
    const defaultView = render(<Button variant="default">A</Button>);
    const defaultClass =
      within(defaultView.container).getByRole("button").getAttribute("class") ?? "";
    const destructiveView = render(<Button variant="destructive">B</Button>);
    const destructiveClass =
      within(destructiveView.container).getByRole("button").getAttribute("class") ?? "";
    expect(destructiveClass).not.toBe(defaultClass);
  });

  it("gives each size its own class set", () => {
    const smallView = render(<Button size="sm">A</Button>);
    const smallClass = within(smallView.container).getByRole("button").getAttribute("class") ?? "";
    const largeView = render(<Button size="lg">B</Button>);
    const largeClass = within(largeView.container).getByRole("button").getAttribute("class") ?? "";
    expect(largeClass).not.toBe(smallClass);
  });

  it("adds a consumer `style` override to its own styles", () => {
    const plain = render(<Button>A</Button>);
    const plainClasses = within(plain.container).getByRole("button").className.split(" ");
    const wide = render(<Button style={overrides.wide}>B</Button>);
    const wideClasses = within(wide.container).getByRole("button").className.split(" ");
    expect(wideClasses).toEqual(expect.arrayContaining(plainClasses));
    expect(wideClasses.length).toBeGreaterThan(plainClasses.length);
  });

  it("can render a link that stays a link", () => {
    render(<Button render={<a href="/docs">Docs</a>} />);
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute("href", "/docs");
  });
});

// A disabled button rendered as something else has no `disabled` attribute to rely on.
describe("Button, disabled and not a native button", () => {
  it("stops an intrinsic link from being followed, focused or clicked", () => {
    const onClick = vi.fn();
    const onLinkClick = vi.fn();
    render(
      <Button
        disabled
        onClick={onClick}
        render={
          <a href="/docs" onClick={onLinkClick}>
            Docs
          </a>
        }
      />,
    );
    const link = screen.getByText("Docs");
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAttribute("tabindex", "-1");
    expect(fireEvent.click(link)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
    expect(onLinkClick).not.toHaveBeenCalled();
  });

  it("keeps a component's href, as router links need it, and blocks the click", () => {
    const onClick = vi.fn();
    const RouterLink = (props: React.ComponentProps<"a">) => <a href="/todos" {...props} />;
    render(
      <Button disabled nativeButton={false} onClick={onClick} render={<RouterLink />}>
        Todos
      </Button>,
    );
    const link = screen.getByText("Todos");
    expect(link).toHaveAttribute("href", "/todos");
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(fireEvent.click(link)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("stays focusable when asked to", () => {
    render(<Button disabled focusableWhenDisabled render={<a href="/docs">Docs</a>} />);
    expect(screen.getByText("Docs")).toHaveAttribute("tabindex", "0");
  });
});
