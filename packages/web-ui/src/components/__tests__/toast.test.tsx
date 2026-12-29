import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Toaster, toast } from "../../index";

// The apps call `toast` and render `<Toaster />` from this package's entry, so
// both ends must share one toast manager.
describe("toast", () => {
  it("shows a message fired before and after the Toaster mounts", async () => {
    act(() => {
      toast.success("Account created");
    });
    render(<Toaster richColors />);
    expect(await screen.findByText("Account created")).toBeInTheDocument();

    act(() => {
      toast.error("Invalid password", { description: "Try again" });
    });
    expect(await screen.findByText("Invalid password")).toBeInTheDocument();
    expect(await screen.findByText("Try again")).toBeInTheDocument();
  });
});
