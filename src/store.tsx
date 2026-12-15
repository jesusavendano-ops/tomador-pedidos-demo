import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  INITIAL_CARTS,
  INITIAL_COMMERCES,
  INITIAL_NOTICES,
  INITIAL_ORDERS,
  productById,
  PRODUCTS,
  reviewOrder,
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

function comparisonRouteKey(route: Route) {
  return [
    route.name,
    'commerceId' in route ? route.commerceId : '',
    'id' in route ? route.id : '',
  ].join(':')
}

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
  pendingOrderIds: Record<string, string>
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
    pendingOrderIds: {},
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
type SendOrderResult =
  | { status: 'sent' | 'recovered'; orderId: string; num: string }
  | { status: 'pending' | 'changed' | 'unavailable' }

interface AppCtx {
  t: ReturnType<typeof dict>
  money: (n: number) => string
  lang: Lang
  setLang: (l: Lang) => void
  route: Route
  catalogInStack: Extract<Route, { name: 'catalog' }> | undefined
  tab: Tab
  go: (r: Route) => void
  replace: (r: Route) => void
  back: () => void
  goTab: (t: Tab) => void
  returnToCatalog: (commerceId: string) => void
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
  pendingOrderIds: Record<string, string>
  sendOrder: (commerceId: string, attemptId: string, revision: string) => Promise<SendOrderResult>
  recoverOrder: (commerceId: string) => Promise<SendOrderResult>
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
    razonSocial?: string
    tipoNegocio?: number
    direccion?: string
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

async function withOrderLock(operation: () => SendOrderResult): Promise<SendOrderResult> {
  try {
    return navigator.locks ? await navigator.locks.request(STORAGE_KEY, operation) : operation()
  } catch {
    return { status: 'unavailable' }
  }
}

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
  const [browserOnline, setBrowserOnline] = useState(() => navigator.onLine)
  const online = st.demo.online && browserOnline

  useEffect(() => {
    document.documentElement.lang = st.lang === 'zh' ? 'zh-Hans' : 'es'
  }, [st.lang])

  useEffect(() => {
    const updateOnline = () => setBrowserOnline(navigator.onLine)
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)
    return () => {
      window.removeEventListener('online', updateOnline)
      window.removeEventListener('offline', updateOnline)
    }
  }, [])

  useEffect(() => {
    try {
      const serialized = JSON.stringify(st)
      if (localStorage.getItem(STORAGE_KEY) !== serialized) localStorage.setItem(STORAGE_KEY, serialized)
    } catch {
      // ignore
    }
  }, [st])

  useEffect(() => {
    const syncStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.storageArea === localStorage) {
        setSt(loadState())
      }
    }
    window.addEventListener('storage', syncStorage)
    return () => window.removeEventListener('storage', syncStorage)
  }, [])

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
  const mirroredRoute = useRef<Route>()
  const lastComparisonRoute = useRef<string>()

  useEffect(() => {
    if (!window.frameElement?.hasAttribute('data-comparison-app')) return

    const navigateFromComparison = (event: MessageEvent<{ type: string; route: Route }>) => {
      if (event.source !== window.parent || event.data?.type !== 'comparison:navigate') return
      const requested = event.data.route
      const missingCommerce = 'commerceId' in requested && !st.comercios.some(c => c.id === requested.commerceId)
      const missingProduct = requested.name === 'product' && !PRODUCTS.some(p => p.id === requested.id)
      const next: Route = missingCommerce || missingProduct ? { name: 'pick' } : requested

      const key = comparisonRouteKey(next)
      if (comparisonRouteKey(route) === key) return
      mirroredRoute.current = next
      setHideBottomNav(false)
      setStack(current => {
        if (next.name === 'home' || next.name === 'link') return [next]
        const index = current.map(comparisonRouteKey).lastIndexOf(key)
        return index >= 0 ? [...current.slice(0, index), next] : [...current, next]
      })
    }

    window.addEventListener('message', navigateFromComparison)
    return () => window.removeEventListener('message', navigateFromComparison)
  }, [route, st.comercios])

  useEffect(() => {
    if (!window.frameElement?.hasAttribute('data-comparison-app')) return
    const key = comparisonRouteKey(route)
    const mirrored = mirroredRoute.current === route
    mirroredRoute.current = undefined
    if (key === lastComparisonRoute.current) return
    lastComparisonRoute.current = key
    window.parent.postMessage({ type: 'comparison:route', route, mirrored }, '*')
  }, [route])

  const go = (r: Route) => setStack(s => [...s, r])
  const replace = (r: Route) => setStack(s => [...s.slice(0, -1), r])
  const back = () => setStack(s => (s.length > 1 ? s.slice(0, -1) : [{ name: 'home' }]))
  const goTab = (next: Tab) => {
    setHideBottomNav(false)
    if (next === 'home') setStack([{ name: 'home' }])
    else if (next === 'orders') setStack([{ name: 'orders' }])
    else setStack([{ name: 'pick' }])
  }
  const returnToCatalog = (commerceId: string) => setStack(current => {
    const existing = [...current].reverse().find(r => r.name === 'catalog' && r.commerceId === commerceId)
    const index = existing ? current.indexOf(existing) : -1
    return index >= 0 ? current.slice(0, index + 1) : [...current.slice(0, -1), { name: 'catalog', commerceId }]
  })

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

  const persistOrderState = (next: PersistedState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      return false
    }
    setSt(next)
    return true
  }

  const recoverOrder: AppCtx['recoverOrder'] = commerceId => withOrderLock(() => {
    const current = loadState()
    if (!current.demo.online || !navigator.onLine) return { status: 'unavailable' }
    const order = current.orders.find(o => o.id === current.pendingOrderIds[commerceId])
    if (!order) return { status: 'unavailable' }
    const pendingOrderIds = { ...current.pendingOrderIds }
    delete pendingOrderIds[commerceId]
    if (!persistOrderState({ ...current, pendingOrderIds })) return { status: 'unavailable' }
    return { status: 'recovered', orderId: order.id, num: order.num }
  })

  const sendOrder: AppCtx['sendOrder'] = (commerceId, attemptId, revision) => withOrderLock(() => {
    const current = loadState()
    if (current.pendingOrderIds[commerceId]) return { status: 'pending' }
    const previous = current.orders.find(o => o.attemptId === attemptId && o.commerceId === commerceId)
    if (previous) return { status: 'recovered', orderId: previous.id, num: previous.num }

    const cart = current.carts[commerceId] ?? []
    const commerce = current.comercios.find(c => c.id === commerceId)
    const currentProduct = (id: string) => {
      const product = productById(id)
      return {
        ...product,
        deal: current.priceOverrides[id] ?? product.deal,
        out: current.outOverrides[id] ?? product.out,
      }
    }
    const review = reviewOrder(commerce, cart, currentProduct, current.demo.online && navigator.onLine)
    if (!review.canSend || review.revision !== revision) return { status: 'changed' }

    const num = `PD-${String(current.ordSeq).padStart(5, '0')}`
    const id = `ord-${current.ordSeq}`
    const nowTime = new Date().toLocaleTimeString('es-PA', { hour: 'numeric', minute: '2-digit' })
    const newOrder: Order = {
      id,
      num,
      commerceId,
      at: `Hoy, ${nowTime}`,
      status: 0,
      lines: review.confirmedLines,
      attemptId,
      total: review.total,
      hist: [`Creado por ${SELLER.name} con su PIN`],
    }

    const shouldDrop = current.demo.simulateNetDrop
    const carts = { ...current.carts }
    if (review.unavailable.length) carts[commerceId] = review.unavailable
    else delete carts[commerceId]
    const saved = persistOrderState({
      ...current,
      carts,
      orders: [newOrder, ...current.orders],
      ordSeq: current.ordSeq + 1,
      pinFails: 0,
      pinLockedUntil: null,
      pendingOrderIds: shouldDrop ? { ...current.pendingOrderIds, [commerceId]: id } : current.pendingOrderIds,
      demo: shouldDrop ? { ...current.demo, simulateNetDrop: false } : current.demo,
    })
    if (!saved) return { status: 'unavailable' }
    return shouldDrop ? { status: 'pending' } : { status: 'sent', orderId: id, num }
  })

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

  const createNewCommerce: AppCtx['createNewCommerce'] = payload => {
    const id = `c-${Date.now().toString(36)}`
    const c: Commerce = {
      id,
      nombre: payload.nombre,
      flux: '',
      codigoDist: '',
      ruc: payload.ruc,
      dv: payload.dv,
      ciudad: payload.ciudad || 'Panamá',
      razonSocial: payload.razonSocial || undefined,
      tipoNegocio: payload.tipoNegocio,
      direccion: payload.direccion || undefined,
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
        catalogInStack: [...stack].reverse().find((r): r is Extract<Route, { name: 'catalog' }> => r.name === 'catalog'),
        tab,
        go,
        replace,
        back,
        goTab,
        returnToCatalog,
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
        pendingOrderIds: st.pendingOrderIds,
        sendOrder,
        recoverOrder,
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
        demo: { ...st.demo, online },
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
