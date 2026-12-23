import { createMemoryNavigation } from "@canonical/dataviews-core";
import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import QueryInTheLocation from "./QueryInTheLocation.js";

describe("QueryInTheLocation", () => {
  it("shows the query the location carries, and follows it", () => {
    const navigation = createMemoryNavigation({ params: "q=alpha" });
    render(<QueryInTheLocation navigation={navigation} />);
    const output = screen.getByRole("status", { name: "Location" });
    expect(output).toHaveTextContent("/machines?q=alpha");
    act(() => {
      navigation.navigate(new URLSearchParams("q=beta"), {
        history: "replace",
        keepsQuery: false,
      });
    });
    expect(output).toHaveTextContent("/machines?q=beta");
  });
});
