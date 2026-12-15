"use client";

import { useState } from "react";
import { ColorInput } from "../../../products/product-form";

export function AccentInput({ defaultValue }: { defaultValue: string }) {
  const [v, setV] = useState(defaultValue);
  return <ColorInput label="Accent colour" name="accent" value={v} onChange={setV} />;
}
