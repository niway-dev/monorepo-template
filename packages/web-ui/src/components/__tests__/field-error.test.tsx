import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field, FieldError, FieldLabel } from "../ui/field";
import { Input } from "../ui/input";

// The forms pass their form library's errors straight to `errors`.
describe("FieldError", () => {
  it("renders nothing when there is no message to show", () => {
    const { container } = render(
      <>
        <FieldError />
        <FieldError errors={[]} />
        <FieldError errors={[undefined, {}]} />
      </>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("shows a single message once, however often it repeats", () => {
    render(<FieldError errors={[{ message: "Required" }, "Required"]} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/^Required$/);
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("lists several messages", () => {
    render(<FieldError errors={["Too short", { message: "Needs a number" }]} />);
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Too short",
      "Needs a number",
    ]);
  });

  it("describes the control of its field", () => {
    render(
      <Field invalid>
        <FieldLabel>Email</FieldLabel>
        <Input />
        <FieldError errors={[{ message: "Invalid email address" }]} />
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAccessibleDescription(
      "Invalid email address",
    );
  });
});
