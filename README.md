# Widget

Placar e funções do YouTube para transmissão, rodando neste computador.

- **Painel** (`http://localhost:5180`): tudo numa tela só. Você lança pontos, faltas, tempos, período e relógio, acompanha o chat da live e muda a aparência.
- **Transmissão** (`http://localhost:5180/overlay`): placar, Like e comentário com **fundo transparente**, para usar como fonte **Web** no Prism Live Studio (sem chroma key).

## Rodar

```bash
npm install
npm run dev      # desenvolvimento: recarrega sozinho ao mudar o código
npm start        # versão final (monta e serve)
```

O terminal mostra os endereços, inclusive o da rede local (para abrir o painel em outro computador ou no celular).

## No Prism

1. Adicione uma fonte **Web**.
2. URL: `http://localhost:5180/overlay` (ou o endereço da rede, se o Prism estiver em outro computador).
3. Tamanho: **1920 × 1080**. A cena se ajusta à fonte mantendo a proporção.

Só o placar, o Like e o comentário aparecem; o resto fica transparente.

## Atalhos do painel

Fora dos campos de texto:

| Tecla | Ação |
| --- | --- |
| Espaço | iniciar/pausar o relógio |
| Q / W / E | +1 / +2 / +3 para a casa |
| I / O / P | +1 / +2 / +3 para o visitante |
| ⌘Z / Ctrl+Z | desfazer |

## YouTube

O chat usa a YouTube Data API. Cadastre uma ou mais chaves em **Chaves do YouTube**, no painel. Quando a cota diária de uma acaba, o Widget passa para a próxima.

## Dados

Tudo fica em `data/` (fora do git): o estado do jogo e da aparência (`state.json`), as chaves (`chaves.json`) e as imagens enviadas (`envios/`).
