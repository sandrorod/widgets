// Página da transmissão (/overlay): para a fonte "Web" do Prism. Fundo transparente; a cena de 1920×1080 se
// ajusta ao tamanho da janela mantendo a proporção.
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import Cena, { ALTURA, LARGURA } from './Cena'
import { useAgora, useSync } from '../shared/useSync'

function Overlay() {
  const { estado, desvio } = useSync()
  const agora = useAgora(desvio)
  const [escala, setEscala] = useState(1)
  useEffect(() => {
    const medir = () => setEscala(Math.min(window.innerWidth / LARGURA, window.innerHeight / ALTURA))
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [])
  // As vozes do navegador carregam depois da página
  useEffect(() => { window.speechSynthesis?.getVoices() }, [])
  if (!estado) return null
  return (
    <div style={{ width: LARGURA, height: ALTURA, transform: `scale(${escala})`, transformOrigin: 'top left' }}>
      <Cena e={estado} agora={agora} />
    </div>
  )
}

document.documentElement.style.background = 'transparent'
document.body.style.background = 'transparent'
createRoot(document.getElementById('root')!).render(<Overlay />)
