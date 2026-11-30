import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  INITIAL_CARTS,
  INITIAL_COMMERCES,
  INITIAL_NOTICES,
  INITIAL_ORDERS,
  priceFor,
  productById,
  SELLER,
  type Commerce,
  type Correction,
  type Notice,
  type Order,
  type OrderLine,
  type OrderStatus,
} from './data'
import { dict, type Lang } from './i18n'

export type Tab = 'home' | 'order' | 'orders'

export type Route =
  | { name: 'link' }
  | { name: 'home' }
  | { name: 'pick' }
  | { name: 'newStore' }
  | { name: 'catalog'; commerceId: string }
  | { name: 'product'; commerceId: string; id: string }
  | { name: 'cart'; commerceId: string }
  | { name: 'orderDetail'; id: string; justSent?: boolean }
  | { name: 'orders' }
  | { name: 'report'; commerceId: string }
  | { name: 'notices' }
  | { name: 'settings' }

export interface DemoOpts {
  online: boolean
  autoApprove: boolean
  proposeEnabled: boolean
}

export interface ToastData {
  text: string
  action?: { label: string; run: () => void }
}

const STORAGE_KEY = 'tomador-flux-v2'

interface PersistedState {
  linked: boolean
  pin: string | null
  pinAsked: boolean
  lang: Lang
  activeCommerceId: string | null
  comercios: Commerce[]
  carts: Record<string, OrderLine[]>
  orders: Order[]
  notices: Notice[]
  corrections: Correction[]
  favorites: string[]
  ordSeq: number
  demo: DemoOpts
}

function initialPersisted(): PersistedState {
  return {
    linked: true,
    pin: '1234',
    pinAsked: true,
    lang: 'es',
    activeCommerceId: null,
    comercios: INITIAL_COMMERCES.map(c => ({ ...c, rastro: [...c.rastro] })),
    carts: Object.fromEntries(
      Object.entries(INITIAL_CARTS).map(([k, v]) => [k, v.map(l => ({ ...l }))])
    ),
    orders: INITIAL_ORDERS.map(o => ({ ...o, lines: o.lines.map(l => ({ ...l })), hist: [...o.hist] })),
    notices: INITIAL_NOTICES.map(n => ({ ...n })),
    corrections: [],
    favorites: ['supercat', 'aguazul'],
    ordSeq: 1041,
    demo: {
      online: true,
      autoApprove: false,
      proposeEnabled: true,
    },
  }
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore storage errors
  }
  return initialPersisted()
}

const money = (n: number) => `$${n.toFixed(2)}`
const r2 = (n: number) => Math.round(n * 100) / 100

interface AppCtx {
  t: ReturnType<typeof dict>
  money: (n: number) => string
  lang: Lang
  setLang: (l: Lang) => void
  route: Route
  tab: Tab
  go: (r: Route) => void
  replace: (r: Route) => void
  back: () => void
  goTab: (t: Tab) => void
  linked: boolean
  setLinked: (v: boolean) => void
  pin: string | null
  setPin: (p: string | null) => void
  pinAsked: boolean
  setPinAsked: (v: boolean) => void
  comercios: Commerce[]
  commerceById: (id: string) => Commerce | undefined
  activeCommerceId: string | null
  setActiveCommerceId: (id: string | null) => void
  carts: Record<string, OrderLine[]>
  setCartQty: (commerceId: string, productId: string, qty: number) => void
  orders: Order[]
  sendOrder: (commerceId: string) => string
  advanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void
  proposeExistingCommerce: (commerceId: string, contacto?: string, wa?: string) => Commerce
  createNewCommerce: (payload: {
    nombre: string
    ruc: string
    dv: string
    ciudad: string
    contacto: string
    wa: string
    foto: boolean
  }) => Commerce
  decideCommerce: (commerceId: string, approve: boolean, motivo?: string) => void
  notices: Notice[]
  markAllNoticesRead: () => void
  corrections: Correction[]
  addCorrection: (commerceId: string, tipo: string, txt: string) => void
  favorites: string[]
  toggleFavorite: (productId: string) => void
  demo: DemoOpts
  setDemo: (patch: Partial<DemoOpts>) => void
  reset: (startUnlinked?: boolean) => void
  toast: ToastData | null
  showToast: (text: string, action?: ToastData['action']) => void
}

const Ctx = createContext<AppCtx | null>(null)

const tabOf = (r: Route): Tab => {
  if (r.name === 'home' || r.name === 'settings' || r.name === 'notices') return 'home'
  if (r.name === 'orders' || r.name === 'orderDetail' || r.name === 'cart') return 'orders'
  return 'order'
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [st, setSt] = useState<PersistedState>(loadState)
  const [stack, setStack] = useState<Route[]>(() => [st.linked ? { name: 'home' } : { name: 'link' }])
  const [toast, setToast] = useState<ToastData | null>(null)
  const toastTimer = useRef<number>()

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st))
    } catch {
      // ignore
    }
  }, [st])

  const route = stack[stack.length - 1]
  const tab = tabOf(route)

  const go = (r: Route) => setStack(s => [...s, r])
  const replace = (r: Route) => setStack(s => [...s.slice(0, -1), r])
  const back = () => setStack(s => (s.length > 1 ? s.slice(0, -1) : [{ name: 'home' }]))
  const goTab = (next: Tab) => {
    if (next === 'home') setStack([{ name: 'home' }])
    else if (next === 'orders') setStack([{ name: 'orders' }])
    else {
      if (st.activeCommerceId) setStack([{ name: 'catalog', commerceId: st.activeCommerceId }])
      else setStack([{ name: 'pick' }])
    }
  }

  const showToast = (text: string, action?: ToastData['action']) => {
    window.clearTimeout(toastTimer.current)
    if (!text) {
      setToast(null)
      return
    }
    setToast({ text, action })
    toastTimer.current = window.setTimeout(() => setToast(null), action ? 4000 : 2500)
  }

  const commerceById = (id: string) => st.comercios.find(c => c.id === id)

  const setCartQty = (commerceId: string, productId: string, qty: number) => {
    setSt(prev => {
      const current = prev.carts[commerceId] ?? []
      const nextLines =
        qty <= 0
          ? current.filter(l => l.productId !== productId)
          : current.some(l => l.productId === productId)
            ? current.map(l => (l.productId === productId ? { ...l, qty } : l))
            : [...current, { productId, qty }]
      const nextCarts = { ...prev.carts }
      if (nextLines.length === 0) delete nextCarts[commerceId]
      else nextCarts[commerceId] = nextLines
      return { ...prev, carts: nextCarts }
    })
  }

  const sendOrder = (commerceId: string) => {
    const lines = (st.carts[commerceId] ?? []).filter(l => !productById(l.productId).out)
    const total = r2(lines.reduce((acc, l) => acc + priceFor(productById(l.productId), l.qty).total, 0))
    const num = `PD-${st.ordSeq}`
    const id = `ord-${st.ordSeq}`
    const nowTime = new Date().toLocaleTimeString('es-PA', { hour: 'numeric', minute: '2-digit' })
    const newOrder: Order = {
      id,
      num,
      commerceId,
      at: `Hoy, ${nowTime}`,
      status: 0,
      lines,
      total,
      hist: [`Creado por ${SELLER.name} con su PIN`],
    }
    setSt(prev => {
      const nextCarts = { ...prev.carts }
      const remainingOut = (prev.carts[commerceId] ?? []).filter(l => productById(l.productId).out)
      if (remainingOut.length > 0) nextCarts[commerceId] = remainingOut
      else delete nextCarts[commerceId]
      return {
        ...prev,
        carts: nextCarts,
        orders: [newOrder, ...prev.orders],
        ordSeq: prev.ordSeq + 1,
      }
    })
    return id
  }

  const advanceOrderStatus = (orderId: string, nextStatus: OrderStatus) => {
    const labels: Record<OrderStatus, string> = {
      0: 'Recibido por AF CSA',
      1: 'AF CSA lo pasó a Preparando',
      2: 'AF CSA lo pasó a En camino',
      3: 'AF CSA lo marcó como Entregado',
      4: 'AF CSA canceló el pedido',
    }
    setSt(prev => ({
      ...prev,
      orders: prev.orders.map(o =>
        o.id === orderId ? { ...o, status: nextStatus, hist: [...o.hist, labels[nextStatus]] } : o
      ),
    }))
  }

  const proposeExistingCommerce = (commerceId: string, contacto?: string, wa?: string) => {
    let updated!: Commerce
    setSt(prev => ({
      ...prev,
      comercios: prev.comercios.map(c => {
        if (c.id !== commerceId) return c
        const nextEstado = prev.demo.autoApprove ? 'vinculado' : 'propuesto'
        updated = {
          ...c,
          contacto: contacto || c.contacto,
          wa: wa || c.wa,
          propuso: SELLER.name,
          hace: 'hace un momento',
          estado: nextEstado,
          rastro: [
            ...c.rastro,
            `Propuesto por ${SELLER.name}`,
            ...(prev.demo.autoApprove ? ['Vinculado automáticamente'] : []),
          ],
        }
        return updated
      }),
    }))
    return updated
  }

  const createNewCommerce = (payload: {
    nombre: string
    ruc: string
    dv: string
    ciudad: string
    contacto: string
    wa: string
    foto: boolean
  }) => {
    const id = `c-${Date.now().toString(36)}`
    const nextEstado = st.demo.autoApprove ? 'vinculado' : 'propuesto'
    const c: Commerce = {
      id,
      nombre: payload.nombre,
      flux: `FLX-${107000 + st.comercios.length}`,
      codigoDist: `C-0${600 + st.comercios.length}`,
      ruc: payload.ruc,
      dv: payload.dv,
      ciudad: payload.ciudad || 'Panamá',
      distanciaM: 45,
      contacto: payload.contacto,
      wa: payload.wa,
      estado: nextEstado,
      propuso: SELLER.name,
      hace: 'hace un momento',
      foto: payload.foto,
      nuevo: true,
      porValidar: true,
      rastro: [`Dado de alta por ${SELLER.name} frente a la tienda`],
    }
    setSt(prev => ({
      ...prev,
      comercios: [c, ...prev.comercios],
      activeCommerceId: id,
    }))
    return c
  }

  const decideCommerce = (commerceId: string, approve: boolean, motivo = 'No está en nuestra ruta de reparto') => {
    setSt(prev => {
      const target = prev.comercios.find(c => c.id === commerceId)
      if (!target) return prev
      const notice: Notice = {
        id: `n-${Date.now()}`,
        text: approve
          ? `AF CSA vinculó ${target.nombre}. Ya puedes confirmar pedidos para esta tienda.`
          : `AF CSA no vinculó ${target.nombre}. Motivo: ${motivo}.`,
        at: 'ahora',
        read: false,
        tone: approve ? 'ok' : 'bad',
      }
      return {
        ...prev,
        comercios: prev.comercios.map(c =>
          c.id !== commerceId
            ? c
            : {
                ...c,
                estado: approve ? 'vinculado' : 'rechazado',
                motivo: approve ? undefined : motivo,
                rastro: [
                  ...c.rastro,
                  approve ? 'Vinculado por Rosa Admin (AF CSA)' : `Rechazado por Rosa Admin: ${motivo}`,
                ],
              }
        ),
        notices: [notice, ...prev.notices],
      }
    })
  }

  const markAllNoticesRead = () => {
    setSt(prev => ({
      ...prev,
      notices: prev.notices.map(n => (n.read ? n : { ...n, read: true })),
    }))
  }

  const addCorrection = (commerceId: string, tipo: string, txt: string) => {
    const corr: Correction = {
      id: `cr-${Date.now()}`,
      commerceId,
      tipo,
      txt,
      at: 'hoy',
    }
    setSt(prev => ({ ...prev, corrections: [corr, ...prev.corrections] }))
  }

  const toggleFavorite = (productId: string) => {
    setSt(prev => ({
      ...prev,
      favorites: prev.favorites.includes(productId)
        ? prev.favorites.filter(x => x !== productId)
        : [...prev.favorites, productId],
    }))
  }

  const reset = (startUnlinked = false) => {
    const base = initialPersisted()
    if (startUnlinked) {
      base.linked = false
      base.pin = null
      base.pinAsked = false
    }
    setSt(base)
    setStack([startUnlinked ? { name: 'link' } : { name: 'home' }])
  }

  return (
    <Ctx.Provider
      value={{
        t: dict(st.lang),
        money,
        lang: st.lang,
        setLang: lang => setSt(p => ({ ...p, lang })),
        route,
        tab,
        go,
        replace,
        back,
        goTab,
        linked: st.linked,
        setLinked: linked => setSt(p => ({ ...p, linked })),
        pin: st.pin,
        setPin: pin => setSt(p => ({ ...p, pin })),
        pinAsked: st.pinAsked,
        setPinAsked: pinAsked => setSt(p => ({ ...p, pinAsked })),
        comercios: st.comercios,
        commerceById,
        activeCommerceId: st.activeCommerceId,
        setActiveCommerceId: activeCommerceId => setSt(p => ({ ...p, activeCommerceId })),
        carts: st.carts,
        setCartQty,
        orders: st.orders,
        sendOrder,
        advanceOrderStatus,
        proposeExistingCommerce,
        createNewCommerce,
        decideCommerce,
        notices: st.notices,
        markAllNoticesRead,
        corrections: st.corrections,
        addCorrection,
        favorites: st.favorites,
        toggleFavorite,
        demo: st.demo,
        setDemo: patch => setSt(p => ({ ...p, demo: { ...p.demo, ...patch } })),
        reset,
        toast,
        showToast,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}

export function useApp() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useApp outside AppProvider')
  return c
}
