import { useState } from 'react'
import {
  AlertTriangle,
  ChevronRight,
  Minus,
  Package,
  Plus,
  ReceiptText,
  RotateCcw,
  ShoppingCart,
  Store,
  Trash2,
  Truck,
} from 'lucide-react'
import { priceFor, productById, SELLER } from '../data'
import {
  Banner,
  Button,
  Empty,
  Header,
  OfflineBanner,
  OrderStatusBadge,
  PinPad,
  PromoIcon,
  ReceiptSheet,
  Timeline,
} from '../components/ui'
import { useApp } from '../store'
import { ArmandoStrip } from './catalog'

const r2 = (n: number) => Math.round(n * 100) / 100

/* ---------- Carrito por comercio + Confirmación con PIN ---------- */
export function CartScreen({ commerceId }: { commerceId: string }) {
  const {
    t,
    money,
    commerceById,
    carts,
    setCartQty,
    sendOrder,
    pin,
    setPin,
    replace,
    go,
    showToast,
    demo,
  } = useApp()
  const [confirming, setConfirming] = useState(false)
  const c = commerceById(commerceId)
  if (!c) return null

  const lines = carts[commerceId] ?? []
  const inLines = lines.filter(l => !productById(l.productId).out)
  const outLines = lines.filter(l => productById(l.productId).out)
  const total = r2(
    inLines.reduce((s, l) => s + priceFor(productById(l.productId), l.qty).total, 0)
  )

  const remove = (id: string, prevQty: number) => {
    setCartQty(commerceId, id, 0)
    showToast(t.tRemoved, { label: t.undo, run: () => setCartQty(commerceId, id, prevQty) })
  }

  if (confirming) {
    return (
      <div className="screen">
        <Header showBack title={t.confirmOrderTitle} />
        <main className="body">
          <section className="summary">
            <div className="sum-top">
              <span className="menu-ic">
                <Store size={20} />
              </span>
              <div>
                <span className="muted">{t.orderFor(c.nombre)}</span>
                <b className="sum-target">{t.productsCount(String(inLines.length))}</b>
              </div>
            </div>
            <ul className="confirm-lines">
              {inLines.map(l => {
                const p = productById(l.productId)
                const pr = priceFor(p, l.qty)
                return (
                  <li key={l.productId}>
                    <span>
                      {l.qty} × {p.name}
                      {pr.free > 0 && <small> (+{pr.free} gratis)</small>}
                    </span>
                    <b>{money(pr.total)}</b>
                  </li>
                )
              })}
            </ul>
            <div className="sum-l sum-big">
              <span>{t.youPay}</span>
              <b>{money(total)}</b>
            </div>
          </section>

          <PinPad
            label={pin ? t.typePinToConfirm : 'Crea tu PIN de 4 dígitos para confirmar'}
            expectedPin={pin}
            disabled={!demo.online}
            onOk={enteredPin => {
              if (!pin) setPin(enteredPin)
              const orderId = sendOrder(commerceId)
              setConfirming(false)
              replace({ name: 'orderDetail', id: orderId, justSent: true })
            }}
          />
        </main>
        <footer className="foot">
          <Button kind="ghost" onClick={() => setConfirming(false)}>
            {t.back}
          </Button>
        </footer>
      </div>
    )
  }

  return (
    <div className="screen">
      <Header showBack title={t.cartOf(c.nombre)} />
      <main className="body">
        {!demo.online && <OfflineBanner />}
        <ArmandoStrip commerceId={commerceId} />

        {c.estado === 'propuesto' && (
          <Banner tone="wait" title={t.proposedBannerT}>
            {t.proposedBannerB}
          </Banner>
        )}

        {lines.length === 0 ? (
          <Empty
            icon={<ShoppingCart size={28} />}
            title={t.cartEmptyT}
            action={
              <Button full={false} onClick={() => replace({ name: 'catalog', commerceId })}>
                {t.seePromos}
              </Button>
            }
          >
            {t.cartEmptyB}
          </Empty>
        ) : (
          <>
            {inLines.length > 0 && (
              <ul className="list">
                {inLines.map(l => {
                  const p = productById(l.productId)
                  const pr = priceFor(p, l.qty)
                  return (
                    <li key={l.productId} className="lrow static cart-line">
                      <PromoIcon p={p} size={40} />
                      <button
                        type="button"
                        className="lrow-tx as-link"
                        onClick={() => go({ name: 'product', commerceId, id: p.id })}
                      >
                        <b>{p.name}</b>
                        <span>
                          {money(pr.total)}
                          {pr.free > 0 && (
                            <span className="earn-tx"> · {t.gift(String(pr.free))}</span>
                          )}
                        </span>
                      </button>
                      <div className="line-acts">
                        <div className="stepper">
                          <button
                            type="button"
                            disabled={l.qty <= 1}
                            onClick={() => setCartQty(commerceId, l.productId, l.qty - 1)}
                            aria-label="−"
                          >
                            <Minus size={18} />
                          </button>
                          <output>{l.qty}</output>
                          <button
                            type="button"
                            onClick={() => setCartQty(commerceId, l.productId, l.qty + 1)}
                            aria-label="+"
                          >
                            <Plus size={18} />
                          </button>
                        </div>
                        <button
                          type="button"
                          className="remove-btn"
                          onClick={() => remove(l.productId, l.qty)}
                        >
                          <Trash2 size={15} /> {t.remove}
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}

            {outLines.length > 0 && (
              <div className="cart-out">
                <div className="cart-out-hd">
                  <h3>
                    <AlertTriangle size={16} /> {t.mktOutGroup}
                  </h3>
                  <button
                    type="button"
                    className="cart-out-clear"
                    onClick={() => {
                      outLines.forEach(l => setCartQty(commerceId, l.productId, 0))
                      showToast('Agotados quitados del carrito')
                    }}
                  >
                    Quitar agotados
                  </button>
                </div>
                <p>{t.mktOutGroupB}</p>
                {outLines.map(l => {
                  const p = productById(l.productId)
                  return (
                    <div key={l.productId} className="cart-out-line">
                      <div className="cart-out-top">
                        <PromoIcon p={p} size={36} />
                        <span className="lrow-tx">
                          <b>{p.name}</b>
                          <span>
                            {p.size} · {t.out}
                          </span>
                        </span>
                        <button
                          type="button"
                          className="remove-btn"
                          onClick={() => remove(p.id, l.qty)}
                          aria-label={t.remove}
                        >
                          <Trash2 size={15} /> {t.remove}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <Button kind="ghost" onClick={() => replace({ name: 'catalog', commerceId })}>
              {t.addMoreProducts}
            </Button>
          </>
        )}
      </main>

      {inLines.length > 0 && (
        <footer className="foot">
          <Button
            disabled={!demo.online || total === 0 || c.estado === 'propuesto'}
            onClick={() => setConfirming(true)}
          >
            {t.sendOrderBtn(money(total))}
          </Button>
          <p className="note center">
            {c.estado === 'propuesto'
              ? `Esperando aprobación de ${SELLER.distName} para poder enviar`
              : !demo.online
                ? t.offlineB
                : t.payOnDelivery}
          </p>
        </footer>
      )}
    </div>
  )
}

/* ---------- Mis Pedidos (Por enviar + Enviados) ---------- */
export function OrdersScreen() {
  const { t, money, carts, orders, commerceById, go, setActiveCommerceId } = useApp()
  const openIds = Object.keys(carts)

  return (
    <div className="screen">
      <Header title={t.myOrders} />
      <main className="body">
        <h2 className="label">{t.toSend}</h2>
        {openIds.length === 0 ? (
          <p className="note" style={{ textAlign: 'left' }}>
            {t.toSendEmpty}
          </p>
        ) : (
          <div className="pend-list">
            {openIds.map(cid => {
              const c = commerceById(cid)
              if (!c) return null
              const inLines = (carts[cid] ?? []).filter(l => !productById(l.productId).out)
              const total = r2(
                inLines.reduce((s, l) => s + priceFor(productById(l.productId), l.qty).total, 0)
              )
              return (
                <div key={cid} className="pend-card">
                  <div className="pend-hd">
                    <span className="menu-ic">
                      <ShoppingCart size={18} />
                    </span>
                    <div className="lrow-tx">
                      <b>
                        {c.nombre} · {money(total)}
                      </b>
                      <span>{t.productsCount(String(inLines.length))}</span>
                    </div>
                  </div>
                  <Button
                    kind={c.estado === 'vinculado' && inLines.length > 0 ? 'main' : 'sec'}
                    onClick={() => {
                      setActiveCommerceId(cid)
                      go({ name: 'cart', commerceId: cid })
                    }}
                  >
                    {c.estado === 'propuesto' ? t.seeCart : t.reviewAndSend}
                  </Button>
                </div>
              )
            })}
          </div>
        )}

        <h2 className="label" style={{ marginTop: 8 }}>
          {t.sentOrders}
        </h2>
        {orders.length === 0 ? (
          <Empty
            icon={<Package size={28} />}
            title={t.ordersEmptyT}
            action={
              <Button full={false} onClick={() => go({ name: 'pick' })}>
                {t.startOrderBtn}
              </Button>
            }
          >
            {t.ordersEmptyB}
          </Empty>
        ) : (
          <ul className="list">
            {orders.map(o => {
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
                      <b>
                        {c?.nombre ?? o.num} · {money(o.total)}
                      </b>
                      <span>
                        {o.num} · {o.at}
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

/* ---------- Detalle de Pedido ---------- */
export function OrderDetailScreen({ id, justSent }: { id: string; justSent?: boolean }) {
  const {
    t,
    money,
    orders,
    commerceById,
    goTab,
    replace,
    setCartQty,
    setActiveCommerceId,
    showToast,
    go,
  } = useApp()
  const o = orders.find(x => x.id === id)
  const [rc, setRc] = useState(false)
  if (!o) return null
  const c = commerceById(o.commerceId)

  const rows: [string, string][] = [
    ['Pedido', o.num],
    ['Comercio', c?.nombre ?? '-'],
    ['Fecha', o.at],
    ['Vendedor', SELLER.name],
    ...o.lines.flatMap(l => {
      const p = productById(l.productId)
      const pr = priceFor(p, l.qty)
      return [
        [`${l.qty} × ${p.name}`, money(pr.total)] as [string, string],
        ...(pr.free > 0 ? [[`  Regalo`, `+${pr.free}`] as [string, string]] : []),
      ]
    }),
    ['Total contra entrega', money(o.total)],
  ]

  return (
    <div className="screen">
      <Header showBack title={o.num} />
      <main className="body">
        {justSent && (
          <div className="hero-mini">
            <span className="res-ic tone-ok pop">
              <Truck size={40} />
            </span>
            <h1 className="res-title">{t.orderSentT}</h1>
            <p className="res-sub">{t.orderSentB(c?.nombre ?? '')}</p>
          </div>
        )}

        <section className="summary">
          <div className="sum-l">
            <span>{c?.nombre}</span>
            <b>{o.at}</b>
          </div>
          {o.status === 4 ? (
            <Banner tone="bad" title={t.oCanceled}>
              Este pedido fue cancelado por {SELLER.distName}.
            </Banner>
          ) : (
            <Timeline steps={t.oSteps} current={o.status} />
          )}
        </section>

        <ul className="list">
          {o.lines.map(l => {
            const p = productById(l.productId)
            const pr = priceFor(p, l.qty)
            return (
              <li key={l.productId} className="lrow static">
                <PromoIcon p={p} size={36} />
                <span className="lrow-tx">
                  <b>{p.name}</b>
                  <span>
                    {t.units(String(l.qty))}
                    {pr.free > 0 ? ` · ${t.gift(String(pr.free))}` : ''}
                  </span>
                </span>
                <b>{money(pr.total)}</b>
              </li>
            )
          })}
        </ul>

        <div className="sum-l sum-big">
          <span>{t.youPay}</span>
          <b>{money(o.total)}</b>
        </div>
        <p className="note">{t.payOnDelivery}</p>

        <Button kind="ghost" icon={<ReceiptText size={18} />} onClick={() => setRc(true)}>
          {t.seeOrderReceipt}
        </Button>
        <Button
          kind="ghost"
          icon={<RotateCcw size={18} />}
          onClick={() => {
            o.lines.forEach(l => setCartQty(o.commerceId, l.productId, l.qty))
            setActiveCommerceId(o.commerceId)
            showToast(t.repeatOrderDone)
            go({ name: 'cart', commerceId: o.commerceId })
          }}
        >
          {t.repeatOrder}
        </Button>
      </main>

      {rc && (
        <ReceiptSheet
          title={t.orderReceipt}
          rows={rows}
          foot={[t.notInvoice]}
          onClose={() => setRc(false)}
        />
      )}

      {justSent && (
        <footer className="foot row2 even">
          <Button kind="sec" onClick={() => replace({ name: 'orders' })}>
            {t.myOrders}
          </Button>
          <Button onClick={() => goTab('order')} icon={<ChevronRight size={20} />}>
            {t.backToCatalog}
          </Button>
        </footer>
      )}
    </div>
  )
}
