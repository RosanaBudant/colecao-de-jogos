# 🎮 Coleção de Jogos

PWA para catalogar e pesquisar minha coleção de jogos físicos (PS4, PS3, PS2, PSP, Wii, 3DS, DS, N64, GBA, GBC e Game Boy), pensado para consulta rápida no celular, inclusive offline. O projeto também é um exercício de desenvolvimento web com foco em segurança.

🔗 **Acesse:** https://rosanabudant.github.io/colecao-de-jogos/

> 🚧 Em desenvolvimento. Já funciona: lista da coleção, busca instantânea, filtros por plataforma e categoria, cadastro e edição, modo offline, instalação no celular e exportação de backup.

## O problema

Com mais de 200 jogos em 11 plataformas, é difícil lembrar o que já tenho na hora de comprar um jogo novo numa loja ou feira. A ideia é abrir o app, digitar algumas letras e saber na hora se o jogo já está na coleção.

## Roteiro

- [x] 1. Estrutura do projeto e repositório
- [x] 2. Dados da coleção em JSON (`data/jogos.json`)
- [x] 3. Lista de jogos e busca instantânea (sem diferenciar maiúsculas e acentos, também por título em português)
- [x] 4. Filtros por plataforma e categoria
- [x] 5. Cadastro, edição e exclusão de jogos (IndexedDB)
- [x] 6. PWA: funcionamento offline e instalação no celular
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
├── manifest.webmanifest
├── sw.js
├── css/
│   └── style.css
├── icons/              # ícones do app em vários tamanhos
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

Decisões tomadas até agora:

- **Prevenção de XSS:** todo conteúdo é inserido na página com `textContent`, nunca com `innerHTML`. Assim, um título com código malicioso é exibido como texto puro, sem ser executado.
- **Sem backend:** o app é um site estático. Não há servidor, banco de dados nem credenciais expostas para serem atacadas.
- **HTTPS:** a hospedagem no GitHub Pages força HTTPS, protegendo os dados em trânsito.
- **Tratamento de erros:** falhas ao carregar os dados são capturadas e exibidas de forma controlada, sem quebrar a página.
- **Isolamento dos dados:** os jogos cadastrados ficam no IndexedDB do navegador de cada usuário. Quem acessar o site vê apenas a semente pública (a lista de jogos, sem dados pessoais) e o que cadastrar fica só no próprio aparelho.
- **Validação em camadas:** os campos do formulário são validados no HTML (`required`, `maxlength`) e novamente no JavaScript (`trim()`, verificação de campos vazios), já que a validação do HTML pode ser contornada.
- **Disponibilidade e backup:** como os dados ficam só no navegador, limpar os dados do site apaga os cadastros. Por isso o app permite exportar a coleção inteira para um arquivo JSON, que pode ser guardado fora do aparelho.
- **Ações destrutivas com confirmação:** apagar um jogo exige confirmação explícita, mostrando qual item será removido, para evitar exclusões acidentais.
- **Service worker restrito a HTTPS:** o modo offline usa um service worker, que intercepta os pedidos do app. Por isso os navegadores só o permitem em HTTPS (garantido pelo GitHub Pages), evitando que um atacante na rede instale um service worker malicioso.
- **Cache versionado:** os arquivos offline ficam num cache com versão (`colecao-v1`, `colecao-v2`…). Ao publicar uma versão nova, o cache antigo é apagado, evitando servir código desatualizado. O navegador só instala um service worker novo quando o `sw.js` muda, por isso a versão do cache é trocada a cada publicação.

## Licença

[MIT](LICENSE)
