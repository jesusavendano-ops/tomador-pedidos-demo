import { useState } from 'react'
import { ChevronRight, FileText, Gift, Heart, Minus, Plus, Search, ShoppingCart, X } from 'lucide-react'
import { priceFor, SELLER, type Product } from '../data'
import { Banner, Button, DistIcon, Empty, Header, MinOrderBar, PromoIcon, Sheet } from '../components/ui'
import { useApp } from '../store'

type Chip = 'all' | 'available' | 'new' | 'promo' | 'fav'

const norm = (x: string) =>
  x
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

/* Franja superior "Armando para" */
export function ArmandoStrip({ commerceId, compact = false }: { commerceId: string; compact?: boolean }) {
  const { t, commerceById, go } = useApp()
  const c = commerceById(commerceId)
  if (!c) return null
  if (compact) return <div className="order-store-context">{t.orderFor(c.nombre)}</div>
  return (
    <div className="armando-strip">
      <div className="lrow-tx">
        <small>{t.buildingFor}</small>
        <b>{c.nombre}</b>
        <div className="armando-sub">
          <span>{c.codigoDist || (c.porValidar ? t.stPorValidar : c.ciudad)}</span>
          <button
            type="button"
            className="armando-link"
            onClick={() => go({ name: 'report', commerceId: c.id })}
          >
            {t.somethingWrong}
          </button>
        </div>
      </div>
      <button
        type="button"
        className="armando-change"
        onClick={() => go({ name: 'pick', fromCatalog: true })}
      >
        {t.changeStore}
      </button>
    </div>
  )
}

function PromoImage({ p }: { p: Product }) {
  return (
    <div className="promo-img">
      {p.img ? (
        <img src={p.img} alt={p.name} />
      ) : (
        <span className="p-noimg big">{p.brand.slice(0, 2).toUpperCase()}</span>
      )}
    </div>
  )
}

function PromoShortcuts({
  p,
  qty,
  onPick,
}: {
  p: Product
  qty: number
  onPick: (q: number) => void
}) {
  const { t } = useApp()
  if (p.tiers.length === 0) return null
  const base = p.tiers[0]
  return (
    <div className="qsc-wrap">
      <p className="qsc-label">
        <Gift size={14} aria-hidden /> {t.promoVolTitle}
      </p>
      <div className="qsc" aria-label={t.conditions}>
        {[1, 2, 3].map(k => {
          const n = base.buy * k
          const f = base.free * k
          return (
            <button
              type="button"
              key={n}
              className={qty === n ? 'on' : ''}
              onClick={() => onPick(n)}
            >
              <span className="qsc-buy">{t.promoBuyLabel(String(n))}</span>
              <span className="qsc-gift">
                <Gift size={12} aria-hidden /> {t.freeTag(String(f))}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function PromoRewardBox({ p, qty }: { p: Product; qty: number }) {
  const { t } = useApp()
  if (p.tiers.length === 0) return null
  const pr = priceFor(p, qty)
  const base = p.tiers[0]
  if (pr.free > 0) {
    return (
      <div className="promo-reward is-ok" role="status">
        <Gift size={18} aria-hidden />
        <div>
          <b>{t.promoGotFree(String(pr.free))}</b>
          <span>{t.promoPayReceive(String(qty), String(pr.receive))}</span>
        </div>
      </div>
    )
  }
  const missingQty = Math.max(1, base.buy - qty)
  return (
    <div className="promo-reward is-pending" role="status">
      <Gift size={18} aria-hidden />
      <div>
        <b>{t.promoNeedMore(String(missingQty), String(base.free))}</b>
      </div>
    </div>
  )
}

function PromoCard({
  p,
  commerceId,
  onQuick,
}: {
  p: Product
  commerceId: string
  onQuick: (id: string) => void
}) {
  const { t, money, go, favorites, toggleFavorite, carts, showToast } = useApp()
  const fav = favorites.includes(p.id)
  const inCartQty = (carts[commerceId] ?? []).find(l => l.productId === p.id)?.qty ?? 0
  const base = p.tiers[0]

  return (
    <article className={`promo-card${p.out ? ' is-out' : ''}`}>
      <div className="pc-media">
        <button
          type="button"
          className="pc-open"
          onClick={() => !p.out && go({ name: 'product', commerceId, id: p.id })}
          disabled={p.out}
          aria-label={p.name}
        >
          <PromoImage p={p} />
        </button>
        <button
          type="button"
          className={`fav-btn${fav ? ' on' : ''}`}
          aria-label={t.mktFavs}
          aria-pressed={fav}
          onClick={e => {
            e.stopPropagation()
            toggleFavorite(p.id)
            showToast(fav ? t.mktFavRemoved : t.mktFavSaved(SELLER.distName))
          }}
        >
          <Heart size={18} fill={fav ? 'currentColor' : 'none'} />
        </button>
      </div>

      <button
        type="button"
        className="pc-info"
        onClick={() => !p.out && go({ name: 'product', commerceId, id: p.id })}
        disabled={p.out}
      >
        <b>
          {p.isNew && !p.out && <span className="tag new inline-new">{t.mktNew}</span>}
          {p.name}
        </b>
        <span className="pc-size">
          {p.size}
          {p.minQty ? ` · ${t.minQtyMsg(String(p.minQty))}` : ''}
        </span>
      </button>

      {p.out ? (
        <span className="tag out">{t.out}</span>
      ) : (
        <>
          {base && (
            <span className="gift-seal">
              <Gift size={13} aria-hidden /> {t.giftSeal(String(base.buy), String(base.free))}
            </span>
          )}
          <div className="pc-foot">
            <span className={`pc-price${base || p.deal < p.regular ? ' deal' : ''}`}>
              {money(p.deal)}
              <small className="pc-unit">{t.unitPriceSuffix}</small>
              {p.deal < p.regular && <s>{money(p.regular)}</s>}
            </span>
            <button
              type="button"
              className={`pc-add${inCartQty > 0 ? ' in' : ''}`}
              onClick={() => onQuick(p.id)}
              aria-label={t.addToCart}
            >
              {inCartQty > 0 ? inCartQty : <Plus size={20} />}
            </button>
          </div>
        </>
      )}
    </article>
  )
}

function QuickSheet({
  commerceId,
  id,
  onClose,
}: {
  commerceId: string
  id: string
  onClose: () => void
}) {
  const { t, money, carts, getProduct, setCartQty, showToast } = useApp()
  const p = getProduct(id)
  const existing = (carts[commerceId] ?? []).find(l => l.productId === id)?.qty ?? 0
  const minQty = p.minQty ?? 1
  const [qty, setQty] = useState(existing || p.minQty || p.tiers[0]?.buy || 1)
  const pr = priceFor(p, qty)
  const belowMin = qty > 0 && qty < minQty

  const dec = () => {
    if (qty <= minQty) {
      if (existing > 0) setQty(0)
      return
    }
    setQty(q => Math.max(minQty, q - 1))
  }

  const inc = () => {
    if (qty === 0) setQty(minQty)
    else setQty(q => Math.min(99, q + 1))
  }

  const confirm = () => {
    if (belowMin) return
    setCartQty(commerceId, id, qty)
    showToast(qty > 0 ? t.tAdded : t.tRemoved)
    onClose()
  }

  return (
    <Sheet title={p.name} onClose={onClose}>
      <div className="quick-head">
        <PromoIcon p={p} size={52} />
        <div>
          <b>{p.name}</b>
          <span>{p.size}</span>
        </div>
      </div>
      {p.minQty && (
        <Banner tone="info">{t.minQtyMsg(String(p.minQty))}</Banner>
      )}
      <PromoShortcuts p={p} qty={qty} onPick={setQty} />
      <div className="stepper big">
        <button
          type="button"
          onClick={dec}
          disabled={qty <= minQty && existing === 0}
          aria-label="−"
        >
          <Minus size={22} />
        </button>
        <div>
          <output>{qty}</output>
          <small>{t.howMany}</small>
        </div>
        <button type="button" onClick={inc} aria-label="+">
          <Plus size={22} />
        </button>
      </div>
      <section className="summary">
        <div className="sum-l sum-big">
          <span>{t.youPay}</span>
          <b>{money(pr.total)}</b>
        </div>
      </section>
      <PromoRewardBox p={p} qty={qty} />
      <Button disabled={belowMin} onClick={confirm}>
        {qty > 0 ? `${t.addToCart} · ${money(pr.total)}` : t.removeFromCart}
      </Button>
    </Sheet>
  )
}

/* ---------- Catálogo de AF CSA para el comercio seleccionado ---------- */
export function CatalogScreen({ commerceId }: { commerceId: string }) {
  const { t, products, getProduct, carts, favorites, go } = useApp()
  const [q, setQ] = useState('')
  const [chip, setChip] = useState<Chip>('all')
  const [quick, setQuick] = useState<string | null>(null)

  const query = norm(q.trim())
  const list = products
    .filter(p => !query || norm(`${p.name} ${p.brand} ${p.size}`).includes(query))
    .filter(
      p =>
        chip === 'all' ||
        (chip === 'available' && !p.out) ||
        (chip === 'new' && !!p.isNew) ||
        (chip === 'promo' && (p.tiers.length > 0 || p.deal < p.regular)) ||
        (chip === 'fav' && favorites.includes(p.id))
    )
    .sort((a, b) => Number(!!a.out) - Number(!!b.out))

  const lines = (carts[commerceId] ?? []).filter(l => !getProduct(l.productId).out)
  const total = lines.reduce((sum, line) => sum + priceFor(getProduct(line.productId), line.qty).total, 0)

  const chips: [Chip, string][] = [
    ['all', t.allDist],
    ['available', t.mktAvailable],
    ['new', t.mktNew],
    ['promo', t.mktPromo],
  ]
  const openCart = () => go({ name: 'cart', commerceId })

  return (
    <div className="screen">
      <Header
        showBack
        title={
          <span className="hd-prod">
            <DistIcon size={22} />
            {SELLER.distName}
          </span>
        }
        right={
          <button
            type="button"
            className="icon-btn ped-btn"
            onClick={openCart}
            aria-label={t.seeCart}
          >
            <ShoppingCart size={22} />
            {lines.length > 0 && <span className="dot-count">{lines.length}</span>}
          </button>
        }
      />
      <div className="catalog-context"><ArmandoStrip commerceId={commerceId} /></div>
      <main className="body market">
        <div className="main-col">
          <div className="catalog-search-row">
          <div className="search" role="search">
            <Search size={18} aria-hidden />
            <input
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder={t.searchInDist(SELLER.distName)}
              aria-label={t.searchInDist(SELLER.distName)}
            />
            {q && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setQ('')}
                aria-label={t.close}
              >
                <X size={16} />
              </button>
            )}
          </div>
          <button
            type="button"
            className={`fav-btn${chip === 'fav' ? ' on' : ''}`}
            aria-label={t.mktFavs}
            aria-pressed={chip === 'fav'}
            onClick={() => setChip(chip === 'fav' ? 'all' : 'fav')}
          >
            <Heart size={22} fill={chip === 'fav' ? 'currentColor' : 'none'} />
          </button>
          </div>
          <div className="chips four">
            {chips.map(([k, l]) => (
              <button
                type="button"
                key={k}
                className={chip === k ? 'on' : ''}
                aria-pressed={chip === k}
                onClick={() => setChip(k)}
              >
                <span>{l}</span>
              </button>
            ))}
          </div>
          {list.length > 0 ? (
            <div className="promo-cards">
              {list.map(p => (
                <PromoCard key={p.id} p={p} commerceId={commerceId} onQuick={setQuick} />
              ))}
            </div>
          ) : chip === 'fav' && !query ? (
            <p className="note center">{t.mktFavEmpty}</p>
          ) : (
            <Empty icon={<Search size={26} />} title={t.noResultsTitle}>
              {t.noResultsSub}
            </Empty>
          )}
        </div>
      </main>
      {total > 0 && (
        <footer className="foot catalog-cart-footer"><MinOrderBar total={total} onOpenCart={openCart} /></footer>
      )}
      {quick && <QuickSheet commerceId={commerceId} id={quick} onClose={() => setQuick(null)} />}
    </div>
  )
}

/* ---------- Ficha de producto ---------- */
export function ProductScreen({ commerceId, id }: { commerceId: string; id: string }) {
  const { t, money, carts, getProduct, setCartQty, back, showToast, favorites, toggleFavorite } = useApp()
  const p = getProduct(id)
  const fav = favorites.includes(p.id)
  const inCart = (carts[commerceId] ?? []).find(l => l.productId === id)?.qty ?? 0
  const minQty = p.minQty ?? 1
  const [qty, setQty] = useState(inCart || p.minQty || p.tiers[0]?.buy || 1)
  const [terms, setTerms] = useState(false)
  const pr = priceFor(p, qty)
  const base = p.tiers[0]
  const belowMin = qty > 0 && qty < minQty

  const dec = () => {
    if (qty <= minQty) {
      if (inCart > 0) setQty(0)
      return
    }
    setQty(q => Math.max(minQty, q - 1))
  }

  const inc = () => {
    if (qty === 0) setQty(minQty)
    else setQty(q => Math.min(99, q + 1))
  }

  const add = () => {
    if (belowMin) return
    const prev = inCart
    setCartQty(commerceId, id, qty)
    showToast(qty > 0 ? t.tAdded : t.tRemoved, { label: t.undo, run: () => setCartQty(commerceId, id, prev) })
    back()
  }

  return (
    <div className="screen">
      <Header
        showBack
        title={
          <span className="hd-prod">
            <DistIcon size={22} />
            {SELLER.distName}
          </span>
        }
      />
      <ArmandoStrip commerceId={commerceId} compact />
      <main className="body promo-body">
        <div className="promo-hero compact">
          <PromoImage p={p} />
          <button
            type="button"
            className={`fav-btn${fav ? ' on' : ''}`}
            aria-label={t.mktFavs}
            aria-pressed={fav}
            onClick={() => {
              toggleFavorite(p.id)
              showToast(fav ? t.mktFavRemoved : t.mktFavSaved(SELLER.distName))
            }}
          >
            <Heart size={18} fill={fav ? 'currentColor' : 'none'} />
          </button>
        </div>

        <section className="promo-head compact">
          <div className="promo-title">
            <h1 className="q">
              {p.isNew && <span className="tag new inline-new">{t.mktNew}</span>}
              {p.name}
            </h1>
          </div>
          <span className="muted">{p.size}</span>
          <div className="price-promo-row">
            <span className="price-line">
              <b>{money(p.deal)}</b>
              <small className="pc-unit">{t.unitPriceSuffix}</small>
              {p.deal < p.regular && <s>{money(p.regular)}</s>}
            </span>
            {base && <span className="tag offer">{t.giftSeal(String(base.buy), String(base.free))}</span>}
          </div>
        </section>

        {p.minQty && <Banner tone="info">{t.minQtyMsg(String(p.minQty))}</Banner>}

        {inCart > 0 && (
          <Banner tone="info">{t.alreadyInCart(String(inCart))}</Banner>
        )}
        <PromoShortcuts p={p} qty={qty} onPick={setQty} />
        <div className="stepper big">
          <button
            type="button"
            onClick={dec}
            disabled={qty <= minQty && inCart === 0}
            aria-label="−"
          >
            <Minus size={22} />
          </button>
          <div>
            <output aria-live="polite">{qty}</output>
            <small>{t.howMany}</small>
          </div>
          <button type="button" onClick={inc} aria-label="+">
            <Plus size={22} />
          </button>
        </div>
        {base ? (
          <PromoRewardBox p={p} qty={qty} />
        ) : (
          <button type="button" className="link-row compact" onClick={() => setTerms(true)}>
            <FileText size={16} /> {t.seeConditions} <ChevronRight size={15} />
          </button>
        )}
      </main>
      {terms && (
        <Sheet title={t.conditions} onClose={() => setTerms(false)}>
          <p>{p.desc}</p>
          <p className="muted">
            {t.expires(p.expires)} · {t.payOnDelivery}
          </p>
        </Sheet>
      )}
      <footer className="foot">
        <Button disabled={belowMin} onClick={add}>
          {qty === 0
            ? t.removeFromCart
            : `${inCart ? t.updateCart : t.addToCart} · ${money(pr.total)}`}
        </Button>
      </footer>
    </div>
  )
}
