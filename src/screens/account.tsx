import { useEffect, useState } from 'react'
import { Bell, CheckCircle2, Globe, Lock, LogOut, Mail, MessageCircle, Phone, XCircle } from 'lucide-react'
import { SELLER, SUPPORT } from '../data'
import {
  Button,
  ConfirmModal,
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

/* ---------- Ajustes limpios del vendedor ---------- */
export function SettingsScreen() {
  const { t, lang, setLang, pin, setPin, setLinked, replace, showToast } = useApp()
  const [pinModal, setPinModal] = useState(false)
  const [pinStep, setPinStep] = useState<'new' | 'repeat'>('new')
  const [tempPin, setTempPin] = useState('')
  const [unlinkModal, setUnlinkModal] = useState(false)

  return (
    <div className="screen">
      <Header showBack title={t.settings} />
      <main className="body">
        <MenuRow
          icon={<Lock size={20} />}
          title={t.myPinTitle}
          sub={pin ? t.myPinSubSet : t.myPinSubUnset}
          onClick={() => {
            setPinStep('new')
            setTempPin('')
            setPinModal(true)
          }}
        />
        <MenuRow
          icon={<Globe size={20} />}
          title={t.langTitle}
          sub={lang === 'es' ? 'Español' : '中文'}
          onClick={() => setLang(lang === 'es' ? 'zh' : 'es')}
        />

        <h2 className="label">{t.supportTitle}</h2>
        <div className="form-card">
          <MenuRow
            icon={<MessageCircle size={18} />}
            title="WhatsApp"
            sub={SUPPORT.whatsapp}
            right={<span />}
          />
          <MenuRow icon={<Phone size={18} />} title="Teléfono" sub={SUPPORT.phone} right={<span />} />
          <MenuRow icon={<Mail size={18} />} title="Correo" sub={SUPPORT.email} right={<span />} />
        </div>

        <Button kind="danger" icon={<LogOut size={18} />} onClick={() => setUnlinkModal(true)}>
          {t.unlinkBtn}
        </Button>

        <p className="note" style={{ marginTop: 8 }}>
          {SELLER.name} · {SELLER.distName} · Mi Flux Vendedor
        </p>
      </main>

      {pinModal && (
        <Sheet title={t.myPinTitle} onClose={() => setPinModal(false)}>
          <PinPad
            label={pinStep === 'new' ? t.newPin : t.repeatPin}
            expectedPin={pinStep === 'repeat' ? tempPin : null}
            onOk={entered => {
              if (pinStep === 'new') {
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

      {unlinkModal && (
        <ConfirmModal
          title={t.unlinkTitle}
          body={t.unlinkSub}
          yes={t.unlinkBtn}
          no={t.cancel}
          onYes={() => {
            setUnlinkModal(false)
            setLinked(false)
            replace({ name: 'link' })
          }}
          onNo={() => setUnlinkModal(false)}
        />
      )}
    </div>
  )
}
