import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? ''
const SUPABASE_ANON_KEY: string = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error(
    '⚠️ ObraTrack: Faltan variables de entorno.\n' +
    'Agregá VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY\n' +
    'en el panel Secrets de CodeSandbox (ícono 🔒).'
  )
}

export const supabase = createClient(
  SUPABASE_URL || 'https://placeholder.supabase.co',
  SUPABASE_ANON_KEY || 'placeholder'
)

// ─── Cotización USD ───────────────────────────────────────────

export const COTIZ_SOURCES: Record<string, { label: string; sub: string; fetchFn: (() => Promise<number>) | null }> = {
  infodolar_cba: {
    label: 'infodolar — Córdoba',
    sub: 'Promedio compra/venta',
    fetchFn: fetchInfodolarCba,
  },
  blue_bsas: {
    label: 'Dólar Blue — BsAs',
    sub: 'bluelytics.com.ar',
    fetchFn: fetchBlueBsas,
  },
  manual: {
    label: 'Manual',
    sub: 'Ingreso libre',
    fetchFn: null,
  },
}

const COTIZ_CACHE_KEY = 'ot_last_cotiz'

async function fetchBlueBsas(): Promise<number> {
  const res = await fetch('https://api.bluelytics.com.ar/v2/latest')
  if (!res.ok) throw new Error('bluelytics failed')
  const data = await res.json()
  const val = Math.round((data.blue.value_buy + data.blue.value_sell) / 2)
  localStorage.setItem(COTIZ_CACHE_KEY, String(val))
  return val
}

async function fetchInfodolarCba(): Promise<number> {
  try {
    const url = 'https://www.infodolar.com/cotizacion-dolar-provincia-cordoba.aspx'
    const proxy = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`
    const res = await fetch(proxy, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) throw new Error('proxy failed')
    const { contents } = await res.json()
    const compraMatch = contents.match(/compra[^$]*\$\s*([\d.,]+)/i)
    const ventaMatch  = contents.match(/venta[^$]*\$\s*([\d.,]+)/i)
    if (compraMatch && ventaMatch) {
      const compra = parseFloat(compraMatch[1].replace(/\./g, '').replace(',', '.'))
      const venta  = parseFloat(ventaMatch[1].replace(/\./g, '').replace(',', '.'))
      const val = Math.round((compra + venta) / 2)
      localStorage.setItem(COTIZ_CACHE_KEY, String(val))
      return val
    }
    throw new Error('parse failed')
  } catch {
    // fallback 1: bluelytics
    try { return await fetchBlueBsas() } catch { /* ignore */ }
    // fallback 2: last cached value
    const cached = localStorage.getItem(COTIZ_CACHE_KEY)
    if (cached) return parseInt(cached, 10)
    // fallback 3: hardcoded safe default
    return 1400
  }
}

export async function fetchCotizacion(source = 'infodolar_cba'): Promise<number | null> {
  if (source === 'manual') return null
  const fn = COTIZ_SOURCES[source]?.fetchFn
  if (!fn) return null
  try { return await fn() } catch { return parseInt(localStorage.getItem(COTIZ_CACHE_KEY) ?? '1400', 10) }
}
