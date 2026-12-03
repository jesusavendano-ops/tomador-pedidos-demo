import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  INITIAL_CARTS,
  INITIAL_COMMERCES,
  INITIAL_NOTICES,
  INITIAL_ORDERS,
  priceFor,
  productById,
  PRODUCTS,
  SELLER,
  type Commerce,
  type Correction,
  type Notice,
  type Order,
  type OrderLine,
  type OrderStatus,
  type Product,
} from './data'
import { dict, type Lang } from './i18n'

export type Tab = 'home' | 'order' | 'orders'

export type Route =
  | { name: 'link' }
  | { name: 'linkWelcome' }
  | { name: 'setupPin' }
  | { name: 'unlockPin' }
  | { name: 'home' }
  | { name: 'pick'; fromCatalog?: boolean }
  | { name: 'newStore' }
  | { name: 'catalog'; commerceId: string }
  | { name: 'product'; commerceId: string; id: string }
  | { name: 'cart'; commerceId: string }
  | { name: 'orderDetail'; id: string; justSent?: boolean }
  | { name: 'orders' }
  | { name: 'report'; commerceId: string }
  | { name: 'notices' }
  | { name: 'settings' }

export type InviteState = 'valid' | 'used' | 'expired' | 'inactive'

export interface DemoOpts {
  online: boolean
  autoApprove: boolean
  proposeEnabled: boolean
  inviteState: InviteState
  gpsAccuracyM: number
  simulateNetDrop: boolean
}

export interface ToastData {
  text: string
  action?: { label: string; run: () => void }
}

const STORAGE_KEY = 'tomador-flux-v3'
const FIFTEEN_DAYS_MS = 15 * 24 * 60 * 60 * 1000
const LOCK_DURATION_MS = 5 * 60 * 1000

interface PersistedState {
  linked: boolean
  pin: string | null
  pinFails: number
  pinLockedUntil: number | null
  lang: Lang
  activeCommerceId: string | null
  comercios: Commerce[]
  carts: Record<string, OrderLine[]>
  orders: Order[]
  notices: Notice[]
  corrections: Correction[]
  favorites: string[]
  ordSeq: number
  priceOverrides: Record<string, number>
  outOverrides: Record<string, boolean>
  demo: DemoOpts
}

function initialPersisted(): PersistedState {
  const now = Date.now()
  return {
    linked: true,
    pin: '1234',
    pinFails: 0,
    pinLockedUntil: null,
    lang: 'es',
    activeCommerceId: null,
    comercios: INITIAL_COMMERCES.map(c => ({ ...c, rastro: [...c.rastro] })),
    carts: Object.fromEntries(
      Object.entries(INITIAL_CARTS).map(([k, v]) => [
        k,
        v.map(l => ({ ...l, addedAt: l.addedAt ?? now })),
      ])
    ),
    orders: INITIAL_ORDERS.map(o => ({ ...o, lines: o.lines.map(l => ({ ...l })), hist: [...o.hist] })),
    notices: INITIAL_NOTICES.map(n => ({ ...n })),
    corrections: [],
    favorites: ['supercat', 'aguazul'],
    ordSeq: 10421,
    priceOverrides: {},
    outOverrides: {},
    demo: {
      online: true,
      autoApprove: false,
      proposeEnabled: true,
      inviteState: 'valid',
      gpsAccuracyM: 15,
      simulateNetDrop: false,
    },
  }
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>
      const base = initialPersisted()
      return {
        ...base,
        ...parsed,
        demo: { ...base.demo, ...(parsed.demo ?? {}) },
        priceOverrides: parsed.priceOverrides ?? {},
        outOverrides: parsed.outOverrides ?? {},
      }
    }
  } catch {
    // ignore storage errors
  }
  return initialPersisted()
}

const money = (n: number) => `$${n.toFixed(2)}`
const r2 = (n: number) => Math.round(n * 100) / 100

export interface SendOrderResult {
  orderId: string
  num: string
  alreadyExisted: boolean
  networkDropped?: boolean
}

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
  hideBottomNav: boolean
  setHideBottomNav: (v: boolean) => void
  linked: boolean
  setLinked: (v: boolean) => void
  pin: string | null
  setPin: (p: string | null) => void
  pinFails: number
  pinLockedUntil: number | null
  recordPinFail: () => boolean
  clearPinFails: () => void
  products: Product[]
  getProduct: (id: string) => Product
  comercios: Commerce[]
  commerceById: (id: string) => Commerce | undefined
  updateCommerceGps: (commerceId: string, accuracyM: number) => void
  activeCommerceId: string | null
  setActiveCommerceId: (id: string | null) => void
  carts: Record<string, OrderLine[]>
  activeCartIds: string[]
  setCartQty: (commerceId: string, productId: string, qty: number) => void
  orders: Order[]
  sendOrder: (commerceId: string, clientKey?: string) => SendOrderResult
  advanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void
  cancelOrder: (orderId: string, reason: string) => void
  proposeExistingCommerce: (commerceId: string, contacto?: string, wa?: string) => Commerce
  createNewCommerce: (payload: {
    nombre: string
    ruc: string
    dv: string
    ciudad: string
    contacto: string
    wa: string
    foto: boolean
    isBranch?: boolean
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
  simulatePriceChange: () => void
  simulateBecameOut: () => void
  simulateExpiredCart: () => void
  jumpToFlow: (flow: 'link' | 'setupPin' | 'unlockPin' | 'home') => void
  reset: (startFlow?: 'link' | 'unlockPin' | 'home') => void
  toast: ToastData | null
  showToast: (text: string, action?: ToastData['action']) => void
}

const Ctx = createContext<AppCtx | null>(null)

const tabOf = (r: Route): Tab => {
  if (r.name === 'home' || r.name === 'settings' || r.name === 'notices') return 'home'
  if (r.name === 'orders' || r.name === 'orderDetail') return 'orders'
  return 'order'
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [st, setSt] = useState<PersistedState>(loadState)
  const [stack, setStack] = useState<Route[]>(() => {
    if (!st.linked) return [{ name: 'link' }]
    if (!st.pin) return [{ name: 'setupPin' }]
    return [{ name: 'unlockPin' }]
  })
  const [hideBottomNav, setHideBottomNav] = useState(false)
  const [toast, setToast] = useState<ToastData | null>(null)
  const toastTimer = useRef<number>()
  const pendingOrdersByKey = useRef<Record<string, { orderId: string; num: string }>>({})

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st))
    } catch {
      // ignore
    }
  }, [st])

  const products = useMemo(
    () =>
      PRODUCTS.map(p => ({
        ...p,
        deal: st.priceOverrides[p.id] ?? p.deal,
        out: st.outOverrides[p.id] ?? p.out,
      })),
    [st.priceOverrides, st.outOverrides]
  )

  const getProduct = (id: string) => products.find(p => p.id === id) ?? productById(id)

  const activeCartIds = useMemo(
    () =>
      Object.keys(st.carts).filter(cid =>
        (st.carts[cid] ?? []).some(l => !getProduct(l.productId).out)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [st.carts, products]
  )

  const route = stack[stack.length - 1]
  const tab = tabOf(route)

  const go = (r: Route) => setStack(s => [...s, r])
  const replace = (r: Route) => setStack(s => [...s.slice(0, -1), r])
  const back = () => setStack(s => (s.length > 1 ? s.slice(0, -1) : [{ name: 'home' }]))
  const goTab = (next: Tab) => {
    setHideBottomNav(false)
    if (next === 'home') setStack([{ name: 'home' }])
    else if (next === 'orders') setStack([{ name: 'orders' }])
    else setStack([{ name: 'pick' }])
  }

  const showToast = (text: string, action?: ToastData['action']) => {
    window.clearTimeout(toastTimer.current)
    if (!text) {
      setToast(null)
      return
    }
    setToast({ text, action })
    toastTimer.current = window.setTimeout(() => setToast(null), action ? 4000 : 2800)
  }

  const recordPinFail = () => {
    let locked = false
    setSt(prev => {
      const nextFails = prev.pinFails + 1
      if (nextFails >= 3) {
        locked = true
        return {
          ...prev,
          pinFails: 0,
          pinLockedUntil: Date.now() + LOCK_DURATION_MS,
        }
      }
      return { ...prev, pinFails: nextFails }
    })
    return locked
  }

  const clearPinFails = () => {
    setSt(prev =>
      prev.pinFails === 0 && !prev.pinLockedUntil
        ? prev
        : { ...prev, pinFails: 0, pinLockedUntil: null }
    )
  }

  const commerceById = (id: string) => st.comercios.find(c => c.id === id)

  const updateCommerceGps = (commerceId: string, accuracyM: number) => {
    setSt(prev => ({
      ...prev,
      comercios: prev.comercios.map(c =>
        c.id === commerceId
          ? {
              ...c,
              gpsAccuracyM: accuracyM,
              rastro: [...c.rastro, `Ubicación actualizada (${accuracyM} m)`],
            }
          : c
      ),
    }))
  }

  const setCartQty = (commerceId: string, productId: string, qty: number) => {
    const prod = getProduct(productId)
    setSt(prev => {
      const current = prev.carts[commerceId] ?? []
      const now = Date.now()
      const nextLines =
        qty <= 0
          ? current.filter(l => l.productId !== productId)
          : current.some(l => l.productId === productId)
            ? current.map(l => (l.productId === productId ? { ...l, qty } : l))
            : [...current, { productId, qty, addedPrice: prod.deal, addedAt: now }]
      const nextCarts = { ...prev.carts }
      if (nextLines.length === 0) delete nextCarts[commerceId]
      else nextCarts[commerceId] = nextLines
      return { ...prev, carts: nextCarts }
    })
  }

  const sendOrder = (commerceId: string, clientKey?: string): SendOrderResult => {
    if (clientKey && pendingOrdersByKey.current[clientKey]) {
      const existing = pendingOrdersByKey.current[clientKey]
      delete pendingOrdersByKey.current[clientKey]
      return { orderId: existing.orderId, num: existing.num, alreadyExisted: true }
    }

    const lines = (st.carts[commerceId] ?? []).filter(l => !getProduct(l.productId).out)
    const total = r2(
      lines.reduce((acc, l) => acc + priceFor(getProduct(l.productId), l.qty).total, 0)
    )
    const num = `PD-${st.ordSeq}`
    const id = `ord-${st.ordSeq}`
    const nowTime = new Date().toLocaleTimeString('es-PA', { hour: 'numeric', minute: '2-digit' })
    const newOrder: Order = {
      id,
      num,
      commerceId,
      at: `Hoy, ${nowTime}`,
      status: 0,
      lines: lines.map(l => ({ productId: l.productId, qty: l.qty })),
      total,
      hist: [`Creado por ${SELLER.name} con su PIN`],
    }

    const shouldDrop = st.demo.simulateNetDrop && !!clientKey
    if (shouldDrop && clientKey) {
      pendingOrdersByKey.current[clientKey] = { orderId: id, num }
    }

    setSt(prev => {
      const nextCarts = { ...prev.carts }
      const remainingOut = (prev.carts[commerceId] ?? []).filter(l => getProduct(l.productId).out)
      if (remainingOut.length > 0) nextCarts[commerceId] = remainingOut
      else delete nextCarts[commerceId]
      return {
        ...prev,
        carts: nextCarts,
        orders: [newOrder, ...prev.orders],
        ordSeq: prev.ordSeq + 1,
        demo: shouldDrop ? { ...prev.demo, simulateNetDrop: false } : prev.demo,
      }
    })

    if (shouldDrop) {
      return { orderId: id, num, alreadyExisted: false, networkDropped: true }
    }
    return { orderId: id, num, alreadyExisted: false }
  }

  const advanceOrderStatus = (orderId: string, nextStatus: OrderStatus) => {
    const nowHHMM = new Date().toLocaleTimeString('es-PA', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    const labels: Record<OrderStatus, string> = {
      0: 'Con tu mayorista',
      1: 'Tu mayorista lo está preparando',
      2: `En camino desde las ${nowHHMM}`,
      3: 'Entregado',
      4: 'Cancelado por AF CSA',
    }
    setSt(prev => ({
      ...prev,
      orders: prev.orders.map(o =>
        o.id === orderId
          ? {
              ...o,
              status: nextStatus,
              dispatchedAt: nextStatus === 2 ? nowHHMM : o.dispatchedAt,
              hist: [...o.hist, labels[nextStatus]],
            }
          : o
      ),
    }))
  }

  const cancelOrder = (orderId: string, reason: string) => {
    setSt(prev => ({
      ...prev,
      orders: prev.orders.map(o =>
        o.id === orderId && o.status < 2
          ? {
              ...o,
              status: 4,
              cancelReason: reason,
              hist: [...o.hist, `Cancelado: ${reason}`],
            }
          : o
      ),
    }))
  }

  const proposeExistingCommerce = (commerceId: string, contacto?: string, wa?: string) => {
    const target = st.comercios.find(c => c.id === commerceId)!
    const nextEstado = st.demo.autoApprove ? 'vinculado' : 'propuesto'
    const updated: Commerce = {
      ...target,
      contacto: contacto || target.contacto,
      wa: wa || target.wa,
      propuso: SELLER.name,
      hace: 'hace un momento',
      estado: nextEstado,
      rastro: [
        ...target.rastro,
        `Propuesto por ${SELLER.name}`,
        ...(st.demo.autoApprove ? ['Vinculado automáticamente'] : []),
      ],
    }
    setSt(prev => ({
      ...prev,
      comercios: prev.comercios.map(c => (c.id === commerceId ? updated : c)),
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
    isBranch?: boolean
  }) => {
    const id = `c-${Date.now().toString(36)}`
    const c: Commerce = {
      id,
      nombre: payload.nombre,
      flux: '',
      codigoDist: '',
      ruc: payload.ruc,
      dv: payload.dv,
      ciudad: payload.ciudad || 'Panamá',
      distanciaM: 25,
      gpsAccuracyM: st.demo.gpsAccuracyM,
      contacto: payload.contacto,
      wa: payload.wa,
      estado: 'por_validar',
      propuso: SELLER.name,
      hace: 'hace un momento',
      foto: payload.foto,
      nuevo: true,
      porValidar: true,
      rastro: [
        payload.isBranch
          ? `Nueva sucursal enviada a Flux por ${SELLER.name}`
          : `Enviada a Flux para validar por ${SELLER.name}`,
      ],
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

  const simulatePriceChange = () => {
    setSt(prev => ({
      ...prev,
      priceOverrides: { ...prev.priceOverrides, supercat: 2.25 },
    }))
  }

  const simulateBecameOut = () => {
    setSt(prev => {
      const targetCid = prev.activeCommerceId ?? Object.keys(prev.carts)[0] ?? 'c1'
      const current = prev.carts[targetCid] ?? []
      const hasFa = current.some(l => l.productId === 'fa-adulto1')
      const nextCarts = {
        ...prev.carts,
        [targetCid]: hasFa
          ? current
          : [...current, { productId: 'fa-adulto1', qty: 2, addedPrice: 0.83, addedAt: Date.now() }],
      }
      return {
        ...prev,
        carts: nextCarts,
        outOverrides: { ...prev.outOverrides, 'fa-adulto1': true },
      }
    })
  }

  const simulateExpiredCart = () => {
    const hasAnyLines = Object.values(st.carts).some(lines => lines.length > 0)
    if (!hasAnyLines) {
      showToast(dict(st.lang).noExpiredCartLines)
      return
    }
    const now = Date.now()
    const expiredTs = now - FIFTEEN_DAYS_MS - 60_000
    setSt(prev => {
      const nextCarts: Record<string, OrderLine[]> = {}
      for (const [cid, lines] of Object.entries(prev.carts)) {
        const stamped = lines.map((l, idx) =>
          idx === 0 ? { ...l, addedAt: expiredTs } : l
        )
        const kept = stamped.filter(l => {
          const isOld = typeof l.addedAt === 'number' && now - l.addedAt > FIFTEEN_DAYS_MS
          return !isOld
        })
        if (kept.length > 0) nextCarts[cid] = kept
      }
      return { ...prev, carts: nextCarts }
    })
    showToast(dict(st.lang).expiredCartNotice)
  }

  const jumpToFlow = (flow: 'link' | 'setupPin' | 'unlockPin' | 'home') => {
    setHideBottomNav(false)
    if (flow === 'link') {
      setSt(prev => ({ ...prev, linked: false, pin: null, pinFails: 0, pinLockedUntil: null }))
      setStack([{ name: 'link' }])
    } else if (flow === 'setupPin') {
      setSt(prev => ({ ...prev, linked: true, pin: null, pinFails: 0, pinLockedUntil: null }))
      setStack([{ name: 'setupPin' }])
    } else if (flow === 'unlockPin') {
      setSt(prev => ({
        ...prev,
        linked: true,
        pin: prev.pin ?? '1234',
        pinFails: 0,
        pinLockedUntil: null,
      }))
      setStack([{ name: 'unlockPin' }])
    } else {
      setSt(prev => ({
        ...prev,
        linked: true,
        pin: prev.pin ?? '1234',
        pinFails: 0,
        pinLockedUntil: null,
      }))
      setStack([{ name: 'home' }])
    }
  }

  const reset = (startFlow: 'link' | 'unlockPin' | 'home' = 'unlockPin') => {
    pendingOrdersByKey.current = {}
    setHideBottomNav(false)
    const base = initialPersisted()
    if (startFlow === 'link') {
      base.linked = false
      base.pin = null
    }
    setSt(base)
    setStack([{ name: startFlow }])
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
        hideBottomNav,
        setHideBottomNav,
        linked: st.linked,
        setLinked: linked => setSt(p => ({ ...p, linked })),
        pin: st.pin,
        setPin: pin => setSt(p => ({ ...p, pin })),
        pinFails: st.pinFails,
        pinLockedUntil: st.pinLockedUntil,
        recordPinFail,
        clearPinFails,
        products,
        getProduct,
        comercios: st.comercios,
        commerceById,
        updateCommerceGps,
        activeCommerceId: st.activeCommerceId,
        setActiveCommerceId: activeCommerceId => setSt(p => ({ ...p, activeCommerceId })),
        carts: st.carts,
        activeCartIds,
        setCartQty,
        orders: st.orders,
        sendOrder,
        advanceOrderStatus,
        cancelOrder,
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
        simulatePriceChange,
        simulateBecameOut,
        simulateExpiredCart,
        jumpToFlow,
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
