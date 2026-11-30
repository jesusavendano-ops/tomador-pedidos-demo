import { useEffect, useState, type ReactNode } from 'react'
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
  Package,
  Settings,
  ShieldCheck,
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
}: {
  kind?: BtnKind
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  icon?: ReactNode
  full?: boolean
  loading?: boolean
}) {
  return (
    <button
      type="button"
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
  const { t, back, lang, setLang, go, notices } = useApp()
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
      <button
        type="button"
        className="lang"
        onClick={() => setLang(lang === 'es' ? 'zh' : 'es')}
        aria-label="Idioma / 语言"
      >
        {t.langSwitch}
      </button>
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
  const { t, tab, goTab, carts, orders } = useApp()
  const openCarts = Object.keys(carts).length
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

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useApp()
  if (status === 4) {
    return (
      <span className="badge tone-bad">
        <X size={12} strokeWidth={3} />
        {t.oCanceled}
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
  return (
    <span className={`badge ${cls}`}>
      {ic}
      {t.oSteps[status]}
    </span>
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
    <div className="modal-back" onClick={e => e.target === e.currentTarget && onNo()}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="mt">
        <h2 id="mt">{title}</h2>
        <p>{body}</p>
        <div className="modal-acts">
          <Button kind={danger ? 'danger' : 'main'} onClick={onYes}>
            {yes}
          </Button>
          <Button kind="ghost" onClick={onNo}>
            {no}
          </Button>
        </div>
      </div>
    </div>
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
  return (
    <div className="modal-back sheet-back" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-hd">
          <b>{title}</b>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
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
  disabled,
  onOk,
}: {
  label: string
  expectedPin: string | null
  disabled?: boolean
  onOk: (enteredPin: string) => void
}) {
  const { t } = useApp()
  const [val, setVal] = useState('')
  const [err, setErr] = useState(false)
  const [shake, setShake] = useState(false)

  useEffect(() => {
    if (val.length !== 4) return
    const h = window.setTimeout(() => {
      if (!expectedPin || val === expectedPin) {
        onOk(val)
        setVal('')
        setErr(false)
        return
      }
      setVal('')
      setErr(true)
      setShake(true)
      window.setTimeout(() => setShake(false), 380)
    }, 180)
    return () => clearTimeout(h)
  }, [val, expectedPin, onOk])

  return (
    <div className="seller-pin">
      <p className="center pin-label">
        <ShieldCheck size={16} /> {label}
      </p>
      <div className={`pin-dots${shake ? ' shake' : ''}`} aria-label={`${val.length}/4`}>
        {[0, 1, 2, 3].map(i => (
          <i key={i} className={i < val.length ? 'f' : ''} />
        ))}
      </div>
      <p className="field-msg center tone-bad-tx" role="alert">
        {err ? t.pinWrong : '\u00a0'}
      </p>
      <div className={disabled ? 'is-disabled' : ''}>
        <Keypad
          eraseLabel={t.erase}
          onKey={k => {
            setErr(false)
            setVal(x => (x.length >= 4 ? x : x + k))
          }}
          onDelete={() => setVal(x => x.slice(0, -1))}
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
  onClose,
}: {
  title: string
  rows: [string, string][]
  foot: string[]
  onClose: () => void
}) {
  const { showToast } = useApp()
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
      <Button
        kind="sec"
        icon={<Download size={18} />}
        onClick={() => {
          showToast('Comprobante guardado')
          onClose()
        }}
      >
        Guardar imagen
      </Button>
    </Sheet>
  )
}
