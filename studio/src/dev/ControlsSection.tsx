import { useState } from "react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Kbd } from "../components/Kbd";
import { Search } from "../components/Search";
import { Segmented } from "../components/Segmented";
import { Tooltip } from "../components/Tooltip";
import { GallerySection } from "./GallerySection";
import { Specimen } from "./Specimen";
import { SpecimenRow } from "./SpecimenRow";

type Range = "15m" | "1h" | "24h";
const RANGES = [
  { value: "15m", label: "15 min" },
  { value: "1h", label: "1 h" },
  { value: "24h", label: "24 h" },
] as const;

const VARIANTS = [
  ["primary", "New query"],
  ["default", "Connect a client"],
  ["quiet", "View all"],
] as const;

/** Buttons, choices and fields, in every state they have. */
export function ControlsSection() {
  const [range, setRange] = useState<Range>("1h");
  return (
    <GallerySection
      number="02"
      title="Controls"
      description="Ink is the only filled button. Every control has a 2px accent focus ring and a visible label."
    >
      {VARIANTS.map(([variant, text]) => (
        <SpecimenRow key={variant}>
          <Specimen label={`${variant} · default`}>
            <Button variant={variant} icon={variant === "primary" ? "plus" : undefined}>
              {text}
            </Button>
          </Specimen>
          <Specimen label="Hover">
            <Button variant={variant} data-hover>
              {text}
            </Button>
          </Specimen>
          <Specimen label="Focus">
            <Button variant={variant} data-focus>
              {text}
            </Button>
          </Specimen>
          <Specimen label="Disabled">
            <Button variant={variant} disabled>
              {text}
            </Button>
          </Specimen>
          <Specimen label="Small">
            <Button variant={variant} size="small">
              {text}
            </Button>
          </Specimen>
        </SpecimenRow>
      ))}
      <SpecimenRow>
        <Specimen label="Loading">
          <Button variant="primary" disabled aria-busy>
            Running…
          </Button>
        </Specimen>
        <Specimen label="Long text">
          <Button>Query as of snapshot 9223372036854775807</Button>
        </Specimen>
        <Specimen label="Shortcut">
          <Button variant="primary" icon="sql">
            Run all <Kbd keys="⌘⇧↵" label="Command Shift Enter" tone="dark" />
          </Button>
        </Specimen>
        <Specimen label="Icon only · tooltip">
          <Tooltip text="Reload the catalog from AWS Glue" forceOpen>
            <Button variant="quiet" size="small" icon="refresh" aria-label="Refresh catalog" />
          </Tooltip>
        </Specimen>
      </SpecimenRow>
      <SpecimenRow>
        <Specimen label="Segmented">
          <Segmented label="Range" options={RANGES} value={range} onChange={setRange} />
        </Specimen>
        <Specimen label="Segmented · disabled">
          <Segmented
            label="Range, disabled"
            options={RANGES}
            value="15m"
            onChange={() => {}}
            disabled
          />
        </Specimen>
        <Specimen label="Kbd">
          <Kbd keys="⌘K" label="Command K" />
          <Kbd keys="Esc" />
        </Specimen>
      </SpecimenRow>
      <SpecimenRow>
        <Specimen label="Input">
          <Input label="Principal" defaultValue="bi-reader" />
        </Specimen>
        <Specimen label="Hover">
          <Input label="Principal (hover)" defaultValue="bi-reader" data-hover />
        </Specimen>
        <Specimen label="Focus">
          <Input label="Principal (focus)" defaultValue="bi-reader" data-focus />
        </Specimen>
        <Specimen label="Disabled">
          <Input label="Principal (disabled)" defaultValue="bi-reader" disabled />
        </Specimen>
        <Specimen label="Error">
          <Input
            label="Principal (error)"
            defaultValue="bi-writer"
            error="No principal is named bi-writer."
          />
        </Specimen>
        <Specimen label="Long text">
          <Input
            label="Location"
            defaultValue="s3://acme-lake/sales/orders/data/created_at_day=2026-11-18/"
          />
        </Specimen>
      </SpecimenRow>
      <SpecimenRow>
        <Specimen label="Search">
          <Search label="Search Studio" shortcut={{ keys: "⌘K", aria: "Meta+K" }} />
        </Specimen>
        <Specimen label="Focus">
          <Search label="Search Studio (focus)" defaultValue="orders" data-focus />
        </Specimen>
        <Specimen label="Disabled">
          <Search label="Search Studio (disabled)" disabled />
        </Specimen>
      </SpecimenRow>
    </GallerySection>
  );
}
