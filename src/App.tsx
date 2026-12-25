import { useEffect } from 'react'
import { UniversalAppsNavBar, UpdateNotice } from '@unisim/sdk'
import AppMenu, { ABOUT } from './components/Header/AppMenu'
import ProductLogo from './components/Header/ProductLogo'
import DiyApp from './components/diy/DiyApp'
import Landing from './components/landing/Landing'
import PartsApp from './components/parts/PartsApp'
import ReplaceDialog from './components/ReplaceDialog'
import { CONTAINER } from './lib/layout'
import { navigate } from './lib/route'
import { useRoute } from './lib/useRoute'
import { useDiyStore } from './stores/diyStore'
import { useReplaceStore } from './stores/replaceStore'
import { useThemeStore } from './stores/themeStore'

const REPO_URL = 'https://github.com/universal-simulation-ltd/Universal_DIY'

export default function App() {
  const route = useRoute()
  const origin = useDiyStore((s) => s.origin)
  // The RESOLVED theme ('system' already turned into light or dark), which the
  // navbar paints with; see stores/themeStore.ts.
  const theme = useThemeStore((s) => s.effective)
  const asking = useReplaceStore((s) => s.asking)
  const stopAsking = useReplaceStore((s) => s.close)

  // A shared link carries a whole design in its hash, and whoever followed it
  // wants that box — not a menu asking what they are building. So a link always
  // opens the calculator whatever path it points at, which also means every
  // link shared before the landing page existed still works. Only /parts
  // outranks it: nobody arrives there by accident, and a stale hash from an
  // earlier box must not drag them back to the box page.
  const followedALink = origin === 'link' && route !== 'parts'
  const showCalculator = route === 'cutlist' || followedALink

  // Decided during render rather than in an effect, so the landing page never
  // flashes up for a frame first; the effect only tidies the address bar
  // afterwards, keeping the hash so the design in it survives a reload.
  useEffect(() => {
    if (followedALink && route === 'home') navigate('cutlist', { keepHash: true, replace: true })
  }, [followedALink, route])

  return (
    <div className="flex flex-col min-h-screen bg-slate-100">
      <UniversalAppsNavBar
        // Signed in, the bar says whose it is: "Bradley’s DIY" ("James’ DIY",
        // "My DIY" with no name), and Tune this app gets the account area (James, 2026-11-10 rollout).
        // The account box is Tune this app ▸ Your Universal ID (Call me, App name — "Your …" or the
        // product's own name — email, the hub, Sign out), as BlackBook and PDF; no greeting in the bar
        // (James, 2026-10-30: "make this style the global rule").
        accountInTune
        personalTitle={(name) => (name ? `${/s$/i.test(name.trim()) ? `${name}’` : `${name}’s`} DIY` : 'My DIY')}
        product="diy"
        productLogo={<ProductLogo />}
        productHomeHref={import.meta.env.BASE_URL}
        actions={<AppMenu />}
        about={ABOUT}
        actionsLabel="Example boxes"
        // `themeStore` puts this app's colour scheme in Tune this app (Light /
        // Dark / Match my device, over the account's global choice). `theme`
        // stays the RESOLVED value the bar paints with.
        theme={theme}
        themeStore={useThemeStore}
        suiteSwitcherIconSrc={`${import.meta.env.BASE_URL}unisim-icon.png`}
        contentClassName={CONTAINER}
        className="no-print"
      />

      {/* Renders nothing until this tab is genuinely running superseded code.
          See the SDK's useAppUpdate: an autoUpdate PWA hands the new worker
          control but leaves the running page on its old JavaScript. */}
      <div className={`${CONTAINER} no-print pt-4`}>
        <UpdateNotice />
      </div>

      {asking && (
        <ReplaceDialog
          name={asking.name}
          size={asking.size}
          onKeep={() => {
            if (!asking.keep()) return false
            stopAsking()
            asking.go()
            return true
          }}
          onReplace={() => {
            stopAsking()
            asking.go()
          }}
          onCancel={stopAsking}
        />
      )}

      <main className="flex-1">
        {showCalculator ? <DiyApp /> : route === 'parts' ? <PartsApp /> : <Landing />}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white">
        <div className={`${CONTAINER} py-4 flex flex-row items-center gap-3 sm:gap-4 text-xs text-slate-500`}>
          <span>
            100% free — every feature, no paywalls. Open source, hosted by{' '}
            <a
              href="https://www.unisim.co.uk"
              target="_blank"
              rel="noreferrer"
              className="text-slate-700 hover:text-amber-700 underline-offset-2 hover:underline"
            >
              UNI SIM
            </a>
          </span>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="Universal DIY on GitHub"
            title="View source on GitHub"
            className="ml-auto shrink-0 inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true">
              <path d="M12 .5C5.65.5.5 5.65.5 12.02c0 5.09 3.29 9.4 7.86 10.92.57.1.78-.25.78-.55 0-.27-.01-1-.02-1.96-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.95.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.18 1.18.92-.26 1.91-.39 2.89-.39.98 0 1.97.13 2.89.39 2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.18 1.82 1.18 3.08 0 4.42-2.69 5.39-5.26 5.68.41.35.77 1.05.77 2.12 0 1.53-.01 2.76-.01 3.14 0 .3.21.66.79.55 4.57-1.52 7.86-5.83 7.86-10.92C23.5 5.65 18.35.5 12 .5z" />
            </svg>
            <span className="hidden sm:inline">GitHub</span>
          </a>
        </div>
      </footer>
    </div>
  )
}
