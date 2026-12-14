import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Delete,
  Download,
  Home,
  Info,
  Lock,
  MessageCircle,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react'
import { SELLER, type OrderStatus, type Product, type StoreStatus } from '../data'
import { DIST_LOGOS } from '../media'
import { useApp, type Tab } from '../store'

/* ---------- Botón ---------- */
type BtnKind = 'main' | 'sec' | 'ghost' | 'danger'
export function Button({
  kind = 'main',
  children,
  onClick,
  disabled,
  icon,
  full = true,
  loading,
  type = 'button',
}: {
  kind?: BtnKind
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  icon?: ReactNode
  full?: boolean
  loading?: boolean
  type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      className={`btn btn-${kind}${full ? ' btn-full' : ''}`}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading}
    >
      {loading ? <span className="spin" aria-hidden /> : icon}
      <span>{children}</span>
    </button>
  )
}

/* ---------- Cabecera ---------- */
export function Header({
  title,
  showBack,
  onBack,
  right,
}: {
  title?: ReactNode
  showBack?: boolean
  onBack?: () => void
  right?: ReactNode
}) {
  const { t, back, go, notices } = useApp()
  const unread = notices.filter(n => !n.read).length
  return (
    <header className="hd">
      {showBack ? (
        <button type="button" className="icon-btn" onClick={onBack ?? back} aria-label={t.back}>
          <ArrowLeft size={22} />
        </button>
      ) : (
        <button
          type="button"
          className="store-ic"
          onClick={() => go({ name: 'settings' })}
          aria-label={t.settings}
        >
          <Settings size={19} />
        </button>
      )}
      <div className="hd-title">{title}</div>
      {right}
      {!showBack && !right && (
        <button
          type="button"
          className="icon-btn"
          onClick={() => go({ name: 'notices' })}
          aria-label={t.notifications}
        >
          <Bell size={20} />
          {unread > 0 && <span className="dot-count">{unread}</span>}
        </button>
      )}
    </header>
  )
}

/* ---------- Navegación inferior (3 destinos limpios) ---------- */
export function BottomNav() {
  const { t, tab, goTab, activeCartIds, orders } = useApp()
  const openCarts = activeCartIds.length
  const activeOrders = orders.filter(o => o.status < 3).length
  const items: { k: Tab; label: string; ic: ReactNode }[] = [
    { k: 'home', label: t.navHome, ic: <Home size={22} /> },
    {
      k: 'order',
      label: t.navOrder,
      ic: (
        <span className="nav-ic">
          <Store size={22} />
          {openCarts > 0 && <span className="dot-count">{openCarts}</span>}
        </span>
      ),
    },
    {
      k: 'orders',
      label: t.navOrders,
      ic: (
        <span className="nav-ic">
          <Package size={22} />
          {activeOrders > 0 && <span className="dot-count">{activeOrders}</span>}
        </span>
      ),
    },
  ]
  return (
    <nav className="bn" aria-label="Navegación">
      {items.map(i => (
        <button
          type="button"
          key={i.k}
          className={tab === i.k ? 'on' : ''}
          aria-current={tab === i.k ? 'page' : undefined}
          onClick={() => goTab(i.k)}
        >
          {i.ic}
          <span>{i.label}</span>
        </button>
      ))}
    </nav>
  )
}

/* ---------- Banner ---------- */
type Tone = 'info' | 'ok' | 'wait' | 'bad'
const toneIcon: Record<Tone, ReactNode> = {
  info: <Info size={20} />,
  ok: <CheckCircle2 size={20} />,
  wait: <AlertTriangle size={20} />,
  bad: <XCircle size={20} />,
}
export function Banner({
  tone,
  title,
  children,
  icon,
  actions,
}: {
  tone: Tone
  title?: ReactNode
  children?: ReactNode
  icon?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className={`banner tone-${tone}`} role={tone === 'bad' || tone === 'wait' ? 'alert' : 'status'}>
      <span className="banner-ic">{icon ?? toneIcon[tone]}</span>
      <div className="banner-tx">
        {title && <b>{title}</b>}
        {children && <span>{children}</span>}
        {actions && <div className="banner-acts">{actions}</div>}
      </div>
    </div>
  )
}

export const OfflineBanner = () => {
  const { t, setDemo } = useApp()
  return (
    <Banner
      tone="bad"
      icon={<WifiOff size={20} />}
      title={t.offlineT}
      actions={
        <button type="button" className="chip-btn" onClick={() => setDemo({ online: true })}>
          {t.retry}
        </button>
      }
    >
      {t.offlineB}
    </Banner>
  )
}

/* ---------- Badges de estado (siempre ícono + color + palabra) ---------- */
export function StoreStatusBadge({ estado }: { estado: StoreStatus }) {
  const { t } = useApp()
  const map: Record<StoreStatus, { cls: string; ic: ReactNode; tx: string }> = {
    vinculado: { cls: 'tone-ok', ic: <Check size={12} strokeWidth={3} />, tx: t.stVinculado },
    propuesto: { cls: 'tone-wait', ic: <Clock size={12} strokeWidth={2.5} />, tx: t.stPropuesto },
    por_validar: { cls: 'tone-info', ic: <Clock size={12} strokeWidth={2.5} />, tx: t.stPorValidar },
    rechazado: { cls: 'tone-bad', ic: <X size={12} strokeWidth={3} />, tx: t.stRechazado },
    retirado: { cls: 'tone-bad', ic: <X size={12} strokeWidth={3} />, tx: t.stRetirado },
    libre: { cls: 'tone-info', ic: <Store size={12} strokeWidth={2.5} />, tx: t.stLibre },
  }
  const m = map[estado]
  return (
    <span className={`badge ${m.cls}`}>
      {m.ic}
      {m.tx}
    </span>
  )
}

export function OrderStatusBadge({
  status,
  dispatchedAt,
  cancelReason,
}: {
  status: OrderStatus
  dispatchedAt?: string
  cancelReason?: string
}) {
  const { t } = useApp()
  if (status === 4) {
    return (
      <span className="badge tone-bad">
        <X size={12} strokeWidth={3} />
        {cancelReason ? t.oCanceledWithReason(cancelReason) : t.oCanceled}
      </span>
    )
  }
  const cls = status === 3 ? 'tone-ok' : status === 0 ? 'tone-wait' : 'tone-info'
  const ic =
    status === 3 ? (
      <Check size={12} strokeWidth={3} />
    ) : status === 0 ? (
      <Clock size={12} strokeWidth={2.5} />
    ) : (
      <Package size={12} strokeWidth={2.5} />
    )
  const label =
    status === 2 && dispatchedAt ? t.oOnWayAt(dispatchedAt) : t.oSteps[status]
  return (
    <span className={`badge ${cls}`}>
      {ic}
      {label}
    </span>
  )
}

/* ---------- Barra de compra mínima (Mi Flux) ---------- */
export function MinOrderBar({
  total,
  compact = false,
  onOpenCart,
}: {
  total: number
  compact?: boolean
  onOpenCart?: () => void
}) {
  const { t, money } = useApp()
  const min = SELLER.distMin
  const missing = Math.max(0, Math.round((min - total) * 100) / 100)
  const ready = missing <= 0
  const pct = Math.min(100, Math.round((total / min) * 100))
  const progress = ready ? t.minReady : t.minMissing(money(missing))

  if (onOpenCart) {
    return (
      <button type="button" className={`catalog-cart-button${ready ? ' is-ready' : ''}`} onClick={onOpenCart}>
        <ShoppingCart size={21} aria-hidden />
        <span className="catalog-cart-progress">
          <span>{progress}</span>
          <span className="catalog-cart-track" aria-hidden><i style={{ width: `${pct}%` }} /></span>
        </span>
        <strong>{t.seeCart} · {money(total)}</strong>
      </button>
    )
  }

  return (
    <div className={`min-order-box${ready ? ' is-ready' : ''}${compact ? ' is-compact' : ''}`}>
      <div className="min-order-row">
        <span className="min-order-tx">
          {ready ? (
            <>
              <CheckCircle2 size={15} /> {progress}
            </>
          ) : (
            progress
          )}
        </span>
        <span className="min-order-meta">
          {money(total)} / {money(min)}
        </span>
      </div>
      <div className="min-order-track" role="progressbar" aria-label={progress} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="min-order-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/* ---------- Toast ---------- */
export function Toast() {
  const { toast, showToast } = useApp()
  return (
    <div className={`toast${toast ? ' show' : ''}`} role="status" aria-live="polite">
      <span>{toast?.text}</span>
      {toast?.action && (
        <button
          type="button"
          onClick={() => {
            toast.action!.run()
            showToast('')
          }}
        >
          {toast.action.label}
        </button>
      )}
    </div>
  )
}

/* ---------- Modal y Hoja inferior ---------- */
function DialogSurface({
  sheet = false,
  title,
  onClose,
  children,
}: {
  sheet?: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const trigger = document.activeElement
    ref.current?.focus()
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])

  return (
    <div className={`modal-back${sheet ? ' sheet-back' : ''}`} onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        className={sheet ? 'sheet' : 'modal'}
        role={sheet ? 'dialog' : 'alertdialog'}
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={e => {
          if (e.key === 'Escape') {
            e.stopPropagation()
            onClose()
          }
          if (e.key !== 'Tab') return
          const stops = [...e.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], summary, [tabindex="0"]',
          )].filter(element => element.getClientRects().length > 0)
          const last = stops[stops.length - 1]
          const boundary = e.shiftKey ? last : stops[0]
          const opposite = e.shiftKey ? stops[0] : last
          if (document.activeElement === opposite || document.activeElement === e.currentTarget) {
            e.preventDefault()
            boundary?.focus()
          }
        }}
      >
        {sheet ? children : <><h2>{title}</h2>{children}</>}
      </div>
    </div>
  )
}

export function ConfirmModal({
  title,
  body,
  yes,
  no,
  onYes,
  onNo,
  danger = true,
}: {
  title: string
  body: string
  yes: string
  no: string
  onYes: () => void
  onNo: () => void
  danger?: boolean
}) {
  return (
    <DialogSurface title={title} onClose={onNo}>
        <p>{body}</p>
        <div className="modal-acts">
          <Button kind={danger ? 'danger' : 'main'} onClick={onYes}>
            {yes}
          </Button>
          <Button kind="ghost" onClick={onNo}>
            {no}
          </Button>
        </div>
    </DialogSurface>
  )
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const { t } = useApp()
  return (
    <DialogSurface sheet title={title} onClose={onClose}>
        <div className="sheet-hd">
          <b>{title}</b>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.close}>
            <X size={20} />
          </button>
        </div>
        {children}
    </DialogSurface>
  )
}

export function MenuRow({
  icon,
  title,
  sub,
  onClick,
  right,
}: {
  icon: ReactNode
  title: string
  sub?: string
  onClick?: () => void
  right?: ReactNode
}) {
  return (
    <button type="button" className="menu-row" onClick={onClick}>
      <span className="menu-ic">{icon}</span>
      <span className="lrow-tx">
        <b>{title}</b>
        {sub && <span>{sub}</span>}
      </span>
      {right ?? <ChevronRight size={18} className="muted" />}
    </button>
  )
}

export function Timeline({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="timeline">
      {steps.map((s, i) => (
        <li key={s} className={i < current ? 'done' : i === current ? 'cur' : ''}>
          <span className="tl-dot">{i <= current ? <Check size={12} strokeWidth={3} /> : null}</span>
          {s}
        </li>
      ))}
    </ol>
  )
}

export function Steps({ labels, current }: { labels: string[]; current: number }) {
  return (
    <ol className="steps" aria-label="Pasos">
      {labels.map((l, i) => (
        <li
          key={l}
          className={i < current ? 'done' : i === current ? 'cur' : ''}
          aria-current={i === current ? 'step' : undefined}
        >
          <span className="st-dot">{i < current ? <Check size={12} strokeWidth={3} /> : i + 1}</span>
          {l}
        </li>
      ))}
    </ol>
  )
}

export function Keypad({
  onKey,
  onDelete,
  eraseLabel,
}: {
  onKey: (k: string) => void
  onDelete: () => void
  eraseLabel: string
}) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
  return (
    <div className="keypad">
      {keys.map(k => (
        <button type="button" key={k} onClick={() => onKey(k)}>
          {k}
        </button>
      ))}
      <span />
      <button type="button" onClick={() => onKey('0')}>
        0
      </button>
      <button type="button" onClick={onDelete} aria-label={eraseLabel}>
        <Delete size={22} />
      </button>
    </div>
  )
}

/* ---------- Teclado PIN de 4 dígitos para el vendedor ---------- */
export function PinPad({
  label,
  expectedPin,
  mode = 'verify',
  disabled,
  onOk,
}: {
  label: string
  expectedPin: string | null
  mode?: 'verify' | 'create' | 'repeat'
  disabled?: boolean
  onOk: (enteredPin: string) => void
}) {
  const { t, pinLockedUntil, recordPinFail, clearPinFails } = useApp()
  const [val, setVal] = useState('')
  const [errMsg, setErrMsg] = useState('')
  const [shake, setShake] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const isVerify = mode === 'verify'
  const lockRemainingMs = isVerify && pinLockedUntil ? Math.max(0, pinLockedUntil - now) : 0
  const isLocked = lockRemainingMs > 0

  useEffect(() => {
    if (!isLocked) return
    const iv = window.setInterval(() => {
      const tNow = Date.now()
      setNow(tNow)
      if (pinLockedUntil && tNow >= pinLockedUntil) {
        clearPinFails()
      }
    }, 1000)
    return () => clearInterval(iv)
  }, [isLocked, pinLockedUntil, clearPinFails])

  useEffect(() => {
    setVal('')
    setErrMsg('')
  }, [mode, label])

  useEffect(() => {
    if (val.length !== 4) return
    const h = window.setTimeout(() => {
      if (mode === 'create') {
        if (/^(\d)\1{3}$/.test(val)) {
          setVal('')
          setErrMsg(t.pinSameDigits)
          setShake(true)
          window.setTimeout(() => setShake(false), 380)
          return
        }
        onOk(val)
        setVal('')
        setErrMsg('')
        return
      }

      if (mode === 'repeat') {
        if (val === expectedPin) {
          onOk(val)
          setVal('')
          setErrMsg('')
          return
        }
        setVal('')
        setErrMsg(t.pinMismatch)
        setShake(true)
        window.setTimeout(() => setShake(false), 380)
        return
      }

      // mode === 'verify'
      if (!expectedPin || val === expectedPin) {
        clearPinFails()
        onOk(val)
        setVal('')
        setErrMsg('')
        return
      }
      setVal('')
      recordPinFail()
      setErrMsg(t.pinWrong)
      setShake(true)
      window.setTimeout(() => setShake(false), 380)
    }, 160)
    return () => clearTimeout(h)
  }, [val, expectedPin, mode, onOk, t.pinSameDigits, t.pinMismatch, t.pinWrong, recordPinFail, clearPinFails])

  const formatCountdown = (ms: number) => {
    const totalSec = Math.ceil(ms / 1000)
    const m = Math.floor(totalSec / 60)
    const s = totalSec % 60
    return `${m}:${String(s).padStart(2, '0')}`
  }

  return (
    <div className="seller-pin">
      {isLocked ? (
        <Banner tone="bad" icon={<Lock size={20} />} title={t.pinLockedTitle}>
          <span className="pin-countdown">{t.pinLockedCountdown(formatCountdown(lockRemainingMs))}</span>
        </Banner>
      ) : (
        <>
          <p className="center pin-label">
            <ShieldCheck size={16} /> {label}
          </p>
          <div className={`pin-dots${shake ? ' shake' : ''}`} aria-label={`${val.length}/4`}>
            {[0, 1, 2, 3].map(i => (
              <i key={i} className={i < val.length ? 'f' : ''} />
            ))}
          </div>
          <p className="field-msg center tone-bad-tx" role="alert">
            {errMsg || '\u00a0'}
          </p>
        </>
      )}
      <div className={disabled || isLocked ? 'is-disabled' : ''}>
        <Keypad
          eraseLabel={t.erase}
          onKey={k => {
            if (disabled || isLocked) return
            setErrMsg('')
            setVal(x => (x.length >= 4 ? x : x + k))
          }}
          onDelete={() => {
            if (disabled || isLocked) return
            setVal(x => x.slice(0, -1))
          }}
        />
      </div>
    </div>
  )
}

export function Empty({
  icon,
  title,
  children,
  action,
}: {
  icon: ReactNode
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="empty">
      <span className="empty-ic">{icon}</span>
      <b>{title}</b>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function DistIcon({ size = 24 }: { size?: number }) {
  return DIST_LOGOS.afcsa ? (
    <span className="d-logo" style={{ width: size * 1.6, height: size }} aria-hidden>
      <img src={DIST_LOGOS.afcsa} alt="" />
    </span>
  ) : (
    <span
      className="d-ic"
      style={{ background: '#0b2545', width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden
    >
      AF
    </span>
  )
}

export function PromoIcon({ p, size = 44 }: { p: Product; size?: number }) {
  return p.img ? (
    <span className="p-ic p-photo" style={{ width: size, height: size }} aria-hidden>
      <img src={p.img} alt="" />
    </span>
  ) : (
    <span
      className="p-ic p-noimg"
      style={{ width: size, height: size, fontSize: size * 0.3 }}
      aria-hidden
    >
      {p.brand.slice(0, 2).toUpperCase()}
    </span>
  )
}

export function ReceiptSheet({
  title,
  rows,
  foot,
  shareText,
  onClose,
}: {
  title: string
  rows: [string, string][]
  foot: string[]
  shareText?: string
  onClose: () => void
}) {
  const { t, showToast } = useApp()
  const handleShare = () => {
    const text = shareText ?? rows.map(([k, v]) => `${k}: ${v}`).join('\n')
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {})
    }
    showToast(t.sharedWhatsappToast)
  }

  return (
    <Sheet title={title} onClose={onClose}>
      <div className="tirilla">
        <div className="tir-brand">
          <b>flux</b>
          <span>{SELLER.distName}</span>
        </div>
        <dl className="tir-dl">
          {rows.map(([k, v], i) => (
            <div key={i}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="tir-foot">
          {foot.map(f => (
            <p key={f}>{f}</p>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Button icon={<MessageCircle size={18} />} onClick={handleShare}>
          {t.shareWhatsapp}
        </Button>
        <Button
          kind="sec"
          icon={<Download size={18} />}
          onClick={() => {
            showToast(t.savedImageToast)
            onClose()
          }}
        >
          {t.saveImage}
        </Button>
      </div>
    </Sheet>
  )
}
