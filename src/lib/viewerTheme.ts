import type { CSSProperties } from "react"
import { panoColor } from "./color"
import { defaultStudioConfig, type StudioConfig } from "../types/studio"

/**
 * Variabel tema yang dipakai portfolio maupun viewer publik.
 * Termasuk desain hotspot (panel Design → Hotspot) supaya marker di tour
 * publik memakai warna, border, dan label yang sama dengan Studio.
 */
export function studioThemeStyle(config?: Partial<StudioConfig> | null): CSSProperties {
  const theme = config?.theme ?? defaultStudioConfig.theme
  const hotspot = config?.hotspot ?? defaultStudioConfig.hotspot
  const label = hotspot.label ?? defaultStudioConfig.hotspot.label
  return {
    "--studio-primary": theme.primaryColor || defaultStudioConfig.theme.primaryColor,
    "--studio-text": theme.textColor || defaultStudioConfig.theme.textColor,
    "--studio-hs-bg": hotspot.background || defaultStudioConfig.hotspot.background,
    "--studio-hs-icon": hotspot.iconColor || defaultStudioConfig.hotspot.iconColor,
    "--studio-hs-border": hotspot.keepPositionOnZoom ? "rgba(255,255,255,.85)" : "transparent",
    "--studio-hs-label-size": `${label.fontSize}px`,
    "--studio-hs-label-spacing": `${label.letterSpacing}px`,
    "--studio-hs-label-weight": label.fontWeight,
    "--studio-hs-label-pad-x": `${label.paddingX}px`,
    "--studio-hs-label-pad-y": `${label.paddingY}px`,
    "--studio-hs-label-radius": `${label.radius}px`,
    // Panel Design menyimpan alpha sebagai "#RRGGBB,NN%" — CSS butuh rgba().
    "--studio-hs-label-bg": panoColor(label.background, "rgba(0,0,0,.35)"),
    "--studio-hs-label-color": label.textColor,
    "--studio-hs-label-transform": label.uppercase ? "uppercase" : "none",
    "--studio-hs-label-style": label.italic ? "italic" : "normal",
    fontFamily: `"${theme.primaryFont || defaultStudioConfig.theme.primaryFont}", "${theme.secondaryFont || defaultStudioConfig.theme.secondaryFont}", sans-serif`,
  } as CSSProperties
}
