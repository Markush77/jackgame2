import { money, PAYMENT, PAY_STATUS, deliveryText } from './format'
export const WA_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '59894311050'
export const WA_DISPLAY = '094 311 050'
export const waLink = (text = '') => `https://wa.me/${WA_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ''}`

export function orderMessage(order) {
  const lines = order.items
    .map((i) => `• ${i.qty} x ${i.name}${i.variant ? ` (${i.variant})` : ''} — ${money(i.unit_price * i.qty)}`)
    .join('\n')
  return [
    `🛒 *Pedido #${order.order_number}* — Jack Game 2`,
    '',
    lines,
    '',
    order.discount > 0 ? `Ahorro por ofertas: -${money(order.discount)}` : null,
    order.shipping_cost > 0 ? `Envío: ${money(order.shipping_cost)}` : null,
    `*Total: ${money(order.total)}*`,
    '',
    order.customer_name ? `👤 ${order.customer_name}` : null,
    order.customer_phone ? `📞 ${order.customer_phone}` : null,
    `🚚 Entrega: ${deliveryText(order)}${order.address ? ` — ${order.address}` : ''}`,
    `💳 Pago: ${PAYMENT[order.payment_method]}${order.payment_status ? ` · ${PAY_STATUS[order.payment_status]?.label}` : ''}`,
    order.notes ? `📝 Notas: ${order.notes}` : null,
  ].filter((l) => l !== null).join('\n')
}
