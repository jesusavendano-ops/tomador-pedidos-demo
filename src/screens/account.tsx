import { useEffect, useState } from 'react'
import { Bell, Check, CheckCircle2, Globe, Lock, Mail, MessageCircle, Phone, Smartphone, XCircle } from 'lucide-react'
import { SELLER, SUPPORT } from '../data'
import {
  Empty,
  Header,
  MenuRow,
  PinPad,
  Sheet,
} from '../components/ui'
import { useApp } from '../store'

/* ---------- Avisos ---------- */
export function NoticesScreen() {
  const { t, notices, markAllNoticesRead } = useApp()

  useEffect(() => {
    markAllNoticesRead()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="screen">
      <Header showBack title={t.notifications} />
      <main className="body">
        {notices.length === 0 ? (
          <Empty icon={<Bell size={28} />} title={t.noticesEmptyT}>
            {t.noticesEmptyB}
          </Empty>
        ) : (
          <ul className="list">
            {notices.map(n => (
              <li key={n.id} className="lrow static">
                <span
                  className={`n-ic ${
                    n.tone === 'ok' ? 'tone-ok' : n.tone === 'bad' ? 'tone-bad' : 'tone-info'
                  }`}
                >
                  {n.tone === 'ok' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                </span>
                <span className="lrow-tx">
                  <b>{n.text}</b>
                  <span>{n.at}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}

/* ---------- Ajustes limpios del vendedor (TP_PIN_07, TP_AJU_01) ---------- */
export function SettingsScreen() {
  const { t, lang, setLang, pin, setPin, showToast } = useApp()
  const [pinModal, setPinModal] = useState(false)
  const [pinStep, setPinStep] = useState<'current' | 'create' | 'repeat'>('current')
  const [tempPin, setTempPin] = useState('')
  const [languageOpen, setLanguageOpen] = useState(false)

  return (
    <div className="screen">
      <Header showBack title={t.settings} />
      <main className="body">
        <MenuRow
          icon={<Lock size={20} />}
          title={t.myPinTitle}
          sub={pin ? t.myPinSubSet : t.myPinSubUnset}
          onClick={() => {
            setPinStep(pin ? 'current' : 'create')
            setTempPin('')
            setPinModal(true)
          }}
        />
        <MenuRow
          icon={<Globe size={20} />}
          title={t.langTitle}
          sub={lang === 'es' ? 'Español' : '中文'}
          onClick={() => setLanguageOpen(true)}
        />

        <div className="lrow static">
          <span className="menu-ic">
            <Smartphone size={20} />
          </span>
          <span className="lrow-tx">
            <b>{t.phoneTitle}</b>
            <span>
              {SELLER.phone} · {t.phoneLockedNote}
            </span>
          </span>
        </div>

        <h2 className="label">{t.supportTitle}</h2>
        <div className="form-card">
          <MenuRow
            icon={<MessageCircle size={18} />}
            title="WhatsApp"
            sub={SUPPORT.whatsapp}
            right={<span />}
          />
          <MenuRow
            icon={<Phone size={18} />}
            title={t.supportPhoneLabel}
            sub={SUPPORT.phone}
            right={<span />}
          />
          <MenuRow
            icon={<Mail size={18} />}
            title={t.supportEmailLabel}
            sub={SUPPORT.email}
            right={<span />}
          />
        </div>

        <p className="note" style={{ marginTop: 8 }}>
          {SELLER.name} · {SELLER.distName} · {t.sellerAppFooter}
        </p>
      </main>

      {languageOpen && (
        <Sheet title={t.langTitle} onClose={() => setLanguageOpen(false)}>
          <ul className="list">
            {(['es', 'zh'] as const).map(language => (
              <li key={language}>
                <button
                  type="button"
                  className="lrow"
                  aria-pressed={lang === language}
                  onClick={() => { setLang(language); setLanguageOpen(false) }}
                >
                  <span className="lrow-tx" lang={language === 'zh' ? 'zh-Hans' : 'es'}>
                    <b>{language === 'es' ? 'Español' : '简体中文'}</b>
                  </span>
                  {lang === language && <Check size={20} aria-hidden />}
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
      {pinModal && (
        <Sheet title={t.myPinTitle} onClose={() => setPinModal(false)}>
          <PinPad
            mode={pinStep === 'current' ? 'verify' : pinStep}
            label={
              pinStep === 'current'
                ? t.currentPin
                : pinStep === 'create'
                  ? t.newPin
                  : t.repeatPin
            }
            expectedPin={pinStep === 'current' ? pin : pinStep === 'repeat' ? tempPin : null}
            onOk={entered => {
              if (pinStep === 'current') {
                setPinStep('create')
              } else if (pinStep === 'create') {
                setTempPin(entered)
                setPinStep('repeat')
              } else {
                setPin(entered)
                setPinModal(false)
                showToast(t.pinSaved)
              }
            }}
          />
        </Sheet>
      )}
    </div>
  )
}
