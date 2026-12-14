import { PROTO_PHOTOS } from './proto-photos'

export interface Tier {
  buy: number
  free: number
}

export interface Product {
  id: string
  name: string
  desc: string
  size: string
  brand: string
  regular: number
  deal: number
  tiers: Tier[]
  minQty?: number
  out?: boolean
  isNew?: boolean
  expires: string
  img?: string
}

export type StoreStatus = 'vinculado' | 'propuesto' | 'rechazado' | 'retirado' | 'libre' | 'por_validar'

export interface Commerce {
  id: string
  nombre: string
  flux: string       // ej. FLX-599999 (vacío en tienda nueva por validar)
  codigoDist: string // código de cliente en AF CSA, ej. C-0412
  ruc: string
  dv: string
  ciudad: string
  razonSocial?: string
  tipoNegocio?: number
  direccion?: string
  distanciaM?: number // metros para "Cerca de ti"
  gpsAccuracyM?: number // precisión guardada de la ubicación de la tienda
  contacto: string
  wa: string
  estado: StoreStatus
  propuso?: string
  hace?: string
  motivo?: string
  foto?: boolean
  nuevo?: boolean
  porValidar?: boolean
  rastro: string[]
}

export type OrderStatus = 0 | 1 | 2 | 3 | 4
// 0: Con tu mayorista
// 1: Tu mayorista lo está preparando
// 2: En camino desde las HH:MM
// 3: Entregado
// 4: Cancelado

export interface OrderLine {
  productId: string
  qty: number
  addedPrice?: number
  addedAt?: number
}

export interface ConfirmedOrderLine extends OrderLine {
  chargedUnitPrice: number
  subtotal: number
  giftQuantity: number
}

export interface Order {
  id: string
  num: string
  commerceId: string
  at: string
  status: OrderStatus
  dispatchedAt?: string
  cancelReason?: string
  lines: (OrderLine | ConfirmedOrderLine)[]
  attemptId?: string
  total: number
  hist: string[]
}

export interface Notice {
  id: string
  text: string
  at: string
  read: boolean
  tone: 'ok' | 'bad' | 'info'
}

export interface Correction {
  id: string
  commerceId: string
  tipo: string
  txt: string
  at: string
}

export const INVITE_CODE = '482910'

export const SELLER = {
  name: 'Jorge Colombo',
  role: 'Vendedor',
  distId: 'afcsa',
  distName: 'AF CSA',
  distMin: 50,
  phone: '+507 6022-1429',
}

export const SUPPORT = {
  whatsapp: '+507 6022-1429',
  phone: '+507 300-8800',
  email: 'info@flux.pa',
}

export const PRODUCTS: Product[] = [
  {
    id: 'supercat',
    brand: 'Raza',
    name: 'RAZA SUPER CAT Pollo y Pescado 1 lb',
    desc: 'Alimento seco para gatos adultos, mix de carnes. Presentación de 1 lb.',
    size: 'Bolsa 1 lb',
    regular: 2.25,
    deal: 1.50,
    tiers: [{ buy: 10, free: 5 }],
    expires: '2026-12-31',
    img: PROTO_PHOTOS['supercat'],
  },
  {
    id: 'fa-adulto1',
    brand: 'Fiel Amigo',
    name: 'FIEL AMIGO Adulto 1 lb',
    desc: 'Alimento para perro adulto, bolsa de 1 lb.',
    size: 'Bolsa 1 lb',
    regular: 1.25,
    deal: 0.83,
    tiers: [{ buy: 10, free: 5 }],
    isNew: true,
    expires: '2026-12-31',
    img: PROTO_PHOTOS['fa-adulto1'],
  },
  {
    id: 'aguazul',
    brand: 'Aguazul',
    name: 'AGUAZUL Purificada 500ml',
    desc: 'Agua purificada, caja de 24 botellas de 500 ml.',
    size: 'Caja de 24',
    regular: 7.20,
    deal: 7.20,
    tiers: [{ buy: 5, free: 1 }],
    expires: '2026-12-31',
    img: PROTO_PHOTOS['aguazul'],
  },
  {
    id: 'kitty-chich',
    brand: 'Kitty',
    name: 'KITTY Chicharrón con Limón',
    desc: 'Snack de chicharrón con limón, caja de 75 unidades.',
    size: 'Caja de 75',
    regular: 21.00,
    deal: 18.00,
    tiers: [],
    expires: '2026-12-31',
    img: PROTO_PHOTOS['kitty-chich'],
  },
  {
    id: 'kitty-palo',
    brand: 'Kitty',
    name: 'KITTY Palomitas Caramelo 20g',
    desc: 'Palomitas de caramelo de 20 g, caja de 75 unidades.',
    size: 'Caja de 75',
    regular: 21.75,
    deal: 18.75,
    tiers: [{ buy: 6, free: 1 }],
    minQty: 6,
    expires: '2026-12-31',
    img: PROTO_PHOTOS['kitty-palo'],
  },
  {
    id: 'kitty-surti',
    brand: 'Kitty',
    name: 'KITTY Surti Mix 50g',
    desc: 'Mezcla de snacks de 50 g, caja de 20 unidades.',
    size: 'Caja de 20',
    regular: 13.20,
    deal: 11.82,
    tiers: [{ buy: 10, free: 1 }],
    isNew: true,
    expires: '2026-12-31',
    img: PROTO_PHOTOS['kitty-surti'],
  },
  {
    id: 'nathu',
    brand: 'Nathu',
    name: 'NATHU Aloe Vera Fresa 500 ml',
    desc: 'Bebida de aloe vera sabor fresa, 24 unidades de 500 ml.',
    size: 'Caja de 24',
    regular: 18.00,
    deal: 15.43,
    tiers: [{ buy: 6, free: 1 }],
    minQty: 6,
    expires: '2026-12-31',
    img: PROTO_PHOTOS['nathu'],
  },
  {
    id: 'quanty',
    brand: 'Quanty',
    name: 'QUANTY Naranja 3L',
    desc: 'Bebida sabor naranja de 3 litros, caja de 6.',
    size: 'Caja de 6',
    regular: 10.80,
    deal: 9.00,
    tiers: [{ buy: 10, free: 2 }],
    expires: '2026-12-31',
    img: PROTO_PHOTOS['quanty'],
  },
  {
    id: 'chao',
    brand: 'Chao',
    name: 'CHAO Fresa 3.8g',
    desc: 'Caramelo masticable sabor fresa, bolsa de 100 unidades.',
    size: 'Bolsa de 100',
    regular: 2.31,
    deal: 1.95,
    tiers: [],
    expires: '2026-12-31',
    img: PROTO_PHOTOS['chao'],
  },
  {
    id: 'bianchi',
    brand: 'Bianchi',
    name: 'BIANCHI Blanco 4g',
    desc: 'Chocolate blanco de 4 g, bolsa de 100 unidades.',
    size: 'Bolsa de 100',
    regular: 2.64,
    deal: 2.25,
    tiers: [],
    expires: '2026-12-31',
    img: PROTO_PHOTOS['bianchi'],
  },
  {
    id: 'fa-adulto',
    brand: 'Fiel Amigo',
    name: 'FIEL AMIGO Adulto 20 kg',
    desc: 'Alimento para perro adulto, saco de 20 kg.',
    size: 'Saco 20 kg',
    regular: 28.95,
    deal: 24.81,
    tiers: [{ buy: 6, free: 1 }],
    out: true,
    expires: '2026-12-31',
    img: PROTO_PHOTOS['fa-adulto'],
  },
  {
    id: 'fa-cachorro',
    brand: 'Fiel Amigo',
    name: 'FIEL AMIGO Cachorro 20 kg',
    desc: 'Alimento para cachorro, saco de 20 kg.',
    size: 'Saco 20 kg',
    regular: 32.95,
    deal: 28.24,
    tiers: [{ buy: 6, free: 1 }],
    out: true,
    expires: '2026-12-31',
    img: PROTO_PHOTOS['fa-cachorro'],
  },
]

export const productById = (id: string) => PRODUCTS.find(p => p.id === id)!

export function priceFor(p: Product, qty: number, overrideDeal?: number) {
  const unitPrice = overrideDeal ?? p.deal
  if (qty <= 0) return { total: 0, inDeal: 0, noDeal: 0, free: 0, receive: 0, unitAvg: unitPrice }
  const base = p.tiers[0]
  const free = base && base.buy > 0 ? Math.floor(qty / base.buy) * base.free : 0
  const total = Math.round(qty * unitPrice * 100) / 100
  const receive = qty + free
  return { total, inDeal: qty, noDeal: 0, free, receive, unitAvg: receive > 0 ? total / receive : unitPrice }
}

export function reviewOrder(
  commerce: Commerce | undefined,
  cart: OrderLine[],
  getProduct: (id: string) => Product,
  online: boolean,
) {
  const available: OrderLine[] = []
  const unavailable: OrderLine[] = []
  const confirmedLines: ConfirmedOrderLine[] = []
  let total = 0
  for (const line of cart) {
    const product = getProduct(line.productId)
    if (product.out) {
      unavailable.push(line)
    } else {
      const price = priceFor(product, line.qty)
      available.push(line)
      confirmedLines.push({
        productId: line.productId,
        qty: line.qty,
        chargedUnitPrice: product.deal,
        subtotal: price.total,
        giftQuantity: price.free,
      })
      total += price.total
    }
  }
  total = Math.round(total * 100) / 100
  const canSend = online
    && (commerce?.estado === 'vinculado' || commerce?.estado === 'por_validar')
    && total >= SELLER.distMin
    && confirmedLines.length > 0
  return {
    available,
    unavailable,
    confirmedLines,
    total,
    canSend,
    revision: JSON.stringify([commerce?.estado, confirmedLines]),
  }
}

export const INITIAL_COMMERCES: Commerce[] = [
  {
    id: 'c1',
    nombre: 'FLUX ECOSYSTEMS',
    flux: 'FLX-599999',
    codigoDist: 'C-0100',
    ruc: '155704412-2-2021',
    dv: '34',
    ciudad: 'Panamá',
    distanciaM: 120,
    contacto: 'Equipo Flux',
    wa: '+507 6022-1429',
    estado: 'vinculado',
    propuso: 'Operaciones Flux',
    rastro: ['Vinculado por Flux en nombre de AF CSA'],
  },
  {
    id: 'c2',
    nombre: 'Abarrotes Doña Rosa',
    flux: 'FLX-104233',
    codigoDist: 'C-0245',
    ruc: '8-765-4321',
    dv: '45',
    ciudad: 'San Miguelito',
    distanciaM: 280,
    gpsAccuracyM: 45,
    contacto: 'Rosa Pérez',
    wa: '+507 6611-2034',
    estado: 'vinculado',
    propuso: 'Jorge Colombo',
    foto: true,
    rastro: ['Propuesto por Jorge Colombo', 'Vinculado por Rosa Admin'],
  },
  {
    id: 'c3',
    nombre: 'Abarrotes Lupita',
    flux: 'FLX-104871',
    codigoDist: 'C-0318',
    ruc: '8-912-3310',
    dv: '12',
    ciudad: 'Panamá',
    distanciaM: 450,
    contacto: 'Lupita Ríos',
    wa: '+507 6740-1188',
    estado: 'vinculado',
    propuso: 'Jorge Colombo',
    rastro: ['Propuesto por Jorge Colombo', 'Vinculado por Rosa Admin'],
  },
  {
    id: 'c4',
    nombre: 'Minisuper El Sol',
    flux: 'FLX-105012',
    codigoDist: 'C-0402',
    ruc: '8-455-1290',
    dv: '07',
    ciudad: 'Panamá',
    distanciaM: 640,
    contacto: 'Sol Vega',
    wa: '+507 6203-4471',
    estado: 'propuesto',
    propuso: 'Jorge Colombo',
    hace: 'hace 7 min',
    rastro: ['Propuesto por Jorge Colombo'],
  },
  {
    id: 'c5',
    nombre: 'Tienda Don Pepe',
    flux: 'FLX-102290',
    codigoDist: 'C-0189',
    ruc: '3-110-845',
    dv: '90',
    ciudad: 'San Miguelito',
    contacto: 'José Mendoza',
    wa: '+507 6390-5521',
    estado: 'rechazado',
    propuso: 'Jorge Colombo',
    motivo: 'No está en nuestra ruta de reparto',
    rastro: ['Propuesto por Jorge Colombo', 'Rechazado por Rosa Admin: No está en nuestra ruta de reparto'],
  },
  {
    id: 'c6',
    nombre: 'Minisuper Kevin',
    flux: 'FLX-106114',
    codigoDist: 'C-0511',
    ruc: '8-301-7782',
    dv: '51',
    ciudad: 'La Chorrera',
    contacto: '',
    wa: '',
    estado: 'libre',
    propuso: '',
    rastro: [],
  },
]

export const INITIAL_CARTS: Record<string, OrderLine[]> = {
  c1: [
    { productId: 'aguazul', qty: 1, addedPrice: 7.20 },
    { productId: 'supercat', qty: 3, addedPrice: 1.50 },
    { productId: 'fa-adulto', qty: 6, addedPrice: 24.81 },
    { productId: 'fa-cachorro', qty: 1, addedPrice: 28.24 },
  ],
}

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ord-10420',
    num: 'PD-10420',
    commerceId: 'c3',
    at: '26 nov, 4:12 p. m.',
    status: 0,
    lines: [
      { productId: 'kitty-chich', qty: 3 },
      { productId: 'chao', qty: 5 },
    ],
    total: Math.round((3 * 18.0 + 5 * 1.95) * 100) / 100,
    hist: ['Creado por Jorge Colombo con su PIN'],
  },
  {
    id: 'ord-10419',
    num: 'PD-10419',
    commerceId: 'c2',
    at: '25 nov, 10:40 a. m.',
    status: 2,
    dispatchedAt: '10:40',
    lines: [
      { productId: 'quanty', qty: 10 },
      { productId: 'nathu', qty: 6 },
    ],
    total: Math.round((10 * 9.0 + 6 * 15.43) * 100) / 100,
    hist: ['Creado por Jorge Colombo con su PIN', 'AF CSA lo pasó a En proceso', 'AF CSA lo pasó a Despachado'],
  },
]

export const INITIAL_NOTICES: Notice[] = [
  {
    id: 'n1',
    text: 'AF CSA no vinculó Tienda Don Pepe. Motivo: No está en nuestra ruta de reparto.',
    at: '24 nov',
    read: false,
    tone: 'bad',
  },
]
