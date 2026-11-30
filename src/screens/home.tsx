import { useRef, useState } from 'react'
import { ChevronRight, Package, ShoppingCart, Store, UserCheck } from 'lucide-react'
import { priceFor, productById, SELLER } from '../data'
import { Button, Header, OrderStatusBadge } from '../components/ui'
import { useApp } from '../store'

/* ---------- Vincular teléfono (6 dígitos) ---------- */
export function LinkScreen() {
  const { t, setLinked, replace, showToast } = useApp()
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const ready = digits.every(Boolean)

  const setDigit = (idx: number, raw: string) => {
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

        <Button
          disabled={!ready}
          onClick={() => {
            setLinked(true)
            showToast('Teléfono vinculado a AF CSA')
            replace({ name: 'home' })
          }}
        >
          {t.linkBtn}
        </Button>

        <p className="note" style={{ marginTop: 8 }}>
          {t.linkHelp}
        </p>
      </main>
    </div>
  )
}

/* ---------- Inicio del Vendedor ---------- */
export function HomeScreen() {
  const { t, money, go, goTab, carts, orders, commerceById, setActiveCommerceId } = useApp()
  const openIds = Object.keys(carts)
  const recentOrders = orders.slice(0, 3)

  return (
    <div className="screen">
      <Header title={`Mi Flux · ${SELLER.distName}`} />
      <main className="body">
        <section className="seller-hero">
          <div className="seller-hero-top">
            <span className="seller-avatar" aria-hidden>
              <UserCheck size={22} />
            </span>
            <div className="seller-hero-meta">
              <b>{SELLER.name}</b>
              <span>
                {SELLER.role} · {SELLER.distName} · {t.greeting}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="seller-hero-cta"
            onClick={() => go({ name: 'pick' })}
          >
            <Store size={20} />
            <span>{t.startOrderBtn}</span>
          </button>
        </section>

        <div className="sec-row">
          <h2 className="label">{t.openCartsTitle}</h2>
          {openIds.length > 0 && (
            <span className="badge tone-info">{openIds.length}</span>
          )}
        </div>

        {openIds.length === 0 ? (
          <div className="banner tone-info">
            <span className="banner-ic">
              <ShoppingCart size={18} />
            </span>
            <div className="banner-tx">
              <span>{t.openCartsEmpty}</span>
            </div>
          </div>
        ) : (
          <ul className="list">
            {openIds.map(cid => {
              const c = commerceById(cid)
              if (!c) return null
              const lines = carts[cid] ?? []
              const inLines = lines.filter(l => !productById(l.productId).out)
              const outCount = lines.length - inLines.length
              const subtotal = inLines.reduce(
                (sum, l) => sum + priceFor(productById(l.productId), l.qty).total,
                0
              )
              return (
                <li key={cid}>
                  <button
                    type="button"
                    className="lrow"
                    onClick={() => {
                      setActiveCommerceId(cid)
                      go({ name: 'cart', commerceId: cid })
                    }}
                  >
                    <span className="menu-ic">
                      <ShoppingCart size={18} />
                    </span>
                    <span className="lrow-tx">
                      <b>{c.nombre}</b>
                      <span>
                        {t.productsCount(String(inLines.length))} · {money(subtotal)}
                      </span>
                      {outCount > 0 && (
                        <span className="mini-warn" style={{ alignSelf: 'flex-start', marginTop: 2 }}>
                          {t.hasOutItems(String(outCount))}
                        </span>
                      )}
                    </span>
                    <ChevronRight size={18} className="muted" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}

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
                    <OrderStatusBadge status={o.status} />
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
