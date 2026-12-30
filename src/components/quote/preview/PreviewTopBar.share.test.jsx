import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import PreviewTopBar from "./PreviewTopBar";

describe("PreviewTopBar share button", () => {
  it("shows Partager and calls onShare when the user can share", async () => {
    const onShare = vi.fn();
    render(<PreviewTopBar status="SENT" showEdit onShare={onShare} onBack={() => {}} onEdit={() => {}} />);

    await userEvent.click(screen.getByRole("button", { name: "Partager" }));

    expect(onShare).toHaveBeenCalledOnce();
  });

  it("hides Partager without onShare (roles that cannot manage links)", () => {
    render(<PreviewTopBar status="SENT" showEdit={false} onBack={() => {}} onEdit={() => {}} />);

    expect(screen.queryByRole("button", { name: "Partager" })).not.toBeInTheDocument();
  });
});
