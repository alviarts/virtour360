import { useEffect, useState } from "react"
import { ImagePlus, Trash2, Upload, X } from "lucide-react"
import { useApp } from "../../context/useApp"

function baseName(file: File) {
  return file.name.replace(/\.[^.]+$/, "")
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function UploadModal() {
  const {
    uploadOpen,
    setUploadOpen,
    user,
    setAuthOpen,
    addPanorama,
    panoramas,
    activeProject,
    removePanorama,
    notify,
    scenes,
    replaceSceneId,
    setReplaceSceneId,
    replaceSceneImage,
    pendingGroup,
  } = useApp()
  const [name, setName] = useState("")
  const [files, setFiles] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const replaceTarget = scenes.find((s) => s.id === replaceSceneId)
  const visiblePanoramas = activeProject ? panoramas.filter((p) => p.projectId === activeProject.id) : panoramas

  useEffect(() => {
    if (!files.length) {
      setPreviews([])
      return
    }
    const urls = files.map((file) => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [files])

  if (!uploadOpen) return null

  const close = () => {
    if (busy) return
    setUploadOpen(false)
    setReplaceSceneId(null)
    setFiles([])
    setName("")
    setProgress(0)
  }

  /** Nama untuk tiap file: satu file memakai nama ketikan, banyak file memakai prefix bernomor. */
  const sceneNameFor = (file: File, index: number) => {
    const typed = name.trim()
    if (!typed) return baseName(file)
    return files.length === 1 ? typed : `${typed} ${index + 1}`
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!user) {
      close()
      setAuthOpen(true)
      notify("Masuk dulu untuk mengunggah panorama 360°.")
      return
    }
    const queue = replaceSceneId ? files.slice(0, 1) : files
    if (!queue.length) {
      notify("Pilih file gambar 360° dulu.")
      return
    }

    setBusy(true)
    setProgress(0)
    try {
      if (replaceSceneId) {
        await replaceSceneImage(replaceSceneId, queue[0])
        notify(`Panorama scene "${replaceTarget?.name ?? ""}" diganti.`)
      } else {
        // Satu grup untuk seluruh batch — Add Scene dari grup tetap konsisten
        // meskipun `pendingGroup` di-reset setelah file pertama.
        const group = pendingGroup?.trim() || "Uncategory"
        let added = 0
        let failed = 0
        for (let index = 0; index < queue.length; index += 1) {
          setProgress(index + 1)
          try {
            await addPanorama(sceneNameFor(queue[index], index), queue[index], group)
            added += 1
          } catch {
            failed += 1
          }
        }
        if (failed) {
          notify(`${added} panorama tersimpan, ${failed} gagal. Coba file yang lebih kecil.`)
        } else if (added === 1) {
          notify("Panorama berhasil diunggah dan ditambahkan ke scene.")
        } else {
          notify(`${added} panorama berhasil diunggah dan ditambahkan ke scene.`)
        }
      }
      close()
    } catch {
      notify("Gagal menyimpan panorama. Coba file lebih kecil.")
    } finally {
      setBusy(false)
      setProgress(0)
    }
  }

  const single = replaceSceneId !== null
  const previewUrl = previews[0]

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={close}>
      <div
        className="max-h-[calc(100vh-2rem)] w-full max-w-md animate-fade-up overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">
              {single ? "Ganti panorama scene" : "Unggah panorama 360°"}
            </h2>
            <p className="mt-1 text-[11px] text-zinc-500">
              {single
                ? `Gambar baru akan dipakai scene "${replaceTarget?.name ?? ""}". Tersimpan di akun Anda bila sudah masuk.`
                : "Gambar equirectangular rasio 2:1 (mis. 4096×2048). Bisa pilih banyak gambar sekaligus. Tersimpan di akun Anda bila sudah masuk."}
            </p>
          </div>
          <button onClick={close} className="text-zinc-500 hover:text-zinc-200" aria-label="Tutup">
            <X size={16} />
          </button>
        </div>

        {!user && (
          <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
            <span className="font-semibold">Login diperlukan untuk mengunggah.</span> Publik hanya bisa
            melihat karya.{" "}
            <button type="button" onClick={() => { close(); setAuthOpen(true) }} className="font-semibold underline">
              Masuk sekarang
            </button>{" "}
            untuk menyimpan panorama Anda.
          </div>
        )}

        <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
          {!single && (
            <label className="flex flex-col gap-1.5 text-[11px] text-zinc-400">
              Nama scene {files.length > 1 && <span className="text-zinc-600">(dipakai sebagai awalan bernomor)</span>}
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={files.length > 1 ? "Misal: Lantai 1" : "Misal: Ruang Pamer Utama"}
                className="h-10 rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-xs text-zinc-100 outline-none focus:border-zinc-500"
              />
              {files.length > 1 && (
                <span className="text-[10px] text-zinc-600">
                  Kosongkan untuk memakai nama file: {files.slice(0, 3).map((f) => baseName(f)).join(", ")}
                  {files.length > 3 ? `, +${files.length - 3} lagi` : ""}
                </span>
              )}
            </label>
          )}

          <label className="relative flex h-32 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-zinc-700 bg-zinc-950 text-center transition-colors hover:border-zinc-500">
            {previewUrl ? (
              <>
                <img src={previewUrl} alt="Pratinjau" className="absolute inset-0 h-full w-full object-cover" />
                <span className="relative z-10 mt-auto mb-2 flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur">
                  <ImagePlus size={11} />
                  {files.length > 1 ? `${files.length} gambar dipilih` : files[0]?.name}
                </span>
              </>
            ) : (
              <>
                <Upload size={20} className="text-zinc-500" />
                <span className="px-4 text-[11px] text-zinc-400">
                  {single ? "Klik untuk pilih gambar 360°" : "Klik untuk pilih satu atau banyak gambar 360°"}
                </span>
                <span className="text-[10px] text-zinc-600">JPG / PNG / WebP{single ? "" : " — pilih banyak sekaligus"}</span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              multiple={!single}
              className="hidden"
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? [])
                setFiles(single ? picked.slice(0, 1) : picked)
                e.target.value = ""
              }}
            />
          </label>

          {files.length > 0 && (
            <div className="hide-scrollbar flex max-h-32 flex-col gap-1 overflow-y-auto rounded-lg border border-zinc-800 p-1">
              {files.map((file, index) => (
                <div key={`${file.name}-${file.size}-${index}`} className="flex items-center gap-2 rounded px-1.5 py-1 text-[10px] hover:bg-white/5">
                  <span className="grid size-4 shrink-0 place-items-center rounded bg-zinc-800 text-[8px] font-semibold text-zinc-400">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-zinc-300" title={file.name}>{file.name}</span>
                  <span className="shrink-0 text-zinc-600">{formatBytes(file.size)}</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== index))}
                    title={`Hapus ${file.name}`}
                    aria-label={`Hapus ${file.name}`}
                    className="grid size-5 shrink-0 place-items-center rounded text-zinc-500 hover:text-red-400 disabled:opacity-40"
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="h-10 rounded-lg bg-white text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-50"
          >
            {busy
              ? progress && files.length > 1
                ? `Mengunggah ${progress}/${files.length}…`
                : "Menyimpan…"
              : single
                ? "Ganti panorama scene"
                : files.length > 1
                  ? `Unggah ${files.length} scene sekaligus`
                  : "Unggah & tambahkan scene"}
          </button>
        </form>

        {!single && visiblePanoramas.length > 0 && (
          <div className="mt-5 border-t border-zinc-800 pt-4">
            <p className="mb-2 text-[11px] font-semibold text-zinc-300">Panorama project ini ({visiblePanoramas.length})</p>
            <div className="hide-scrollbar flex max-h-40 flex-col gap-2 overflow-y-auto">
              {visiblePanoramas.map((p) => (
                <div key={p.id} className="flex items-center gap-2 rounded-lg border border-zinc-800 px-2 py-1.5">
                  <span className="min-w-0 flex-1 truncate text-[11px] text-zinc-300">{p.name}</span>
                  <button onClick={() => void removePanorama(p.id)} title="Hapus" className="text-zinc-500 hover:text-red-400">
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="mt-3 text-center text-[10px] text-zinc-600">Total scene tersedia: {scenes.length}</p>
      </div>
    </div>
  )
}
