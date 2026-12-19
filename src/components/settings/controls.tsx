import type { ReactNode } from "react";

/**
 * A standard label + description row used across the settings panels.
 * Extracted so every settings section shares identical spacing and hierarchy.
 */
export function SettingRow({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: ReactNode;
}) {
  return (
    <div className="settings-row">
      <div style={{ maxWidth: 420 }}>
        <p className="settings-row__title">{title}</p>
        <p className="settings-row__desc">{desc}</p>
      </div>
      <div style={{ flex: "0 0 auto" }}>{children}</div>
    </div>
  );
}


