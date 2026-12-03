import { useState } from 'react'
import { Camera, CheckCircle2, ChevronRight, MapPin, Plus, Search, ShoppingCart, Store, X } from 'lucide-react'
import { priceFor, SELLER, type Commerce } from '../data'
import {
  Banner,
  Button,
  Header,
  Sheet,
  Steps,
  StoreStatusBadge,
} from '../components/ui'
import { useApp } from '../store'

const norm = (x: string) =>
  x
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

/* ---------- Elegir comercio ---------- */
export function StorePickerScreen({ fromCatalog = false }: { fromCatalog?: boolean }) {
  const {
    t,
    money,
    comercios,
    carts,
    activeCartIds,
    getProduct,
    demo,
    go,
    setActiveCommerceId,
    proposeExistingCommerce,
    updateCommerceGps,
    showToast,
  } = useApp()

  const [q, setQ] = useState('')
  const [proposeModal, setProposeModal] = useState<Commerce | null>(null)
  const [rejectedModal, setRejectedModal] = useState<Commerce | null>(null)
  const [gpsAskStore, setGpsAskStore] = useState<Commerce | null>(null)
  const [contactName, setContactName] = useState('')
  const [contactWa, setContactWa] = useState('')

  const query = norm(q.trim())
  const visible = comercios.filter(c => demo.proposeEnabled || c.estado === 'vinculado' || c.estado === 'por_validar')
  const matches =
    query.length >= 3
      ? visible.filter(c =>
          norm(`${c.nombre} ${c.codigoDist} ${c.ciudad}`).includes(query)
        )
      : []

  const nearby =
    demo.gpsAccuracyM <= 50
      ? visible
          .filter(c => typeof c.distanciaM === 'number' && c.estado !== 'rechazado' && c.estado !== 'retirado')
          .sort((a, b) => (a.distanciaM ?? 9999) - (b.distanciaM ?? 9999))
      : []

  const openCatalogFor = (c: Commerce) => {
    setActiveCommerceId(c.id)
    go({ name: 'catalog', commerceId: c.id })
  }

  const handlePick = (c: Commerce) => {
    if (c.estado === 'vinculado' || c.estado === 'propuesto' || c.estado === 'por_validar') {
      if (
        demo.gpsAccuracyM <= 50 &&
        typeof c.gpsAccuracyM === 'number' &&
        demo.gpsAccuracyM < c.gpsAccuracyM
      ) {
        setGpsAskStore(c)
        return
      }
      openCatalogFor(c)
      return
    }
    if (c.estado === 'rechazado') {
      setRejectedModal(c)
      return
    }
    if (c.estado === 'retirado') {
      showToast(t.retiredStoreToast(SELLER.distName))
      return
    }
    setContactName(c.contacto)
    setContactWa(c.wa)
    setProposeModal(c)
  }

  const storeMeta = (c: Commerce) =>
    [c.codigoDist, c.ciudad].filter(Boolean).join(' · ')

  return (
    <div className="screen">
      <Header showBack={fromCatalog} title={t.navOrder} />
      <main className="body">
        <div>
          <h1 className="q">{t.pickStoreTitle}</h1>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 2 }}>
            {t.pickStoreSub}
          </p>
        </div>

        <label className="search">
          <Search size={18} aria-hidden />
          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder={t.pickStorePh}
            aria-label={t.pickStorePh}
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
        </label>

        {query ? (
          query.length < 3 ? (
            <p className="note" style={{ textAlign: 'left' }}>
              {t.keepTyping}
            </p>
          ) : matches.length > 0 ? (
            <ul className="list">
              {matches.map(c => (
                <li key={c.id}>
                  <button type="button" className="lrow" onClick={() => handlePick(c)}>
                    <span className="menu-ic">
                      <Store size={18} />
                    </span>
                    <span className="lrow-tx">
                      <b>{c.nombre}</b>
                      <span>{storeMeta(c)}</span>
                    </span>
                    <StoreStatusBadge estado={c.estado} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="note" style={{ textAlign: 'left' }}>
              {t.noStoreResults}
            </p>
          )
        ) : (
          <>
            {activeCartIds.length > 0 && (
              <>
                <h2 className="label">{t.openCartsTitle}</h2>
                <ul className="list">
                  {activeCartIds.map(cid => {
                    const c = comercios.find(x => x.id === cid)
                    if (!c) return null
                    const inLines = (carts[cid] ?? []).filter(l => !getProduct(l.productId).out)
                    const total = inLines.reduce(
                      (s, l) => s + priceFor(getProduct(l.productId), l.qty).total,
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
                              {t.productsCount(String(inLines.length))} · {money(total)}
                            </span>
                          </span>
                          {c.estado === 'rechazado' || c.estado === 'retirado' ? (
                            <StoreStatusBadge estado={c.estado} />
                          ) : (
                            <span className="badge tone-info">{t.seeCart}</span>
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}

            {nearby.length > 0 && (
              <>
                <h2 className="label">{t.nearbyTitle}</h2>
                <ul className="list">
                  {nearby.map(c => (
                    <li key={c.id}>
                      <button type="button" className="lrow" onClick={() => handlePick(c)}>
                        <span className="menu-ic">
                          <MapPin size={18} />
                        </span>
                        <span className="lrow-tx">
                          <b>{c.nombre}</b>
                          <span>
                            {[c.codigoDist, t.nearbyDist(String(c.distanciaM)), c.ciudad]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </span>
                        <StoreStatusBadge estado={c.estado} />
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </main>

      {demo.proposeEnabled && (
        <footer className="foot store-new-foot">
          <button type="button" className="new-store-cta" onClick={() => go({ name: 'newStore' })}>
            <span className="new-store-cta-ic" aria-hidden>
              <Plus size={20} strokeWidth={2.5} />
            </span>
            <span className="new-store-cta-tx">
              <b>{t.proposeNewTitle}</b>
              <span>{t.proposeNewSub}</span>
            </span>
            <ChevronRight size={18} className="new-store-cta-arr" aria-hidden />
          </button>
        </footer>
      )}

      {gpsAskStore && (
        <Sheet title={t.gpsAskTitle} onClose={() => {
          const target = gpsAskStore
          setGpsAskStore(null)
          openCatalogFor(target)
        }}>
          <p className="muted" style={{ fontSize: 14 }}>
            {t.gpsAskBody(gpsAskStore.nombre)}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Button
              onClick={() => {
                const target = gpsAskStore
                updateCommerceGps(target.id, demo.gpsAccuracyM)
                setGpsAskStore(null)
                showToast(t.gpsSaved)
                openCatalogFor(target)
              }}
            >
              {t.gpsAskYes}
            </Button>
            <Button
              kind="ghost"
              onClick={() => {
                const target = gpsAskStore
                setGpsAskStore(null)
                openCatalogFor(target)
              }}
            >
              {t.gpsAskNo}
            </Button>
          </div>
        </Sheet>
      )}

      {proposeModal && (
        <Sheet title={t.proposeSheetTitle(SELLER.distName)} onClose={() => setProposeModal(null)}>
          <p className="muted" style={{ fontSize: 14 }}>
            {t.proposeSheetBody(proposeModal.nombre, SELLER.distName, demo.autoApprove)}
          </p>
          {!proposeModal.contacto && (
            <>
              <label className="field">
                <span>{t.buyerNameLabel}</span>
                <input
                  value={contactName}
                  onChange={e => setContactName(e.target.value)}
                  placeholder={t.buyerNamePh}
                />
              </label>
              <label className="field">
                <span>{t.whatsappLabel}</span>
                <input
                  inputMode="tel"
                  value={contactWa}
                  onChange={e => setContactWa(e.target.value)}
                  placeholder="+507 6000-0000"
                />
              </label>
            </>
          )}
          <Button
            onClick={() => {
              if (!proposeModal.contacto && (!contactName.trim() || !contactWa.trim())) {
                showToast(t.missingProposeContact)
                return
              }
              const updated = proposeExistingCommerce(
                proposeModal.id,
                contactName.trim(),
                contactWa.trim()
              )
              setActiveCommerceId(updated.id)
              setProposeModal(null)
              go({ name: 'catalog', commerceId: updated.id })
              showToast(
                updated.estado === 'vinculado'
                  ? t.proposeAutoApprovedToast(updated.nombre)
                  : t.proposedToast(SELLER.distName)
              )
            }}
          >
            {t.proposeAndOpenCatalog}
          </Button>
        </Sheet>
      )}

      {rejectedModal && (
        <Sheet title={rejectedModal.nombre} onClose={() => setRejectedModal(null)}>
          <Banner tone="bad" title={t.rejectedBannerT}>
            {t.rejectedBannerB(SELLER.distName, rejectedModal.motivo || t.noReasonSpecified)}
          </Banner>
          <Button onClick={() => setRejectedModal(null)}>{t.understood}</Button>
        </Sheet>
      )}
    </div>
  )
}

/* ---------- Dar de alta nuevo comercio (TP_ALT_03, TP_ALT_04, TP_ALT_07) ---------- */
export function NewStoreScreen() {
  const {
    t,
    comercios,
    demo,
    go,
    back,
    replace,
    createNewCommerce,
    proposeExistingCommerce,
    setActiveCommerceId,
    showToast,
  } = useApp()
  const [step, setStep] = useState<0 | 1 | 2>(0)
  const [ruc, setRuc] = useState('')
  const [dv, setDv] = useState('')
  const [match, setMatch] = useState<Commerce | null>(null)
  const [isBranch, setIsBranch] = useState(false)
  const [proposeContact, setProposeContact] = useState(false)
  const [pName, setPName] = useState('')
  const [pWa, setPWa] = useState('')
  const [nombre, setNombre] = useState('')
  const [razon, setRazon] = useState('')
  const [tipoIdx, setTipoIdx] = useState(0)
  const [dir, setDir] = useState('')
  const [ciudad, setCiudad] = useState('Panamá')
  const [contacto, setContacto] = useState('')
  const [wa, setWa] = useState('')
  const [foto, setFoto] = useState(false)
  const [errs, setErrs] = useState<Record<string, string>>({})

  const clearErr = (k: string) =>
    setErrs(prev => {
      if (!prev[k]) return prev
      const next = { ...prev }
      delete next[k]
      return next
    })

  const checkRuc = () => {
    const nextErrs: Record<string, string> = {}
    if (!ruc.trim()) nextErrs.ruc = t.errRuc
    if (!dv.trim()) nextErrs.dv = t.errDv
    if (Object.keys(nextErrs).length > 0) {
      setErrs(nextErrs)
      return
    }
    const found = comercios.find(c => c.ruc === ruc.trim() && c.dv === dv.trim())
    if (found) {
      setMatch(found)
    } else {
      setMatch(null)
      setStep(1)
    }
  }

  return (
    <div className="screen">
      <Header
        showBack
        onBack={() => (step > 0 ? setStep((step - 1) as 0 | 1) : back())}
        title={t.newStoreTitle}
      />
      <main className="body">
        <Steps labels={[t.stepRuc, t.stepData, t.stepPhoto]} current={step} />

        {step === 0 && (
          <section className="form-card">
            <h3>{t.rucTitle}</h3>
            <p className="muted" style={{ fontSize: 13.5 }}>
              {t.rucSub}
            </p>
            <div className="field-row2">
              <label className={`field${errs.ruc ? ' has-err' : ''}`}>
                <span>{t.rucLabel}</span>
                <input
                  value={ruc}
                  onChange={e => {
                    setRuc(e.target.value)
                    clearErr('ruc')
                  }}
                  placeholder={t.rucPh}
                />
                {errs.ruc && <span className="field-err">{errs.ruc}</span>}
              </label>
              <label className={`field${errs.dv ? ' has-err' : ''}`}>
                <span>{t.dvLabel}</span>
                <input
                  value={dv}
                  onChange={e => {
                    setDv(e.target.value)
                    clearErr('dv')
                  }}
                  placeholder="51"
                />
                {errs.dv && <span className="field-err">{errs.dv}</span>}
              </label>
            </div>
            <Button onClick={checkRuc}>{t.verifyRuc}</Button>
          </section>
        )}

        {step === 0 && match && (
          <section className="form-card">
            <Banner tone="info" title={t.alreadyInFlux}>
              {t.alreadyInFluxSub}
            </Banner>
            <div className="lrow static">
              <span className="menu-ic">
                <Store size={18} />
              </span>
              <span className="lrow-tx">
                <b>{match.nombre}</b>
                <span>{[match.codigoDist, match.ciudad].filter(Boolean).join(' · ')}</span>
              </span>
              <StoreStatusBadge estado={match.estado} />
            </div>
            {match.estado === 'rechazado' ? (
              <Banner tone="bad" title={t.rejectedBannerT}>
                {t.rejectedBannerB(SELLER.distName, match.motivo || t.noReasonSpecified)}
              </Banner>
            ) : match.estado === 'retirado' ? (
              <Banner tone="bad" title={t.retiredBannerT}>
                {t.retiredBannerB(SELLER.distName, match.motivo)}
              </Banner>
            ) : match.estado === 'libre' ? (
              <>
                {proposeContact && !match.contacto && (
                  <>
                    <label className="field">
                      <span>{t.buyerNameLabel}</span>
                      <input
                        value={pName}
                        onChange={e => setPName(e.target.value)}
                        placeholder={t.buyerNamePh}
                      />
                    </label>
                    <label className="field">
                      <span>{t.whatsappLabel}</span>
                      <input
                        inputMode="tel"
                        value={pWa}
                        onChange={e => setPWa(e.target.value)}
                        placeholder="+507 6000-0000"
                      />
                    </label>
                  </>
                )}
                <Button
                  onClick={() => {
                    if (!match.contacto && !proposeContact) {
                      setProposeContact(true)
                      return
                    }
                    if (!match.contacto && (!pName.trim() || !pWa.trim())) {
                      showToast(t.missingProposeContact)
                      return
                    }
                    const updated = proposeExistingCommerce(match.id, pName.trim(), pWa.trim())
                    setActiveCommerceId(updated.id)
                    showToast(
                      updated.estado === 'vinculado'
                        ? t.proposeAutoApprovedToast(updated.nombre)
                        : t.proposedToast(SELLER.distName)
                    )
                    replace({ name: 'catalog', commerceId: updated.id })
                  }}
                >
                  {demo.autoApprove ? t.useThisStore : t.proposeThisStore}
                </Button>
              </>
            ) : (
              <Button
                onClick={() => {
                  setActiveCommerceId(match.id)
                  replace({ name: 'catalog', commerceId: match.id })
                }}
              >
                {t.useThisStore}
              </Button>
            )}
            <Button
              kind="ghost"
              onClick={() => {
                setMatch(null)
                setIsBranch(true)
                setStep(1)
              }}
            >
              {t.otherBranch}
            </Button>
          </section>
        )}

        {step === 1 && (
          <section className="form-card">
            <Banner tone={isBranch ? 'info' : 'ok'}>
              {isBranch ? t.otherBranchNotice : t.noRucMatch}
            </Banner>
            <h3>{t.dataTitle}</h3>
            <label className={`field${errs.nombre ? ' has-err' : ''}`}>
              <span>{t.signNameLabel}</span>
              <input
                value={nombre}
                onChange={e => {
                  setNombre(e.target.value)
                  clearErr('nombre')
                }}
                placeholder={t.signNamePh}
              />
              {errs.nombre && <span className="field-err">{errs.nombre}</span>}
            </label>
            <label className="field">
              <span>{t.legalNameLabel}</span>
              <input value={razon} onChange={e => setRazon(e.target.value)} />
            </label>
            <label className="field">
              <span>{t.bizTypeLabel}</span>
              <select value={tipoIdx} onChange={e => setTipoIdx(Number(e.target.value))}>
                {t.bizTypes.map((label, idx) => (
                  <option key={idx} value={idx}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{t.addressLabel}</span>
              <input value={dir} onChange={e => setDir(e.target.value)} />
            </label>
            <label className="field">
              <span>{t.cityLabel}</span>
              <input value={ciudad} onChange={e => setCiudad(e.target.value)} />
            </label>
            <label className={`field${errs.contacto ? ' has-err' : ''}`}>
              <span>{t.buyerNameLabel}</span>
              <input
                value={contacto}
                onChange={e => {
                  setContacto(e.target.value)
                  clearErr('contacto')
                }}
                placeholder={t.buyerNamePh2}
              />
              {errs.contacto && <span className="field-err">{errs.contacto}</span>}
            </label>
            <label className={`field${errs.wa ? ' has-err' : ''}`}>
              <span>{t.whatsappLabel}</span>
              <input
                inputMode="tel"
                value={wa}
                onChange={e => {
                  setWa(e.target.value)
                  clearErr('wa')
                }}
                placeholder="+507 6000-0000"
              />
              {errs.wa && <span className="field-err">{errs.wa}</span>}
            </label>
            <Button
              onClick={() => {
                const nextErrs: Record<string, string> = {}
                if (!nombre.trim()) nextErrs.nombre = t.errSignName
                if (!contacto.trim()) nextErrs.contacto = t.errBuyerName
                if (!wa.trim()) nextErrs.wa = t.errWhatsapp
                if (Object.keys(nextErrs).length > 0) {
                  setErrs(nextErrs)
                  return
                }
                setStep(2)
              }}
            >
              {t.continueToPhoto}
            </Button>
          </section>
        )}

        {step === 2 && (
          <section className="form-card">
            <h3>{t.photoTitle}</h3>
            <Banner tone="info" icon={<MapPin size={18} />}>
              {t.gpsCaptured}
            </Banner>
            {foto ? (
              <Banner tone="ok" icon={<CheckCircle2 size={18} />}>
                {t.photoTaken}
              </Banner>
            ) : (
              <Button kind="sec" icon={<Camera size={18} />} onClick={() => setFoto(true)}>
                {t.takePhotoBtn}
              </Button>
            )}
            <Button
              onClick={() => {
                const created = createNewCommerce({
                  nombre: nombre.trim(),
                  ruc: ruc.trim(),
                  dv: dv.trim(),
                  ciudad: ciudad.trim(),
                  contacto: contacto.trim(),
                  wa: wa.trim(),
                  foto,
                  isBranch,
                })
                showToast(t.storeSentToFlux)
                go({ name: 'catalog', commerceId: created.id })
              }}
            >
              {t.submitNewStore}
            </Button>
          </section>
        )}
      </main>
    </div>
  )
}

/* ---------- Corregir comercio ---------- */
export function ReportStoreScreen({ commerceId }: { commerceId: string }) {
  const { t, commerceById, addCorrection, corrections, back, showToast } = useApp()
  const c = commerceById(commerceId)
  const [tipo, setTipo] = useState('')
  const [txt, setTxt] = useState('')
  const tipos = t.reportTypes
  const prev = corrections.filter(x => x.commerceId === commerceId)

  if (!c) return null
  return (
    <div className="screen">
      <Header showBack title={t.reportTitle} />
      <main className="body">
        <p className="muted" style={{ fontSize: 14 }}>
          {t.reportSub(c.nombre)}
        </p>

        <h2 className="label">{t.reportWhat}</h2>
        <div className="chips-grid">
          {tipos.map(x => (
            <button
              type="button"
              key={x}
              className={tipo === x ? 'on' : ''}
              onClick={() => setTipo(x)}
            >
              {x}
            </button>
          ))}
        </div>

        <label className="field">
          <span>{t.reportDesc}</span>
          <textarea
            value={txt}
            onChange={e => setTxt(e.target.value)}
            placeholder={t.reportDescPh}
          />
        </label>

        <Button
          onClick={() => {
            if (!tipo || !txt.trim()) {
              showToast(t.reportMissing)
              return
            }
            addCorrection(c.id, tipo, txt.trim())
            showToast(t.reportSent)
            back()
          }}
        >
          {t.reportSend}
        </Button>

        {prev.length > 0 && (
          <>
            <h2 className="label">{t.reportsSentTitle}</h2>
            <ul className="list">
              {prev.map(x => (
                <li key={x.id} className="lrow static">
                  <span className="lrow-tx">
                    <b>{x.tipo}</b>
                    <span>
                      {x.txt} · {x.at}
                    </span>
                  </span>
                  <span className="badge tone-info">{t.reportStatusOpen}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  )
}
