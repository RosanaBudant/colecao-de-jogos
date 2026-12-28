# 🎮 Coleção de Jogos

PWA para catalogar e pesquisar minha coleção de jogos físicos (PS4, PS3, PS2, PSP, Wii, 3DS, DS, N64, GBA, GBC e Game Boy), pensado para consulta rápida no celular, inclusive offline. O projeto também é um exercício de desenvolvimento web com foco em segurança.

> 🚧 **Em construção.** O app está sendo desenvolvido em etapas (veja o roteiro abaixo).

## O problema

Com mais de 200 jogos em 11 plataformas, é difícil lembrar o que já tenho na hora de comprar um jogo novo numa loja ou feira. A ideia é abrir o app, digitar algumas letras e saber na hora se o jogo já está na coleção.

## Roteiro

- [x] 1. Estrutura do projeto e repositório
- [x] 2. Dados da coleção em JSON (`data/jogos.json`)
- [ ] 3. Lista de jogos e busca instantânea
- [ ] 4. Filtros por plataforma e categoria
- [ ] 5. Cadastro e edição de jogos (IndexedDB)
- [ ] 6. PWA: funcionamento offline e instalação no celular
- [ ] 7. Segurança e publicação

## Tecnologias

- HTML, CSS e JavaScript puro (sem frameworks)
- IndexedDB para armazenamento local
- Service Worker + Web App Manifest (PWA)
- GitHub Pages para hospedagem

## Estrutura

```
colecao-de-jogos/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── app.js
└── data/
    └── jogos.json
```

## Modelo de dados

Cada item da coleção em `data/jogos.json` tem este formato:

```json
{
  "id": 1,
  "titulo": "A Patrulha Canina: Está com Tudo",
  "tituloAlternativo": null,
  "plataforma": "PS4",
  "tipo": "jogo",
  "edicao": null,
  "temCaixa": true,
  "autenticidade": "original",
  "testado": true,
  "regiao": null,
  "obs": null
}
```

| Campo | Descrição |
|---|---|
| `titulo` | Nome do jogo como aparece na capa |
| `tituloAlternativo` | Nome em português ou no idioma original, para facilitar a busca |
| `plataforma` | `PS4`, `PS3`, `PS2`, `PSP`, `Wii`, `3DS`, `DS`, `N64`, `GBA`, `GBC` ou `GB` |
| `tipo` | `jogo`, `filme`, `acessorio` ou `extra` |
| `edicao` | Edição especial (ex.: Limited Edition, Director's Cut) |
| `temCaixa` | `false` quando é só o disco ou cartucho |
| `autenticidade` | `original`, `paralelo` ou `suspeito` |
| `testado` | `false` para jogos recém-comprados ainda não testados |
| `regiao` | `JP`, `EU`, `BR` ou `null` (EUA/padrão) |
| `obs` | Observações livres |

## Segurança

Decisões de segurança do projeto serão documentadas aqui ao longo do desenvolvimento.

## Licença

[MIT](LICENSE)
