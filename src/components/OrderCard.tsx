import { ChevronRight, Package } from 'lucide-react'
import type { Order } from '../data'
import { useApp } from '../store'
import { OrderStatusBadge } from './ui'

export function OrderCard({ order }: { order: Order }) {
  const { commerceById, go, money } = useApp()
  const store = commerceById(order.commerceId)

  return (
    <button
      type="button"
      className="order-card"
      onClick={() => go({ name: 'orderDetail', id: order.id })}
    >
      <span className="order-card-head">
        <span className="order-card-icon" aria-hidden="true"><Package size={19} /></span>
        <strong>{store?.nombre ?? order.num}</strong>
        <ChevronRight className="order-card-chevron" size={18} aria-hidden="true" />
      </span>
      <span className="order-card-summary">
        <span className="order-card-meta">
          {store && <span className="order-card-number">{order.num}</span>}
          <span>{order.at}</span>
        </span>
        <strong className="order-card-total">{money(order.total)}</strong>
      </span>
      <span className="order-card-status">
        <OrderStatusBadge status={order.status} dispatchedAt={order.dispatchedAt} cancelReason={order.cancelReason} />
      </span>
    </button>
  )
}
