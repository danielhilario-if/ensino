import { QRCodeSVG } from 'qrcode.react'
import { useResultados } from '../api.js'

export default function Telao() {
  const { dados } = useResultados(2000)
  const endereco = window.location.origin
  const total = dados?.total ?? 0

  return (
    <main className="telao">
      <div className="telao-texto">
        <p className="eyebrow">Sua vez</p>
        <h1 className="mega">Pegue o celular</h1>
        <p className="apoio grande">Escaneie o QR code e responda. Leva menos de um minuto.</p>
        <div className="contador">
          <span className="contador-num">{total}</span>
          <span className="contador-rot">{total === 1 ? 'resposta' : 'respostas'}</span>
        </div>
      </div>
      <div className="qr-cartao">
        <QRCodeSVG value={endereco} size={420} bgColor="#F4F4F1" fgColor="#0E1116" level="M" />
        <p className="qr-url">{endereco.replace(/^https?:\/\//, '')}</p>
      </div>
    </main>
  )
}
