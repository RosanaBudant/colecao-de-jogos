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

const NOME_BANCO = 'colecao-de-jogos';
const VERSAO_BANCO = 1;

// Abre (ou cria) o banco IndexedDB e devolve a conexão.
function abrirBanco() {
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open(NOME_BANCO, VERSAO_BANCO);

    // Roda só quando o banco é criado ou a versão aumenta.
    pedido.onupgradeneeded = () => {
      const banco = pedido.result;
      banco.createObjectStore('itens', { keyPath: 'id' });
    };

    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

// Conta quantos itens existem no banco.
function contarItens(banco) {
  return new Promise((resolve, reject) => {
    const transacao = banco.transaction('itens', 'readonly');
    const store = transacao.objectStore('itens');
    const pedido = store.count();

    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

// Lê todos os itens armazenados no banco.
function lerTodosOsItens(banco) {
  return new Promise((resolve, reject) => {
    const transacao = banco.transaction('itens', 'readonly');
    const store = transacao.objectStore('itens');
    const pedido = store.getAll();

    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

// Salva vários itens de uma vez, numa única transação.
function salvarItens(banco, itens) {
  return new Promise((resolve, reject) => {
    const transacao = banco.transaction('itens', 'readwrite');
    const store = transacao.objectStore('itens');

    for (const item of itens) {
      store.put(item);
    }

    transacao.oncomplete = () => resolve();
    transacao.onerror = () => reject(transacao.error);
  });
}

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
    li.classList.add('jogo');

    const spanTitulo = document.createElement('span');
    spanTitulo.classList.add('titulo');
    spanTitulo.textContent = jogo.titulo;

    const spanPlataforma = document.createElement('span');
    spanPlataforma.classList.add('plataforma');
    spanPlataforma.textContent = jogo.plataforma;
    spanPlataforma.dataset.plataforma = jogo.plataforma;

    li.appendChild(spanTitulo);
    li.appendChild(spanPlataforma);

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

// Devolve os itens que batem com o texto (título ou título alternativo),
// com a plataforma e com a categoria escolhidas ('' = todas).
function buscar(texto, plataforma, tipo) {
  const termo = normalizar(texto);

  return todosOsItens.filter(jogo =>
    (
      normalizar(jogo.titulo).includes(termo) ||
      normalizar(jogo.tituloAlternativo || '').includes(termo)
    ) &&
    (plataforma === '' || jogo.plataforma === plataforma) &&
    (tipo === '' || jogo.tipo === tipo)
  );
}

// Lê a busca e o filtro, mostra o resultado e atualiza o status.
function atualizarLista() {
  const campoBusca = document.getElementById('busca');
  const filtroPlataforma = document.getElementById('filtro-plataforma');
  const filtroTipo = document.getElementById('filtro-tipo');
  const status = document.getElementById('status');

  const resultados = buscar(
    campoBusca.value,
    filtroPlataforma.value,
    filtroTipo.value
  );

  mostrarJogos(resultados);

  status.textContent = `${resultados.length} de ${todosOsItens.length} itens`;
}

// Preenche o menu com as plataformas da coleção, sem repetir.
function preencherPlataformas(itens) {
  const select = document.getElementById('filtro-plataforma');

  const plataformas = new Set(itens.map(jogo => jogo.plataforma));

  for (const plataforma of plataformas) {
    const opcao = document.createElement('option');
    opcao.value = plataforma;
    opcao.textContent = plataforma;
    select.appendChild(opcao);
  }
}

// Ponto de entrada do app.
async function iniciar() {
  const status = document.getElementById('status');

  try {
    const banco = await abrirBanco();

    const quantidade = await contarItens(banco);

    if (quantidade === 0) {
      const dados = await carregarJogos();
      await salvarItens(banco, dados.itens);
    }

    todosOsItens = await lerTodosOsItens(banco);

    preencherPlataformas(todosOsItens);
    mostrarJogos(todosOsItens);

    status.textContent = `${todosOsItens.length} itens na coleção.`;

    const campoBusca = document.getElementById('busca');
    const filtroPlataforma = document.getElementById('filtro-plataforma');
    const filtroTipo = document.getElementById('filtro-tipo');

    campoBusca.addEventListener('input', atualizarLista);
    filtroPlataforma.addEventListener('change', atualizarLista);
    filtroTipo.addEventListener('change', atualizarLista);

  } catch (erro) {
    console.error(erro.message);
    status.textContent = `Erro: ${erro.message}`;
  }
}

iniciar();