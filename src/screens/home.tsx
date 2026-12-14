import { useRef, useState } from 'react'
import { CheckCircle2, Package, Store, UserCheck } from 'lucide-react'
import { INVITE_CODE, SELLER } from '../data'
import { Banner, Button, Header, OrderStatusBadge, PinPad } from '../components/ui'
import { useApp } from '../store'

/* ---------- 1. Vincular teléfono (6 dígitos) ---------- */
export function LinkScreen() {
  const { t, demo, setLinked, replace } = useApp()
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [err, setErr] = useState('')
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const ready = digits.every(Boolean)

  const setDigit = (idx: number, raw: string) => {
    setErr('')
    const clean = raw.replace(/\D/g, '')
    if (clean.length > 1) {
      const next = [...digits]
      clean
        .slice(0, 6)
        .split('')
        .forEach((ch, k) => {
          if (idx + k < 6) next[idx + k] = ch
        })
      setDigits(next)
      const focusIdx = Math.min(5, idx + clean.length)
      refs.current[focusIdx]?.focus()
      return
    }
    const next = [...digits]
    next[idx] = clean
    setDigits(next)
    if (clean && idx < 5) refs.current[idx + 1]?.focus()
  }

  const handleLink = () => {
    if (demo.inviteState === 'used') {
      setErr(t.linkUsedCode)
      return
    }
    if (demo.inviteState === 'expired') {
      setErr(t.linkExpiredCode)
      return
    }
    if (demo.inviteState === 'inactive') {
      setErr(t.linkInactiveSeller)
      return
    }
    const code = digits.join('')
    if (code !== INVITE_CODE) {
      setErr(t.linkWrongCode)
      return
    }
    setLinked(true)
    replace({ name: 'linkWelcome' })
  }

  return (
    <div className="screen">
      <main className="link-screen">
        <span className="splash-logo">flux</span>
        <span className="badge tone-info">{t.sellerAppSub}</span>
        <h1 className="q" style={{ marginTop: 8 }}>
          {t.linkTitle}
        </h1>
        <p className="muted" style={{ maxWidth: 280 }}>
          {t.linkSub}
        </p>

        <div className="otp-boxes">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={el => {
                refs.current[i] = el
              }}
              inputMode="numeric"
              maxLength={6}
              value={d}
              aria-label={`Dígito ${i + 1}`}
              onChange={e => setDigit(i, e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus()
              }}
            />
          ))}
        </div>

        {err && (
          <div style={{ width: '100%' }}>
            <Banner tone="bad">{err}</Banner>
          </div>
        )}

        <Button disabled={!ready} onClick={handleLink}>
          {t.linkBtn}
        </Button>

        <p className="note" style={{ marginTop: 8 }}>
          {t.linkHelp}
        </p>
      </main>
    </div>
  )
}

/* ---------- 2. Confirmación de vinculación (TP_VIN_01) ---------- */
export function LinkWelcomeScreen() {
  const { t, replace } = useApp()
  return (
    <div className="screen">
      <main className="link-screen">
        <span className="res-ic tone-ok pop">
          <CheckCircle2 size={42} />
        </span>
        <h1 className="q" style={{ marginTop: 8, maxWidth: 300 }}>
          {t.linkSuccessHello(SELLER.name, SELLER.distName)}
        </h1>
        <p className="muted" style={{ maxWidth: 290 }}>
          {t.linkSuccessSub}
        </p>
        <Button onClick={() => replace({ name: 'setupPin' })}>{t.continueBtn}</Button>
      </main>
    </div>
  )
}

/* ---------- 3. Crear PIN obligatorio tras vincular (TP_PIN_01, 02, 03) ---------- */
export function SetupPinScreen() {
  const { t, setPin, replace, showToast } = useApp()
  const [step, setStep] = useState<'create' | 'repeat'>('create')
  const [firstPin, setFirstPin] = useState('')

  return (
    <div className="screen">
      <main className="link-screen">
        <span className="splash-logo">flux</span>
        <h1 className="q">{t.setupPinTitle}</h1>
        <p className="muted" style={{ maxWidth: 290 }}>
          {t.setupPinSub}
        </p>

        <div style={{ width: '100%', marginTop: 8 }}>
          <PinPad
            mode={step}
            label={step === 'create' ? t.newPin : t.repeatPin}
            expectedPin={step === 'repeat' ? firstPin : null}
            onOk={entered => {
              if (step === 'create') {
                setFirstPin(entered)
                setStep('repeat')
              } else {
                setPin(entered)
                showToast(t.pinSaved)
                replace({ name: 'home' })
              }
            }}
          />
        </div>
      </main>
    </div>
  )
}

/* ---------- 4. Pedir PIN al abrir/recargar la app (TP_PIN_04, 05) ---------- */
export function UnlockPinScreen() {
  const { t, pin, replace } = useApp()

  return (
    <div className="screen">
      <main className="link-screen">
        <span className="splash-logo">flux</span>
        <span className="badge tone-info">
          {SELLER.name} · {SELLER.distName}
        </span>
        <h1 className="q" style={{ marginTop: 8 }}>
          {t.enterPinTitle}
        </h1>
        <p className="muted" style={{ maxWidth: 280 }}>
          {t.enterPinSub}
        </p>

        <div style={{ width: '100%', marginTop: 8 }}>
          <PinPad
            mode="verify"
            label={t.enterPinTitle}
            expectedPin={pin}
            onOk={() => replace({ name: 'home' })}
          />
        </div>
      </main>
    </div>
  )
}

/* ---------- Inicio del Vendedor (TP_COM_09: saludo, Armar pedido y recientes) ---------- */
export function HomeScreen() {
  const { t, money, go, goTab, orders, commerceById, pendingOrderIds } = useApp()
  const recentOrders = orders.slice(0, 4)

  return (
    <div className="screen">
      <Header title={`Mi Flux · ${SELLER.distName}`} />
      <main className="body">
        {Object.keys(pendingOrderIds).map(commerceId => (
          <Banner
            key={commerceId}
            tone="wait"
            title={t.netDropTitle}
            actions={
              <button type="button" className="chip-btn" onClick={() => go({ name: 'cart', commerceId })}>
                {t.reviewPendingOrder}
              </button>
            }
          >
            {commerceById(commerceId)?.nombre}
          </Banner>
        ))}
        <section className="seller-hero">
          <div className="seller-hero-top">
            <span className="seller-avatar" aria-hidden>
              <UserCheck size={22} />
            </span>
            <div className="seller-hero-meta">
              <b>{SELLER.name}</b>
              <span>
                {t.sellerRole} · {t.greeting}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="seller-hero-cta"
            onClick={() => goTab('order')}
          >
            <Store size={20} />
            <span>{t.startOrderBtn}</span>
          </button>
        </section>

        <div className="sec-row">
          <h2 className="label">{t.recentOrdersTitle}</h2>
          {orders.length > 0 && (
            <button type="button" className="armando-link" onClick={() => goTab('orders')}>
              {t.seeAllOrders}
            </button>
          )}
        </div>

        {recentOrders.length === 0 ? (
          <p className="note">{t.ordersEmptyT}</p>
        ) : (
          <ul className="list">
            {recentOrders.map(o => {
              const c = commerceById(o.commerceId)
              return (
                <li key={o.id}>
                  <button
                    type="button"
                    className="lrow"
                    onClick={() => go({ name: 'orderDetail', id: o.id })}
                  >
                    <span className="mv-ic">
                      <Package size={18} />
                    </span>
                    <span className="lrow-tx">
                      <b>{c?.nombre ?? o.num}</b>
                      <span>
                        {o.num} · {o.at} · {money(o.total)}
                      </span>
                    </span>
                    <OrderStatusBadge
                      status={o.status}
                      dispatchedAt={o.dispatchedAt}
                      cancelReason={o.cancelReason}
                    />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </main>
    </div>
  )
}
