import { renderHook, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";

vi.mock("../services/quoteService", () => ({ quoteService: { extract: vi.fn() } }));
import { quoteService } from "../services/quoteService";
import { useQuoteForm } from "./useQuoteForm";

describe("useQuoteForm", () => {
  it("marks the form dirty after a PDF extraction so leaving warns", async () => {
    quoteService.extract.mockResolvedValue({ title: "Extracted", clientName: "Ann" });
    const { result } = renderHook(() => useQuoteForm());
    expect(result.current.isDirty).toBe(false);

    await act(() => result.current.handlePdfExtract(new File(["x"], "q.pdf")));

    await waitFor(() => expect(result.current.isDirty).toBe(true));
  });
});
