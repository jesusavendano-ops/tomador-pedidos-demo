import { useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { AppProvider, useApp } from './store'
import { BottomNav, Toast } from './components/ui'
import { HomeScreen, LinkScreen } from './screens/home'
import { NewStoreScreen, ReportStoreScreen, StorePickerScreen } from './screens/stores'
import { CatalogScreen, ProductScreen } from './screens/catalog'
import { CartScreen, OrderDetailScreen, OrdersScreen } from './screens/orders'
import { NoticesScreen, SettingsScreen } from './screens/account'
import type { OrderStatus } from './data'

function Router() {
  const { route } = useApp()
  switch (route.name) {
    case 'link':
      return <LinkScreen />
    case 'home':
      return <HomeScreen />
    case 'pick':
      return <StorePickerScreen />
    case 'newStore':
      return <NewStoreScreen />
    case 'catalog':
      return <CatalogScreen key={route.commerceId} commerceId={route.commerceId} />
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
        Tomador de Pedidos · AF CSA (PIN demo: <b>1234</b>). Simula acciones del portal del mayorista.
      </p>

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
        <legend>Simular Portal Mayorista (AF CSA)</legend>
        {proposed.length === 0 ? (
          <small className="muted">No hay comercios propuestos pendientes.</small>
        ) : (
          proposed.map(c => (
            <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '4px 0' }}>
              <span style={{ fontSize: 13 }}>
                <b>{c.nombre}</b> ({c.flux})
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

        {latestOrder && nextStatusMap[latestOrder.status] && (
          <div style={{ marginTop: 6 }}>
            <small className="muted" style={{ display: 'block', marginBottom: 4 }}>
              Último pedido: <b>{latestOrder.num}</b>
            </small>
            <div className="demo-row">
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
            </div>
          </div>
        )}
      </fieldset>

      <div className="demo-row">
        <button type="button" onClick={() => reset(true)}>
          Probar desde vincular
        </button>
        <button type="button" className="demo-reset" onClick={() => reset(false)}>
          Reiniciar demo
        </button>
      </div>
    </aside>
  )
}

function Shell() {
  const { route } = useApp()
  const [panel, setPanel] = useState(false)
  const showBottomNav = route.name !== 'link'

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
