# Testes locais do TULPA RPG

Testes no navegador sem Node, Playwright nem build: Python 3.12 (só a biblioteca padrão) controlando o Microsoft Edge sem janela.

O site é servido localmente com um **Supabase falso em memória** (`fake_supabase.js`) no lugar da biblioteca real. O Edge é aberto sem resolver hosts externos, então a produção nunca é tocada.

## Como rodar

Da raiz do repositório:

```powershell
python tests/validar.py
```

| Script | O que cobre |
|---|---|
| `validar.py` | Rodar antes de todo commit. Sintaxe de todos os `js/*.js`, arquivos referenciados no `index.html`, telas em 1440×900 e 390×844 como Mestre e jogador, erros de console, estouro horizontal, barra lateral, ajuda `?`, Modo Intervalo, mudo e rajadas de tempo real. |
| `onda2.py` | Uma aba dona do áudio, música por arquivos (envio, playlist, sincronização, cache) e aviso de mão levantada. Leva alguns minutos. `--so abas\|musica\|mao\|visual` roda uma parte. |
| `profundo.py` | Aba em segundo plano (simulada), rede lenta, barra lateral lembrada e larguras intermediárias. |
| `teclado.py` | Ajuda `?` só pelo teclado e com o mouse. |
| `contraste.py` | Contraste dos elementos de ajuda, Intervalo e navegação em todas as estéticas. A medição aproxima degradês e ignora imagens de fundo: confira visualmente o que ela apontar. Em 28/11/2026 aponta 6 itens (Cybercore, Cyberpunk, Seapunk e Webcore) e por isso sai com erro. |

`tulpa_cdp.py` é a base comum (servidor local e controle do Edge).

`validar.py --capturas` salva todas as capturas de tela; `--so NOME` roda um roteiro.

Capturas e áudios gerados vão para `tests/_saida/`, que fica fora do git.

## Variáveis de ambiente (opcionais)

| Variável | Uso | Padrão |
|---|---|---|
| `TULPA_REPO` | pasta do site a testar | a pasta acima de `tests/` |
| `TULPA_SAIDA` | onde gravar capturas e áudios | `tests/_saida/` |
| `TULPA_EDGE` | caminho do `msedge.exe` | instalação padrão do Windows |

## O que estes testes não cobrem

Supabase real e suas políticas (RLS), vários aparelhos, call e eco de verdade, captura de tela real, som ouvido, celular físico, iOS, Firefox e partidas do Arcade. Esses continuam sendo testes manuais (Seção 4 do `CLAUDE.md`).

## Ao mudar o site

- Tela ou fluxo novo: acrescente a verificação no script correspondente.
- Se o site passar a usar uma operação do Supabase que o falso não imita, acrescente-a em `fake_supabase.js`.
- Os dados do falso são inventados. Nunca copie para cá dados, chaves ou e-mails reais.
