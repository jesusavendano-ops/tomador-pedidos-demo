import { useEffect, useState } from 'react'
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
import { priceFor, SELLER } from '../data'
import {
  Banner,
  Button,
  Empty,
  Header,
  MinOrderBar,
  OfflineBanner,
  OrderStatusBadge,
  PinPad,
  PromoIcon,
  ReceiptSheet,
  Sheet,
  Timeline,
} from '../components/ui'
import { useApp } from '../store'
import { ArmandoStrip } from './catalog'

const r2 = (n: number) => Math.round(n * 100) / 100

/* ---------- Carrito por comercio + Confirmación con hoja de PIN (Mi Flux) ---------- */
export function CartScreen({ commerceId }: { commerceId: string }) {
  const {
    t,
    money,
    commerceById,
    carts,
    getProduct,
    setCartQty,
    sendOrder,
    pin,
    replace,
    go,
    showToast,
    demo,
    setHideBottomNav,
  } = useApp()

  const [confirming, setConfirming] = useState(false)
  const [pinSheetOpen, setPinSheetOpen] = useState(false)
  const [clientKey, setClientKey] = useState(() => `k-${Date.now()}`)
  const [netDropErr, setNetDropErr] = useState(false)

  useEffect(() => {
    setHideBottomNav(confirming)
    return () => setHideBottomNav(false)
  }, [confirming, setHideBottomNav])

  const c = commerceById(commerceId)
  if (!c) return null

  const lines = carts[commerceId] ?? []
  const inLines = lines.filter(l => !getProduct(l.productId).out)
  const outLines = lines.filter(l => getProduct(l.productId).out)
  const total = r2(
    inLines.reduce((s, l) => s + priceFor(getProduct(l.productId), l.qty).total, 0)
  )
  const meetsMin = total >= SELLER.distMin
  const storeBlocked =
    c.estado === 'propuesto' ||
    c.estado === 'rechazado' ||
    c.estado === 'retirado' ||
    c.estado === 'libre'
  const canConfirm = demo.online && meetsMin && !storeBlocked && inLines.length > 0

  const remove = (id: string, prevQty: number) => {
    setCartQty(commerceId, id, 0)
    showToast(t.tRemoved, { label: t.undo, run: () => setCartQty(commerceId, id, prevQty) })
  }

  const executeSend = () => {
    const res = sendOrder(commerceId, clientKey)
    if (res.networkDropped) {
      setPinSheetOpen(false)
      setNetDropErr(true)
      return
    }
    setPinSheetOpen(false)
    setConfirming(false)
    setNetDropErr(false)
    if (res.alreadyExisted) {
      showToast(t.duplicatePrevented(res.num))
    }
    replace({ name: 'orderDetail', id: res.orderId, justSent: true })
  }

  if (confirming) {
    return (
      <div className="screen">
        <Header
          showBack
          onBack={() => {
            setConfirming(false)
            setPinSheetOpen(false)
            setNetDropErr(false)
          }}
          title={t.confirmOrderTitle}
        />
        <main className="body">
          {!demo.online && <OfflineBanner />}
          {c.estado === 'propuesto' && (
            <Banner tone="wait" title={t.proposedBannerT}>
              {t.proposedBannerB}
            </Banner>
          )}
          {c.estado === 'rechazado' && (
            <Banner tone="bad" title={t.rejectedBannerT}>
              {t.rejectedBannerB(SELLER.distName, c.motivo || t.noReasonSpecified)}
            </Banner>
          )}
          {c.estado === 'retirado' && (
            <Banner tone="bad" title={t.retiredBannerT}>
              {t.retiredBannerB(SELLER.distName, c.motivo)}
            </Banner>
          )}
          {netDropErr && (
            <Banner
              tone="bad"
              title={t.netDropTitle}
              actions={
                <button type="button" className="chip-btn" onClick={executeSend}>
                  {t.retry}
                </button>
              }
            >
              {t.netDropBody}
            </Banner>
          )}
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
                const p = getProduct(l.productId)
                const pr = priceFor(p, l.qty)
                const priceChanged =
                  typeof l.addedPrice === 'number' && Math.abs(l.addedPrice - p.deal) > 0.001
                return (
                  <li key={l.productId}>
                    <div>
                      <span>
                        {l.qty} × {p.name}
                        {pr.free > 0 && <small> ({t.gift(String(pr.free))})</small>}
                      </span>
                      {priceChanged && (
                        <small className="price-change-note">
                          {t.priceChangedMsg(p.name, money(l.addedPrice!), money(p.deal))}
                        </small>
                      )}
                    </div>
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

          <MinOrderBar total={total} />
          <p className="note center">{t.payOnDelivery}</p>
        </main>

        <footer className="foot">
          <Button
            disabled={!canConfirm}
            onClick={() => {
              setClientKey(`k-${Date.now()}`)
              setNetDropErr(false)
              setPinSheetOpen(true)
            }}
          >
            {t.confirmOrderBtn}
          </Button>
        </footer>

        {pinSheetOpen && (
          <Sheet title={t.confirmOrderBtn} onClose={() => setPinSheetOpen(false)}>
            <PinPad
              mode="verify"
              label={t.typePinToConfirm}
              expectedPin={pin}
              disabled={!demo.online || storeBlocked}
              onOk={() => executeSend()}
            />
          </Sheet>
        )}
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

        {c.estado === 'rechazado' && (
          <Banner tone="bad" title={t.rejectedBannerT}>
            {t.rejectedBannerB(SELLER.distName, c.motivo || t.noReasonSpecified)}
          </Banner>
        )}

        {c.estado === 'retirado' && (
          <Banner tone="bad" title={t.retiredBannerT}>
            {t.retiredBannerB(SELLER.distName, c.motivo)}
          </Banner>
        )}

        {c.estado === 'por_validar' && (
          <Banner tone="info" title={t.porValidarBannerT}>
            {t.porValidarBannerB}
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
                  const p = getProduct(l.productId)
                  const pr = priceFor(p, l.qty)
                  const minQty = p.minQty ?? 1
                  const priceChanged =
                    typeof l.addedPrice === 'number' && Math.abs(l.addedPrice - p.deal) > 0.001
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
                        {priceChanged && (
                          <span className="price-change-note">
                            {t.priceChangedMsg(p.name, money(l.addedPrice!), money(p.deal))}
                          </span>
                        )}
                      </button>
                      <div className="line-acts">
                        <div className="stepper">
                          <button
                            type="button"
                            disabled={l.qty <= minQty}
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
                      showToast(t.clearedOutToast)
                    }}
                  >
                    {t.clearOutBtn}
                  </button>
                </div>
                <p>{t.mktOutGroupB}</p>
                {outLines.map(l => {
                  const p = getProduct(l.productId)
                  const becameOut = l.productId === 'fa-adulto1'
                  return (
                    <div key={l.productId} className="cart-out-line">
                      <div className="cart-out-top">
                        <PromoIcon p={p} size={36} />
                        <span className="lrow-tx">
                          <b>{p.name}</b>
                          <span>
                            {becameOut ? t.becameOutMsg(p.name) : `${p.size} · ${t.out}`}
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
          <MinOrderBar total={total} compact />
          <Button disabled={!canConfirm} onClick={() => setConfirming(true)}>
            {t.sendOrderBtn(money(total))}
          </Button>
          <p className="note center">
            {c.estado === 'propuesto'
              ? t.waitingApprovalNote(SELLER.distName)
              : c.estado === 'rechazado'
                ? t.rejectedOrderNote(SELLER.distName)
                : c.estado === 'retirado'
                  ? t.retiredOrderNote(SELLER.distName)
                  : !demo.online
                    ? t.offlineB
                    : t.payOnDelivery}
          </p>
        </footer>
      )}
    </div>
  )
}

/* ---------- Pedidos (TP_COM_09: solo pedidos enviados) ---------- */
export function OrdersScreen() {
  const { t, money, orders, commerceById, go, goTab } = useApp()

  return (
    <div className="screen">
      <Header title={t.myOrders} />
      <main className="body">
        <h2 className="label">{t.sentOrders}</h2>
        {orders.length === 0 ? (
          <Empty
            icon={<Package size={28} />}
            title={t.ordersEmptyT}
            action={
              <Button full={false} onClick={() => goTab('order')}>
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

/* ---------- Detalle de Pedido ---------- */
export function OrderDetailScreen({ id, justSent }: { id: string; justSent?: boolean }) {
  const {
    t,
    money,
    orders,
    getProduct,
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

  const timelineSteps = t.oSteps.map((step, idx) =>
    idx === 2 && o.dispatchedAt ? t.oOnWayAt(o.dispatchedAt) : step
  )

  const rows: [string, string][] = [
    [t.rcOrder, o.num],
    [t.rcWholesaler, SELLER.distName],
    [t.rcStore, c?.nombre ?? '-'],
    [t.rcDate, o.at],
    [t.rcSeller, SELLER.name],
    ...o.lines.flatMap(l => {
      const p = getProduct(l.productId)
      const pr = priceFor(p, l.qty)
      return [
        [`${l.qty} × ${p.name}`, money(pr.total)] as [string, string],
        ...(pr.free > 0 ? [[t.rcGift, `+${pr.free}`] as [string, string]] : []),
      ]
    }),
    [t.rcTotal, money(o.total)],
  ]

  const shareText = [
    `${t.rcOrder} ${o.num} · ${SELLER.distName}`,
    `${t.rcStore}: ${c?.nombre ?? '-'}`,
    ...o.lines.map(l => {
      const p = getProduct(l.productId)
      const pr = priceFor(p, l.qty)
      return `• ${l.qty} × ${p.name} (${money(pr.total)})${pr.free > 0 ? ` ${t.gift(String(pr.free))}` : ''}`
    }),
    `${t.rcTotal}: ${money(o.total)}`,
  ].join('\n')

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
            <Banner
              tone="bad"
              title={o.cancelReason ? t.oCanceledWithReason(o.cancelReason) : t.oCanceled}
            >
              {SELLER.distName} · {o.num}
            </Banner>
          ) : (
            <Timeline steps={timelineSteps} current={o.status} />
          )}
        </section>

        <ul className="list">
          {o.lines.map(l => {
            const p = getProduct(l.productId)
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
          shareText={shareText}
          onClose={() => setRc(false)}
        />
      )}

      {justSent && (
        <footer className="foot row2 even">
          <Button kind="sec" onClick={() => replace({ name: 'orders' })}>
            {t.myOrders}
          </Button>
          <Button onClick={() => goTab('order')} icon={<ChevronRight size={18} />}>
            {t.backToCatalog}
          </Button>
        </footer>
      )}
    </div>
  )
}
