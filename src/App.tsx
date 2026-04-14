import { useCallback, useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'

const platform = Capacitor.getPlatform()
const isNative = Capacitor.isNativePlatform()

const defaultWebHint =
  'Uses your browser camera. For the device camera UI, run the iOS or Android app.'

export function App() {
  const [hint, setHint] = useState(isNative ? '' : defaultWebHint)
  const [showWebOverlay, setShowWebOverlay] = useState(false)
  const [lastPhoto, setLastPhoto] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const stopWebCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setShowWebOverlay(false)
  }, [])

  useEffect(() => {
    document.body.style.overflow = showWebOverlay ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [showWebOverlay])

  useEffect(() => {
    if (!showWebOverlay) return
    const video = videoRef.current
    const stream = streamRef.current
    if (!video || !stream) return
    video.srcObject = stream
    void video.play()
    return () => {
      video.srcObject = null
    }
  }, [showWebOverlay])

  const captureWebPhoto = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    const w = video.videoWidth
    const h = video.videoHeight
    if (!w || !h) return
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, w, h)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92)
    stopWebCamera()
    setLastPhoto(dataUrl)
  }, [stopWebCamera])

  const openWebCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setHint('Camera is not supported in this browser.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      streamRef.current = stream
      setShowWebOverlay(true)
    } catch {
      setHint('Could not access the camera. Check permissions and try again.')
    }
  }, [])

  const captureWithNativeCamera = useCallback(async () => {
    const photo = await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: CameraResultType.Uri,
      source: CameraSource.Camera,
    })
    if (photo.webPath) {
      setLastPhoto(photo.webPath)
    }
  }, [])

  const handleOpenCamera = useCallback(async () => {
    setHint('')
    try {
      if (isNative) {
        await captureWithNativeCamera()
      } else {
        await openWebCamera()
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      if (!/cancel|dismiss|User cancelled/i.test(msg)) {
        setHint('Something went wrong. Try again.')
      }
    }
  }, [captureWithNativeCamera, openWebCamera])

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
      <header
        className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 md:hidden"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
            Camera Proto
          </p>
          <h1 className="text-lg font-semibold leading-tight">Camera</h1>
        </div>
        <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {platform}
        </span>
      </header>

      <header className="hidden border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:block">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-6 px-6 py-5">
          <div>
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
              Capacitor + Vite + TypeScript
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Camera Proto</h1>
            <p className="mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-400">
              Take photos in the browser or in the iOS / Android app.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              {isNative ? 'Native app' : 'Web browser'}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              {platform}
            </span>
          </div>
        </div>
      </header>

      <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden md:min-h-0">
        {showWebOverlay && (
          <div className="fixed inset-0 z-50 flex flex-col bg-black" role="dialog" aria-modal="true">
            <video
              ref={videoRef}
              className="h-full w-full flex-1 object-cover"
              playsInline
              autoPlay
              muted
            />
            <div
              className="flex shrink-0 items-center justify-center gap-6 border-t border-white/10 bg-black/80 px-6 py-6"
              style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
            >
              <button
                type="button"
                onClick={stopWebCamera}
                className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={captureWebPhoto}
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-white bg-white/20 shadow-lg ring-4 ring-white/30 transition hover:scale-105 active:scale-95"
                aria-label="Take photo"
              >
                <span className="h-11 w-11 rounded-full bg-white" />
              </button>
              <span className="w-[5.5rem]" aria-hidden />
            </div>
          </div>
        )}

        <div className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-8 md:py-12">
          <button
            type="button"
            onClick={handleOpenCamera}
            className="inline-flex items-center gap-3 rounded-full bg-indigo-600 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50 dark:focus-visible:ring-offset-slate-950"
          >
            <span className="text-2xl leading-none" aria-hidden>
              📷
            </span>
            Open camera
          </button>
          {hint ? (
            <p className="max-w-sm text-center text-sm text-slate-500 dark:text-slate-400">
              {hint}
            </p>
          ) : null}
          {lastPhoto ? (
            <div className="w-full max-w-md">
              <p className="mb-2 text-center text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Last photo
              </p>
              <img
                src={lastPhoto}
                alt="Last captured photo"
                className="max-h-[50vh] w-full rounded-2xl border border-slate-200 object-contain shadow-md dark:border-slate-800"
              />
            </div>
          ) : null}
        </div>

        <div className="mx-auto w-full max-w-5xl shrink-0 border-t border-slate-200 px-4 py-4 dark:border-slate-800 md:px-6 md:py-6">
          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-6">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Status</h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li className="flex justify-between gap-4">
                  <span className="text-slate-600 dark:text-slate-400">Platform</span>
                  <span className="font-medium">{platform}</span>
                </li>
                <li className="flex justify-between gap-4">
                  <span className="text-slate-600 dark:text-slate-400">Native shell</span>
                  <span className="font-medium">{isNative ? 'Yes' : 'No'}</span>
                </li>
              </ul>
            </section>
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-6">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Tips</h2>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                On a phone, use the native app build for the system camera UI. In the desktop
                browser, allow camera access when prompted.
              </p>
            </section>
          </div>
        </div>
      </main>

      <nav
        className="flex shrink-0 justify-around border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        <a
          href="#"
          className="flex flex-1 flex-col items-center gap-1 py-2 text-indigo-600 dark:text-indigo-400"
          aria-current="page"
        >
          <span className="text-lg" aria-hidden>
            ●
          </span>
          <span className="text-xs font-medium">Camera</span>
        </a>
        <a href="#" className="flex flex-1 flex-col items-center gap-1 py-2 text-slate-400">
          <span className="text-lg" aria-hidden>
            ○
          </span>
          <span className="text-xs font-medium">Library</span>
        </a>
        <a href="#" className="flex flex-1 flex-col items-center gap-1 py-2 text-slate-400">
          <span className="text-lg" aria-hidden>
            ○
          </span>
          <span className="text-xs font-medium">Profile</span>
        </a>
      </nav>
    </div>
  )
}
