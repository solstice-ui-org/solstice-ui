import { WinterSnow } from '@solstice-ui/react/winter-snow';

export default function SiteSnowOverlay() {
  return (
    <WinterSnow
      storageKey="solstice-home-snow"
      density={78}
      speed={1}
      maxPileHeight={9.5}
      frostIntensity="medium"
      theme="auto"
      respectReducedMotion={true}
      toggleClassName="!top-[76px] !right-5 sm:!right-8"
    />
  );
}
