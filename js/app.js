// Coleção de Jogos — lógica principal do app
//
// Roteiro (cada etapa a gente constrói junto):
//   3. Carregar data/jogos.json, mostrar a lista e fazer a busca instantânea
//   4. Filtros por plataforma e categoria
//   5. Cadastrar e editar jogos, guardando no IndexedDB
//   6. PWA: funcionar offline e instalar no celular
//   7. Segurança: CSP, renderização com textContent, backup/exportação

'use strict';

let todosOsItens = [];

// Busca a coleção no arquivo JSON.
// Lança um erro se o arquivo não puder ser carregado.
async function carregarJogos() {
  const resposta = await fetch('data/jogos.json');

  if (!resposta.ok) {
    throw new Error(`Erro ao carregar os jogos (status ${resposta.status})`);
  }

  const jogos = await resposta.json();
  return jogos;
}

// Mostra cada jogo como um item da lista na página.
// Usa textContent (e não innerHTML) para evitar XSS.
function mostrarJogos(itens) {
  const lista = document.getElementById('lista-jogos');
  lista.replaceChildren();

  for (const jogo of itens) {
    const li = document.createElement('li');
    li.textContent = `${jogo.titulo} - ${jogo.plataforma}`;
    lista.appendChild(li);
  }
}

// Deixa o texto minúsculo e sem acentos, para comparar na busca.
function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Devolve os itens cujo título (ou título alternativo) contém o texto digitado.
function buscar(texto) {
  const termo = normalizar(texto);

  return todosOsItens.filter(jogo =>
  normalizar(jogo.titulo).includes(termo) ||
  normalizar(jogo.tituloAlternativo || '').includes(termo)
);
}

// Ponto de entrada do app.
async function iniciar() {
  const status = document.getElementById('status');
  try {
    const dados = await carregarJogos();
    todosOsItens = dados.itens;
    mostrarJogos(todosOsItens);
    status.textContent = `${todosOsItens.length} itens na coleção.`;

    const campoBusca = document.getElementById('busca');
    campoBusca.addEventListener('input', function () {
      const resultados = buscar(campoBusca.value);
      mostrarJogos(resultados);
      status.textContent = `${resultados.length} de ${todosOsItens.length} itens`;
    });
  } catch (erro) {
    console.error(erro.message);
    status.textContent = `Erro: ${erro.message}`;
  }
}

iniciar();