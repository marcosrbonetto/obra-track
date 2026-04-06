import { useEffect, useState, useCallback, useRef } from 'react'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'
import BottomNav from '../components/BottomNav'

const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
const PERSONA_COLORS = ['#378ADD','#E86A2B','#1D9E75','#534AB7','#E24B4A']

function fmt(n: number) {
  if (!n || n === 0) return '$0'
  if (Math.abs(n) >= 1_000_000) return `$${(n/1_000_000).toFixed(1)}M`
  if (Math.abs(n) >= 1_000) return `$${Math.round(n/1_000).toLocaleString('es-AR')}K`
  return `$${Math.round(n).toLocaleString('es-AR')}`
}
function fmtUsd(n: number) { return `USD ${Math.round(n||0).toLocaleString('es-AR')}` }

type Slice = { nombre: string; value: number; color: string }
type Bar   = { label: string; compra: number; mo: number }

function DonutChart({ slices, size = 110 }: { slices: Slice[]; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !slices.length) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = size * dpr; canvas.height = size * dpr
    canvas.style.width = `${size}px`; canvas.style.height = `${size}px`
    ctx.scale(dpr, dpr)
    const cx = size/2, cy = size/2, r = size*0.38, inner = size*0.24
    let start = -Math.PI/2
    const total = slices.reduce((a, s) => a + s.value, 0)
    if (!total) return
    slices.forEach(s => {
      const angle = (s.value / total) * 2 * Math.PI
      ctx.beginPath(); ctx.moveTo(cx, cy)
      ctx.arc(cx, cy, r, start, start + angle); ctx.closePath()
      ctx.fillStyle = s.color; ctx.fill()
      start += angle
    })
    ctx.beginPath(); ctx.arc(cx, cy, inner, 0, 2*Math.PI)
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg-card').trim() || '#ffffff'
    ctx.fillStyle = bg; ctx.fill()
  }, [slices, size])
  return <canvas ref={ref} />
}

function BarChart({ bars, height = 130 }: { bars: Bar[]; height?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !bars.length) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const W = canvas.offsetWidth || 300
    canvas.width = W * dpr; canvas.height = height * dpr
    canvas.style.width = `${W}px`; canvas.style.height = `${height}px`
    ctx.scale(dpr, dpr)
    const maxVal = Math.max(...bars.map(b => b.compra + b.mo), 1)
    const barW = Math.floor(W / bars.length) - 6
    const chartH = height - 24
    bars.forEach((b, i) => {
      const x = i * (barW + 6) + 3
      const compH = Math.round((b.compra / maxVal) * chartH)
      const moH   = Math.round((b.mo    / maxVal) * chartH)
      ctx.fillStyle = '#378ADD'
      ctx.beginPath(); ctx.roundRect(x, chartH - compH, barW * 0.55, compH, [3,3,0,0]); ctx.fill()
      ctx.fillStyle = '#E24B4A'
      ctx.beginPath(); ctx.roundRect(x + barW*0.55 + 2, chartH - moH, barW * 0.4, moH, [3,3,0,0]); ctx.fill()
      ctx.fillStyle = '#8E8E93'
      ctx.font = `${10 * dpr}px -apple-system, sans-serif`
      ctx.textAlign = 'center'
      ctx.fillText(b.label, x + barW/2, height - 4)
    })
  }, [bars, height])
  return <canvas ref={ref} style={{ width: '100%', display: 'block' }} />
}

export default function StatsPage() {
  const { proyectoActivo } = useApp()
  const [gastos, setGastos]     = useState<any[]>([])
  const [personas, setPersonas] = useState<any[]>([])
  const [loading, setLoading]   = useState(false)
  const [seg, setSeg]           = useState<'todo'|'compras'|'mo'>('todo')
  const [mesFilter, setMesFilter] = useState<number | null>(null)
  const [exporting, setExporting] = useState(false)

  const now = new Date()
  const mesesDisp = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    return { idx: d.getMonth(), label: MESES[d.getMonth()] }
  })

  const load = useCallback(async () => {
    if (!proyectoActivo) return
    setLoading(true)
    const [{ data: g }, { data: p }] = await Promise.all([
      supabase.from('gastos').select('*, personas(nombre)').eq('proyecto_id', proyectoActivo.id).order('fecha'),
      supabase.from('personas').select('*').eq('proyecto_id', proyectoActivo.id),
    ])
    setGastos(g || [])
    setPersonas(p || [])
    setLoading(false)
  }, [proyectoActivo])

  useEffect(() => { load() }, [load])

  const filtered = gastos.filter(g => {
    if (proyectoActivo?.excluir_terreno && g.tipo === 'terreno') return false
    if (mesFilter !== null && new Date(g.fecha).getMonth() !== mesFilter) return false
    if (seg === 'compras') return g.tipo === 'compra'
    if (seg === 'mo') return g.tipo === 'pago_mo'
    return true
  })

  const totalUsd   = filtered.reduce((a, g) => a + (g.monto_usd || 0), 0)
  const totalArs   = filtered.reduce((a, g) => a + (g.monto_ars || 0), 0)
  const comprasUsd = filtered.filter(g=>g.tipo==='compra').reduce((a,g)=>a+(g.monto_usd||0),0)
  const moUsd      = filtered.filter(g=>g.tipo==='pago_mo').reduce((a,g)=>a+(g.monto_usd||0),0)

  const byPersona: Slice[] = personas.map((p, i) => ({
    nombre: p.nombre,
    value:  filtered.filter(g => g.persona_id === p.id).reduce((a, g) => a + (g.monto_usd||0), 0),
    color:  PERSONA_COLORS[i % PERSONA_COLORS.length],
  })).filter(p => p.value > 0)

  const totalPersonas = byPersona.reduce((a, p) => a + p.value, 0)

  const byMes: Bar[] = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
    const m = d.getMonth(), y = d.getFullYear()
    const rows = gastos.filter(g => { const gd = new Date(g.fecha); return gd.getMonth()===m && gd.getFullYear()===y })
    return {
      label:  MESES[m],
      compra: rows.filter(g=>g.tipo==='compra').reduce((a,g)=>a+(g.monto_usd||0),0),
      mo:     rows.filter(g=>g.tipo==='pago_mo').reduce((a,g)=>a+(g.monto_usd||0),0),
    }
  })

  const topGastos = [...filtered].sort((a,b)=>(b.monto_usd||0)-(a.monto_usd||0)).slice(0,5)

  async function exportPDF() {
    setExporting(true)
    const html = `<html><head><title>ObraTrack - ${proyectoActivo?.nombre}</title>
    <style>body{font-family:-apple-system,sans-serif;padding:24px;color:#1C1C1E}h1{font-size:22px;font-weight:600}
    .sub{color:#8E8E93;font-size:14px;margin-bottom:20px}.grid{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:12px;margin-bottom:20px}
    .card{background:#F2F2F7;border-radius:10px;padding:12px 14px}.lbl{font-size:11px;color:#8E8E93;font-weight:600;margin-bottom:4px}
    .val{font-size:18px;font-weight:600}table{width:100%;border-collapse:collapse;font-size:13px}
    th{text-align:left;padding:8px 10px;background:#F2F2F7;font-size:12px;color:#8E8E93;font-weight:600}
    td{padding:8px 10px;border-bottom:1px solid #F2F2F7}.mo{color:#A32D2D;font-weight:600}
    h2{font-size:14px;font-weight:600;margin:20px 0 8px;color:#8E8E93;letter-spacing:0.5px}</style></head><body>
    <h1>ObraTrack — ${proyectoActivo?.nombre || ''}</h1>
    <div class="sub">${new Date().toLocaleDateString('es-AR',{day:'2-digit',month:'long',year:'numeric'})}${mesFilter!==null?` · ${MESES[mesFilter]}`:''}</div>
    <div class="grid">
      <div class="card"><div class="lbl">TOTAL USD</div><div class="val">${fmtUsd(totalUsd)}</div></div>
      <div class="card"><div class="lbl">TOTAL ARS</div><div class="val">${fmt(totalArs)}</div></div>
      <div class="card"><div class="lbl">COMPRAS</div><div class="val">${fmtUsd(comprasUsd)}</div></div>
      <div class="card"><div class="lbl">PAGOS MO</div><div class="val" style="color:#A32D2D">${fmtUsd(moUsd)}</div></div>
    </div>
    ${byPersona.length>1?`<h2>POR PERSONA</h2><table><tr><th>Persona</th><th>USD</th><th>%</th></tr>
    ${byPersona.map(p=>`<tr><td>${p.nombre}</td><td>${fmtUsd(p.value)}</td><td>${totalPersonas>0?Math.round(p.value/totalPersonas*100):0}%</td></tr>`).join('')}</table>`:''}
    <h2>MOVIMIENTOS (${filtered.length})</h2>
    <table><tr><th>Fecha</th><th>Descripción</th><th>Persona</th><th>ARS</th><th>USD</th></tr>
    ${filtered.slice().reverse().slice(0,80).map(g=>`<tr>
      <td>${g.fecha}</td><td>${g.descripcion}${g.proveedor?` · ${g.proveedor}`:''}</td>
      <td>${g.personas?.nombre||'—'}</td>
      <td class="${g.tipo==='pago_mo'?'mo':''}">$${(g.monto_ars||0).toLocaleString('es-AR')}</td>
      <td class="${g.tipo==='pago_mo'?'mo':''}">USD ${Math.round(g.monto_usd||0).toLocaleString('es-AR')}</td>
    </tr>`).join('')}
    </table></body></html>`
    const w = window.open('', '_blank')
    if (w) { w.document.write(html); w.document.close(); setTimeout(() => { w.print(); setExporting(false) }, 500) }
    else setExporting(false)
  }

  async function shareWhatsApp() {
    const text = `*ObraTrack — ${proyectoActivo?.nombre}*\n${mesFilter!==null?MESES[mesFilter]+' · ':'' }Reporte\n\n💰 Total: ${fmtUsd(totalUsd)}\n🏗 Compras: ${fmtUsd(comprasUsd)}\n👷 MO: ${fmtUsd(moUsd)}\n\n${byPersona.map(p=>`• ${p.nombre}: ${fmtUsd(p.value)} (${totalPersonas>0?Math.round(p.value/totalPersonas*100):0}%)`).join('\n')}`
    if (navigator.share) await navigator.share({ title: 'ObraTrack', text })
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
  }

  const SEG = [
    { key: 'todo',    label: 'Todo',         bg: '#1C1C1E', color: '#fff' },
    { key: 'compras', label: 'Solo compras', bg: '#EAF3DE', color: '#27500A' },
    { key: 'mo',      label: 'Solo MO',      bg: '#FCEBEB', color: '#791F1F' },
  ]

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ width: 48 }} />
        <span className="header-title">Estadísticas</span>
        <div style={{ width: 48 }}>{loading && <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2, margin: 'auto' }} />}</div>
      </div>

      <div style={{ background: 'var(--bg-card)', borderBottom: '0.5px solid var(--divider)' }}>
        <div className="pill-row" style={{ padding: '8px 16px', gap: 6 }}>
          <div className={`month-chip ${mesFilter===null?'active':'inactive'}`} onClick={()=>setMesFilter(null)}>Todo</div>
          {mesesDisp.map(m=>(
            <div key={m.idx} className={`month-chip ${mesFilter===m.idx?'active':'inactive'}`} onClick={()=>setMesFilter(mesFilter===m.idx?null:m.idx)}>{m.label}</div>
          ))}
        </div>
      </div>

      <div style={{ padding: '8px 16px 4px', display: 'flex', gap: 6 }}>
        {SEG.map(s=>(
          <div key={s.key} style={{ flex:1, padding:'7px 4px', borderRadius:100, fontSize:12, fontWeight:500, textAlign:'center', cursor:'pointer', background:seg===s.key?s.bg:'var(--bg-section)', color:seg===s.key?s.color:'var(--text-muted)' }} onClick={()=>setSeg(s.key as any)}>
            {s.label}
          </div>
        ))}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, padding:'6px 16px 8px' }}>
        {[{label:'Total USD',val:fmtUsd(totalUsd),sub:mesFilter!==null?MESES[mesFilter]:'proyecto'},{label:'Total ARS',val:fmt(totalArs),sub:`${filtered.length} mov.`},{label:'Compras',val:fmtUsd(comprasUsd),sub:`${filtered.filter(g=>g.tipo==='compra').length} reg.`,color:'#185FA5'},{label:'Pagos MO',val:fmtUsd(moUsd),sub:`${filtered.filter(g=>g.tipo==='pago_mo').length} pag.`,color:'#A32D2D'}]
        .map(m=>(
          <div key={m.label} className="metric-card">
            <div className="metric-label">{m.label}</div>
            <div className="metric-val" style={{color:(m as any).color||'var(--text)',fontSize:18}}>{m.val}</div>
            <div className="metric-sub">{m.sub}</div>
          </div>
        ))}
      </div>

      {byPersona.length>0 && (
        <div style={{margin:'0 16px 10px'}}>
          <div className="card" style={{padding:'14px 16px'}}>
            <div style={{fontSize:14,fontWeight:500,color:'var(--text)',marginBottom:12}}>Por persona</div>
            <div style={{display:'flex',alignItems:'center',gap:16}}>
              <DonutChart slices={byPersona} size={110} />
              <div style={{flex:1,display:'flex',flexDirection:'column',gap:8}}>
                {byPersona.map(p=>{
                  const pct = totalPersonas>0?Math.round(p.value/totalPersonas*100):0
                  return (
                    <div key={p.nombre}>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}>
                        <div style={{display:'flex',alignItems:'center',gap:6}}>
                          <div style={{width:10,height:10,borderRadius:'50%',background:p.color}}/>
                          <span style={{fontSize:13,color:'var(--text)'}}>{p.nombre}</span>
                        </div>
                        <span style={{fontSize:13,color:'var(--text-muted)'}}>{pct}%</span>
                      </div>
                      <div style={{background:'var(--bg-section)',borderRadius:100,height:5,overflow:'hidden'}}>
                        <div style={{background:p.color,height:5,width:`${pct}%`,borderRadius:100}}/>
                      </div>
                      <div style={{fontSize:12,color:'var(--text-muted)',marginTop:2}}>{fmtUsd(p.value)}</div>
                    </div>
                  )
                })}
                {byPersona.length>=2&&(()=>{
                  const diff = byPersona[0].value - byPersona[1].value
                  return <div style={{borderTop:'0.5px solid var(--divider)',paddingTop:8}}>
                    <div style={{fontSize:12,color:'var(--text-muted)'}}>Diferencia</div>
                    <div style={{fontSize:14,fontWeight:500,color:diff>=0?'#A32D2D':'#27500A'}}>
                      {diff>=0?`${byPersona[1]?.nombre} debe`:`${byPersona[0]?.nombre} debe`} {fmtUsd(Math.abs(diff))}
                    </div>
                  </div>
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      <div style={{margin:'0 16px 10px'}}>
        <div className="card" style={{padding:'14px 16px'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
            <span style={{fontSize:14,fontWeight:500,color:'var(--text)'}}>Gastos por mes</span>
            <span style={{fontSize:12,color:'var(--text-muted)'}}>en USD</span>
          </div>
          <BarChart bars={byMes} height={130} />
          <div style={{display:'flex',gap:12,justifyContent:'flex-end',marginTop:8}}>
            {[{color:'#378ADD',label:'Compras'},{color:'#E24B4A',label:'MO'}].map(l=>(
              <div key={l.label} style={{display:'flex',alignItems:'center',gap:4}}>
                <div style={{width:8,height:8,borderRadius:2,background:l.color}}/>
                <span style={{fontSize:11,color:'var(--text-muted)'}}>{l.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {topGastos.length>0&&(
        <div style={{margin:'0 16px 10px'}}>
          <div className="card" style={{padding:'14px 16px 8px'}}>
            <div style={{fontSize:14,fontWeight:500,color:'var(--text)',marginBottom:10}}>Top gastos{mesFilter!==null?` — ${MESES[mesFilter]}`:''}</div>
            {topGastos.map((g,i)=>(
              <div key={g.id} style={{display:'flex',alignItems:'center',gap:10,padding:'7px 0',borderBottom:i<topGastos.length-1?'0.5px solid var(--divider)':'none'}}>
                <span style={{fontSize:12,fontWeight:500,color:'var(--text-muted)',width:16}}>{i+1}</span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:500,color:'var(--text)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{g.descripcion}</div>
                  <div style={{fontSize:11,color:'var(--text-muted)'}}>{g.fecha} · {g.personas?.nombre||'—'}</div>
                </div>
                <div style={{textAlign:'right',flexShrink:0}}>
                  <div style={{fontSize:13,fontWeight:500,color:g.tipo==='pago_mo'?'#A32D2D':'var(--text)'}}>{fmtUsd(g.monto_usd)}</div>
                  <div style={{fontSize:11,color:'var(--text-muted)'}}>${(g.monto_ars||0).toLocaleString('es-AR')}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{display:'flex',gap:8,padding:'4px 16px 12px'}}>
        <button onClick={shareWhatsApp} style={{flex:1,background:'#25D366',border:'none',borderRadius:13,padding:'13px 8px',fontSize:14,fontWeight:500,color:'#fff',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:6,fontFamily:'inherit'}}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1.5a6.5 6.5 0 100 13A6.5 6.5 0 008 1.5z" stroke="white" strokeWidth="1.3"/><path d="M5.5 8.5c.5 1 1.5 2 3 2.5 0-1 .5-2 1.5-2.5-1 0-2-.5-2.5-1.5-.5 1-1 1.5-2 1.5z" fill="white"/></svg>
          WhatsApp
        </button>
        <button onClick={exportPDF} disabled={exporting} style={{flex:1,background:'#E24B4A',border:'none',borderRadius:13,padding:'13px 8px',fontSize:14,fontWeight:500,color:'#fff',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:6,fontFamily:'inherit'}}>
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><rect x="2" y="1" width="9" height="12" rx="1.5" stroke="white" strokeWidth="1.3"/><path d="M5 1v3h4" stroke="white" strokeWidth="1.3" strokeLinejoin="round"/><path d="M4.5 7h6M4.5 9.5h4" stroke="white" strokeWidth="1.3" strokeLinecap="round"/></svg>
          {exporting?'Generando…':'PDF'}
        </button>
      </div>

      <BottomNav />
    </div>
  )
}
