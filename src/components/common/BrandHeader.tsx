import { t } from "../../content/translations";
import { BrainWaveMark } from "./BrainWaveMark";
import { SpectrumBar } from "./SpectrumBar";

export function BrandHeader() {
  return (
    <>
      <div className="start-hero">
        <SpectrumBar
          leftLabel=""
          rightLabel=""
          position={null}
          showLabels={false}
        />
        <BrainWaveMark />
      </div>
      <h1 className="start-title">{t("appName")}</h1>
    </>
  );
}
