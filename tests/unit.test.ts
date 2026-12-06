import { beforeAll, afterEach, describe, expect, it } from "vitest"
import { clamp, formatAngle, round } from "../src/lib/format"
import { defaultEffects, effectPresets, effectsToCss, normalizeEffects } from "../src/lib/effects"
import {
  contentHotspots,
  findScene,
  isNodeLink,
  navigationTarget,
  playableScenes,
  polygonHotspots,
  sceneLinks,
} from "../src/lib/sceneGraph"
import { readableTextOn, safeExternalHref } from "../src/lib/color"
import { studioThemeStyle } from "../src/lib/viewerTheme"
import { hotspotMarkerConfig } from "../src/lib/hotspotMarkers"
import { defaultStudioConfig, normalizeStudioConfig } from "../src/types/studio"
import { defaultHotspotStyle, hotspotKindLabels, hotspotKinds, type Hotspot, type Scene } from "../src/types/tour"
import { hashPassword, loadProfileLock, makePublicUid, unlockProfile } from "../src/lib/publicStore"
import { NAV_LINKS, NAV_MENUS, NAV_ROUTE } from "../src/lib/navMenus"

const makeSpot = (over: Partial<Hotspot> = {}): Hotspot => ({
  id: "h1", type: "info", yaw: 45, pitch: -10, title: "Spot", style: defaultHotspotStyle, ...over,
})

const makeScene = (hotspots: Hotspot[] = [], id = "s1"): Scene => ({
  id, name: "Scene", description: "", group: "Uncategory", panorama: "/p.jpg", thumbnail: "/t.jpg",
  initialView: { yaw: 0, pitch: 0, zoom: 70 }, hotspots,
  project: { title: "P", role: "", client: "", year: "2026", tags: [] },
})

describe("unit — format & effects", () => {
  it("clamp/round/formatAngle", () => {
    expect(clamp(120, 0, 100)).toBe(100)
    expect(clamp(-5, 0, 100)).toBe(0)
    expect(round(1.234, 2)).toBe(1.23)
    expect(formatAngle(89.6)).toBe("90")
  })

  it("normalizeEffects mengisi default dan effectsToCss lengkap", () => {
    expect(normalizeEffects({ brightness: 80 }).brightness).toBe(80)
    expect(normalizeEffects({}).saturate).toBe(defaultEffects.saturate)
    const css = effectsToCss(normalizeEffects({ hue: -20 }))
    expect(css).toContain("brightness(100%)")
    expect(css).toContain("hue-rotate(-20deg)")
    expect(css.split(" ").length).toBe(6)
    expect(effectPresets.mono.grayscale).toBe(100)
  })
})

describe("unit — sceneGraph", () => {
  it("navigationTarget & isNodeLink hanya untuk scene + target", () => {
    const nav = makeSpot({ type: "scene", targetSceneId: "s2" })
    const info = makeSpot({ type: "info", targetSceneId: "s2" })
    expect(navigationTarget(nav)).toBe("s2")
    expect(isNodeLink(nav)).toBe(true)
    expect(isNodeLink(info)).toBe(false)
  })

  it("sceneLinks mengirim derajat sebagai string 'Ndeg' (bukan radian)", () => {
    const a = makeSpot({ id: "a", type: "scene", targetSceneId: "s2", yaw: 120, pitch: -15 })
    const b = makeSpot({ id: "b", type: "scene", targetSceneId: "s3", yaw: -40, pitch: 8 })
    expect(sceneLinks(makeScene([a, b]))).toEqual([
      { nodeId: "s2", position: { yaw: "120deg", pitch: "-15deg" } },
      { nodeId: "s3", position: { yaw: "-40deg", pitch: "8deg" } },
    ])
  })

  it("contentHotspots memisahkan panah navigasi dari marker konten", () => {
    const nav = makeSpot({ id: "nav", type: "scene", targetSceneId: "s2" })
    const product = makeSpot({ id: "prod", kind: "product", targetSceneId: "s2" })
    const spots = contentHotspots(makeScene([nav, product]))
    expect(spots.map((s) => s.id)).toEqual(["prod"])
  })

  it("findScene fallback ke scene pertama", () => {
    const scenes = [makeScene([], "first"), makeScene([], "second")]
    expect(findScene(scenes, "missing").id).toBe("first")
  })

  it("playableScenes membuang scene tanpa panorama (payload lama)", () => {
    const ok = makeScene([], "ok")
    const broken = { ...makeScene([], "broken"), panorama: "" }
    const missing = { ...makeScene([], "missing"), panorama: undefined as never, hotspots: undefined as never }
    const result = playableScenes([ok, broken, missing])
    expect(result.map((scene) => scene.id)).toEqual(["ok"])
    // Scene yang kehilangan array hotspot tetap aman dipakai viewer.
    const noHotspots = { ...ok, hotspots: undefined as never }
    expect(playableScenes([noHotspots])[0].hotspots).toEqual([])
  })

  it("polygon dipisah dari marker konten", () => {
    const area = makeSpot({
      id: "area",
      type: "info",
      polygon: { kind: "shape", points: [{ yaw: 0, pitch: 0 }, { yaw: 10, pitch: 0 }, { yaw: 10, pitch: 10 }] },
    })
    const point = makeSpot({ id: "point" })
    const scene = makeScene([area, point])
    expect(contentHotspots(scene).map((spot) => spot.id)).toEqual(["point"])
    expect(polygonHotspots(scene).map((spot) => spot.id)).toEqual(["area"])
  })
})

describe("unit — marker hotspot", () => {
  it("marker publik tetap punya ikon, efek, bentuk, label, dan ukuran", () => {
    const spot = makeSpot({
      id: "spot-a",
      title: "Halo <dunia>",
      style: { ...defaultHotspotStyle, size: 5, opacity: 50, showLabel: true, shape: "square", icon: "info", effect: "pulse" },
    })
    const marker = hotspotMarkerConfig(spot, { data: { targetSceneId: null } })
    expect(marker.id).toBe("spot-a")
    expect(marker.position).toEqual({ yaw: "45deg", pitch: "-10deg" })
    expect(marker.size?.width).toBe(marker.size?.height)
    expect(marker.data).toMatchObject({ hotspotId: "spot-a", targetSceneId: null })
    const html = String(marker.html)
    expect(html).toContain("hs-pulse")
    expect(html).toContain("hs-shape-square")
    expect(html).toContain("opacity:0.5")
    expect(html).toContain("<svg")
    expect(html).toContain("hs-label")
    // Judul di-escape agar tidak menyuntik markup ke tooltip/label.
    expect(html).toContain("Halo &lt;dunia&gt;")
  })

  it("marker studio punya petunjuk geser, marker publik tidak", () => {
    expect(String(hotspotMarkerConfig(makeSpot(), { draggable: true }).html)).toContain("Geser untuk memindahkan")
    expect(String(hotspotMarkerConfig(makeSpot()).html)).not.toContain("Geser untuk memindahkan")
  })
})

describe("unit — tema & CTA viewer publik", () => {
  it("CTA default nonaktif dan ikut dinormalisasi", () => {
    expect(defaultStudioConfig.cta.enabled).toBe(false)
    const merged = normalizeStudioConfig({ cta: { title: "Sewa" } as never })
    expect(merged.cta.enabled).toBe(false)
    expect(merged.cta.title).toBe("Sewa")
    expect(normalizeStudioConfig({ cta: { enabled: true } as never }).cta.enabled).toBe(true)
  })

  it("safeExternalHref menolak javascript: dan menjaga mailto/tel/https", () => {
    expect(safeExternalHref("javascript:alert(1)")).toBe("")
    expect(safeExternalHref("mailto:halo@example.com")).toBe("mailto:halo@example.com")
    expect(safeExternalHref("tel:+62812345")).toBe("tel:+62812345")
    expect(safeExternalHref("https://wa.me/62812345")).toBe("https://wa.me/62812345")
  })

  it("warna teks CTA tetap terbaca dan variabel tema terbentuk", () => {
    expect(readableTextOn("#ffffff")).toBe("#09090b")
    expect(readableTextOn("#000000")).toBe("#ffffff")
    const style = studioThemeStyle(normalizeStudioConfig({ theme: { primaryColor: "#123456" } as never })) as Record<string, unknown>
    expect(style["--studio-primary"]).toBe("#123456")
    expect(String(style.fontFamily)).toContain("Inter")
  })

  it("desain hotspot ikut diteruskan ke viewer publik", () => {
    const style = studioThemeStyle(normalizeStudioConfig({
      hotspot: { background: "#112233", iconColor: "#445566" } as never,
    })) as Record<string, unknown>
    expect(style["--studio-hs-bg"]).toBe("#112233")
    expect(style["--studio-hs-icon"]).toBe("#445566")
    // Alpha "#000000,35%" dari panel Design harus jadi rgba() yang valid di CSS.
    expect(style["--studio-hs-label-bg"]).toBe("rgba(0,0,0,0.35)")
    // Tanpa config, viewer memakai default Studio (bukan string kosong).
    const fallback = studioThemeStyle(normalizeStudioConfig(null)) as Record<string, unknown>
    expect(fallback["--studio-hs-bg"]).toBe(defaultStudioConfig.hotspot.background)
  })
})

describe("unit — studio config & publicStore", () => {
  it("normalizeStudioConfig menggabungkan partial dengan default", () => {
    const merged = normalizeStudioConfig({ theme: { primaryColor: "#123456" } as never })
    expect(merged.theme.primaryColor).toBe("#123456")
    expect(merged.theme.preset).toBe(defaultStudioConfig.theme.preset)
    expect(merged.hotspot.icons.Point).toBe(defaultStudioConfig.hotspot.icons.Point)
    expect(merged.hotspot.distort).toEqual(defaultStudioConfig.hotspot.distort)
  })

  it("9 hotspot kind lengkap & punya label", () => {
    expect(hotspotKinds).toHaveLength(9)
    for (const kind of hotspotKinds) expect(hotspotKindLabels[kind]).toBeTruthy()
  })

  it("hashPassword deterministik dan membedakan input", () => {
    expect(hashPassword("rahasia")).toBe(hashPassword("rahasia"))
    expect(hashPassword("rahasia")).not.toBe(hashPassword("salah"))
    expect(hashPassword("")).toBeTruthy()
  })

  it("makePublicUid aman untuk URL", () => {
    const uid = makePublicUid()
    expect(uid).toMatch(/^[a-z0-9]{10}$/)
  })
})

describe("unit — kunci profil portofolio", () => {
  // lingkungan Node (vitest) tak punya Web Storage — sediakan stub minimal.
  const store = new Map<string, string>()
  beforeAll(() => {
    ;(globalThis as any).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v) },
      removeItem: (k: string) => { store.delete(k) },
    }
    ;(globalThis as any).sessionStorage = {
      getItem: (k: string) => store.get(`ss:${k}`) ?? null,
      setItem: (k: string, v: string) => { store.set(`ss:${k}`, v) },
      removeItem: (k: string) => { store.delete(`ss:${k}`) },
    }
  })
  afterEach(() => store.clear())

  it("loadProfileLock default nonaktif", () => {
    const lock = loadProfileLock("tidak-ada-slug")
    expect(lock.enabled).toBe(false)
  })

  it("unlockProfile menolak password salah dan menerima password benar", async () => {
    localStorage.setItem("virtour360.profileLock:qa-slug", JSON.stringify({ enabled: true, hash: hashPassword("rahasia123") }))
    expect(await unlockProfile("qa-slug", "salah")).toBe(false)
    expect(await unlockProfile("qa-slug", "rahasia123")).toBe(true)
    sessionStorage.removeItem("virtour360.unlocked:profile:qa-slug")
  })

  it("unlockProfile langsung terbuka bila tidak dikunci", async () => {
    expect(await unlockProfile("bebas-slug", "apa saja")).toBe(true)
  })
})

describe("unit — menu navigasi publik", () => {
  it("setiap menu tingkat atas punya rute", () => {
    for (const link of NAV_LINKS) expect(NAV_ROUTE[link]).toBeTruthy()
    expect(NAV_ROUTE.Explore).toBe("customers")
  })

  it("semua submenu Product/Resources membuka rute nyata", () => {
    const entries = [...(NAV_MENUS.Product ?? []), ...(NAV_MENUS.Resources ?? [])]
    expect(entries.length).toBeGreaterThan(0)
    for (const entry of entries) {
      expect(entry.title).toBeTruthy()
      expect(entry.detail).toBeTruthy()
      expect(entry.route).toMatch(/^#\/[a-z0-9/-]+$/)
    }
    expect(NAV_MENUS.Product?.map((entry) => entry.title)).toEqual([
      "Studio", "Scene & hotspot", "Publish & embed", "Pricing",
    ])
    expect(NAV_MENUS.Resources?.some((entry) => entry.route === "#/resources/changelog")).toBe(true)
  })
})
