"use client";
import { useState } from "react";
import { SymbolArt } from "./symbol";
export function Cover({
  src,
  name,
  icon = 0,
}: {
  src: string;
  name: string;
  icon?: number;
}) {
  const [failed, set] = useState(false);
  return src && !failed ? (
    <img src={src} alt="" loading="lazy" onError={() => set(true)} />
  ) : (
    <span className="initial">
      <SymbolArt icon={icon} />
      {name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)}
    </span>
  );
}
