import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import { AppProvider, useApp, type InviteState } from './store'
import { BottomNav, Toast } from './components/ui'
import { HomeScreen, LinkScreen, LinkWelcomeScreen, SetupPinScreen, UnlockPinScreen } from './screens/home'
import { NewStoreScreen, ReportStoreScreen, StorePickerScreen } from './screens/stores'
import { CatalogScreen, ProductScreen } from './screens/catalog'
import { CartScreen, OrderDetailScreen, OrdersScreen } from './screens/orders'
import { NoticesScreen, SettingsScreen } from './screens/account'
import { INVITE_CODE, type OrderStatus } from './data'
import reviewStyles from './review.css?inline'
import tokenStyles from './tokens.css?inline'

const embeddedReviewStyles = tokenStyles.replace(/:root\b/g, ':host') + `
  :host { font-family: var(--font); color: var(--ink); line-height: 1.45; }
  *, *::before, *::after { box-sizing: border-box; }
  p { margin: 0; }
  button { font: inherit; color: inherit; cursor: pointer; }
  :focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
  .muted { color: var(--ink-3); }
` + reviewStyles + `
  .demo { width: 100%; }
  .demo fieldset { min-inline-size: 0; }
  .opt select { max-width: 65%; }
`

function Router() {
  const { route, catalogInStack } = useApp()
  return (
    <>
      {catalogInStack && (
        <div className="catalog-route" hidden={route.name !== 'catalog'}>
          <CatalogScreen key={catalogInStack.commerceId} commerceId={catalogInStack.commerceId} />
        </div>
      )}
      <RouteScreen />
    </>
  )
}

function RouteScreen() {
  const { route } = useApp()
  switch (route.name) {
    case 'link':
      return <LinkScreen />
    case 'linkWelcome':
      return <LinkWelcomeScreen />
    case 'setupPin':
      return <SetupPinScreen />
    case 'unlockPin':
      return <UnlockPinScreen />
    case 'home':
      return <HomeScreen />
    case 'pick':
      return <StorePickerScreen fromCatalog={route.fromCatalog} />
    case 'newStore':
      return <NewStoreScreen />
    case 'catalog':
      return null
    case 'product':
      return <ProductScreen key={route.id} commerceId={route.commerceId} id={route.id} />
    case 'cart':
      return <CartScreen key={route.commerceId} commerceId={route.commerceId} />
    case 'orders':
      return <OrdersScreen />
    case 'orderDetail':
      return <OrderDetailScreen key={route.id} id={route.id} justSent={route.justSent} />
    case 'report':
      return <ReportStoreScreen key={route.commerceId} commerceId={route.commerceId} />
    case 'notices':
      return <NoticesScreen />
    case 'settings':
      return <SettingsScreen />
  }
}

/* Panel lateral de revisión (no es parte de la app: simula al mayorista AF CSA y estados de prueba) */
function DemoPanel({ onClose }: { onClose?: () => void }) {
  const {
    demo,
    setDemo,
    lang,
    setLang,
    comercios,
    decideCommerce,
    orders,
    advanceOrderStatus,
    cancelOrder,
    pinLockedUntil,
    clearPinFails,
    simulatePriceChange,
    simulateBecameOut,
    simulateExpiredCart,
    jumpToFlow,
    reset,
    showToast,
  } = useApp()

  const proposed = comercios.filter(c => c.estado === 'propuesto')
  const latestOrder = orders[0]
  const nextStatusMap: Record<number, { next: OrderStatus; label: string }> = {
    0: { next: 1, label: 'Pasar a Preparando' },
    1: { next: 2, label: 'Pasar a En camino' },
    2: { next: 3, label: 'Marcar Entregado' },
  }

  return (
    <aside className="demo" aria-label="Panel de revisión">
      <div className="demo-hd">
        <b>Panel de revisión</b>
        {onClose && (
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={20} />
          </button>
        )}
      </div>
      <p className="demo-note">
        Tomador de Pedidos · AF CSA. Código invitación: <b>{INVITE_CODE}</b> · PIN demo: <b>1234</b>.
      </p>

      <fieldset>
        <legend>Entrada y PIN</legend>
        <div className="demo-row" style={{ flexWrap: 'wrap' }}>
          <button type="button" onClick={() => jumpToFlow('link')}>
            Vincular
          </button>
          <button type="button" onClick={() => jumpToFlow('setupPin')}>
            Crear PIN
          </button>
          <button type="button" onClick={() => jumpToFlow('unlockPin')}>
            Entrar con PIN
          </button>
          {pinLockedUntil && pinLockedUntil > Date.now() && (
            <button type="button" onClick={clearPinFails}>
              Quitar bloqueo
            </button>
          )}
        </div>
        <label className="opt">
          <span>
            <b>Invitación</b>
          </span>
          <select
            value={demo.inviteState}
            onChange={e => setDemo({ inviteState: e.target.value as InviteState })}
          >
            <option value="valid">Válida ({INVITE_CODE})</option>
            <option value="used">Ya usada</option>
            <option value="expired">Vencida</option>
            <option value="inactive">Vendedor de baja</option>
          </select>
        </label>
      </fieldset>

      <fieldset>
        <legend>Estado y flujo</legend>
        <label className="opt">
          <input
            type="checkbox"
            checked={demo.online}
            onChange={e => setDemo({ online: e.target.checked })}
          />
          <span>
            <b>En línea</b>
            <small>Desmarca para probar el aviso sin internet</small>
          </span>
        </label>
        <label className="opt">
          <input
            type="checkbox"
            checked={demo.autoApprove}
            onChange={e => setDemo({ autoApprove: e.target.checked })}
          />
          <span>
            <b>Se vinculan solos</b>
            <small>Si está apagado, AF CSA aprueba cada comercio propuesto</small>
          </span>
        </label>
        <label className="opt">
          <input
            type="checkbox"
            checked={demo.simulateNetDrop}
            onChange={e => setDemo({ simulateNetDrop: e.target.checked })}
          />
          <span>
            <b>Caída de red al enviar</b>
            <small>Simula corte tras enviar para probar reintento sin duplicar</small>
          </span>
        </label>
        <label className="opt">
          <span>
            <b>Precisión GPS</b>
          </span>
          <select
            value={demo.gpsAccuracyM}
            onChange={e => setDemo({ gpsAccuracyM: Number(e.target.value) })}
          >
            <option value={15}>15 m (preciso)</option>
            <option value={80}>80 m (&gt;50 m, sin cercanos)</option>
          </select>
        </label>
        <label className="opt">
          <span>
            <b>Idioma / 语言</b>
          </span>
          <select value={lang} onChange={e => setLang(e.target.value as 'es' | 'zh')}>
            <option value="es">Español</option>
            <option value="zh">中文</option>
          </select>
        </label>
      </fieldset>

      <fieldset>
        <legend>Simular cambios en carrito</legend>
        <div className="demo-row" style={{ flexDirection: 'column' }}>
          <button
            type="button"
            onClick={() => {
              simulatePriceChange()
              showToast('RAZA SUPER CAT cambió de $1.50 a $2.25')
            }}
          >
            Cambiar precio Super Cat ($1.50 → $2.25)
          </button>
          <button
            type="button"
            onClick={() => {
              simulateBecameOut()
              showToast('FIEL AMIGO Adulto 1 lb marcado agotado')
            }}
          >
            Agotar Fiel Amigo 1 lb en carrito
          </button>
          <button type="button" onClick={simulateExpiredCart}>
            Vencer líneas (+15 días)
          </button>
        </div>
      </fieldset>

      <fieldset>
        <legend>Simular Portal Mayorista (AF CSA)</legend>
        {proposed.length === 0 ? (
          <small className="muted">No hay comercios propuestos pendientes.</small>
        ) : (
          proposed.map(c => (
            <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '4px 0' }}>
              <span style={{ fontSize: 13 }}>
                <b>{c.nombre}</b> {c.codigoDist ? `(${c.codigoDist})` : ''}
              </span>
              <div className="demo-row">
                <button
                  type="button"
                  onClick={() => {
                    decideCommerce(c.id, true)
                    showToast(`${c.nombre} vinculado por AF CSA`)
                  }}
                >
                  Aprobar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    decideCommerce(c.id, false, 'Fuera de ruta de reparto')
                    showToast(`${c.nombre} rechazado`)
                  }}
                >
                  Rechazar
                </button>
              </div>
            </div>
          ))
        )}

        {latestOrder && (nextStatusMap[latestOrder.status] || latestOrder.status < 2) && (
          <div style={{ marginTop: 6 }}>
            <small className="muted" style={{ display: 'block', marginBottom: 4 }}>
              Último pedido: <b>{latestOrder.num}</b>
            </small>
            <div className="demo-row" style={{ flexWrap: 'wrap' }}>
              {nextStatusMap[latestOrder.status] && (
                <button
                  type="button"
                  onClick={() => {
                    const m = nextStatusMap[latestOrder.status]
                    advanceOrderStatus(latestOrder.id, m.next)
                    showToast(`${latestOrder.num}: ${m.label}`)
                  }}
                >
                  {nextStatusMap[latestOrder.status].label}
                </button>
              )}
              {latestOrder.status < 2 && (
                <button
                  type="button"
                  onClick={() => {
                    cancelOrder(latestOrder.id, 'sin camión ese día')
                    showToast(`${latestOrder.num} cancelado`)
                  }}
                >
                  Cancelar pedido
                </button>
              )}
            </div>
          </div>
        )}
      </fieldset>

      <div className="demo-row">
        <button type="button" className="demo-reset" onClick={() => reset('unlockPin')}>
          Reiniciar demo
        </button>
      </div>
    </aside>
  )
}

function Shell() {
  const { route, hideBottomNav } = useApp()
  const [panel, setPanel] = useState(false)
  const [reviewRoot, setReviewRoot] = useState<ShadowRoot | null>(null)
  const frame = window.frameElement
  const reviewTarget = frame?.getAttribute('data-review-target')

  useEffect(() => {
    if (!reviewTarget) return
    const host = frame?.ownerDocument.getElementById(reviewTarget)
    if (host) setReviewRoot(host.shadowRoot ?? host.attachShadow({ mode: 'open' }))
  }, [frame, reviewTarget])
  const isAuthScreen =
    route.name === 'link' ||
    route.name === 'linkWelcome' ||
    route.name === 'setupPin' ||
    route.name === 'unlockPin'
  const showBottomNav = !isAuthScreen && !hideBottomNav

  return (
    <div className="stage">
      <div className="device-col">
        <div className="device">
          <div className="device-screen">
            <div className="frame">
              <div className="frame-screen">
                <Router />
              </div>
              {showBottomNav && <BottomNav />}
            </div>
            <Toast />
          </div>
        </div>
        <p className="device-cap">Mi Flux · Tomador de Pedidos (AF CSA)</p>
      </div>

      {reviewTarget ? reviewRoot && createPortal(
        <>
          <style>{embeddedReviewStyles}</style>
          <DemoPanel />
        </>,
        reviewRoot,
      ) : (
        <>
          <div className="demo-desktop">
            <DemoPanel />
          </div>
          <button
            type="button"
            className="demo-fab"
            onClick={() => setPanel(true)}
            aria-label="Opciones de demo"
          >
            <SlidersHorizontal size={20} />
          </button>
          {panel && (
            <div className="demo-sheet" onClick={e => e.target === e.currentTarget && setPanel(false)}>
              <DemoPanel onClose={() => setPanel(false)} />
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}
