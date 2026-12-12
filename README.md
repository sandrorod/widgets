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

## No EasyPanel

1. Novo serviço **App** chamado `widget`, origem GitHub `sandrorod/widgets`, branch `main`, build pelo **Dockerfile**.
2. Variáveis de ambiente `PAINEL_SENHA` = a senha do painel e `PAINEL_USUARIO` = o usuário (opcional; sem ele, qualquer usuário serve). O painel abre uma tela de login com usuário e senha, que funciona também dentro do Estúdio ao Vivo.
3. Volume (Mount) em `/app/data`: guarda o placar, as chaves do YouTube e os logos enviados entre um deploy e outro.
4. Domínio apontando para a porta **3000**.

O painel fica em `https://SEU-DOMINIO/` (com senha) e a transmissão em `https://SEU-DOMINIO/overlay` (aberta, só para ver — é essa que vai no Prism).
