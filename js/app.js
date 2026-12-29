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

// Lê a busca e os filtros, mostra o resultado e atualiza o status.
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

// Preenche os menus de plataforma (filtro e formulário), sem repetir.
function preencherPlataformas(itens) {
  const filtro = document.getElementById('filtro-plataforma');
  const menuForm = document.getElementById('form-plataforma');

  // Guarda a plataforma atualmente selecionada no filtro.
  const plataformaSelecionada = filtro.value;

  // Guarda a primeira opção de cada menu.
  const primeiraDoFiltro = filtro.firstElementChild;
  const primeiraDoForm = menuForm.firstElementChild;

  // Limpa os menus, deixando só a primeira opção.
  filtro.replaceChildren(primeiraDoFiltro);
  menuForm.replaceChildren(primeiraDoForm);

  // Monta a lista de plataformas sem repetir.
  const plataformas = new Set(itens.map(jogo => jogo.plataforma));

  // Cria uma opção em cada menu.
  for (const plataforma of plataformas) {
    const opcaoFiltro = document.createElement('option');
    opcaoFiltro.value = plataforma;
    opcaoFiltro.textContent = plataforma;
    filtro.appendChild(opcaoFiltro);

    const opcaoForm = document.createElement('option');
    opcaoForm.value = plataforma;
    opcaoForm.textContent = plataforma;
    menuForm.appendChild(opcaoForm);
  }

  // Adiciona a opção "Outra…" no final do menu do formulário.
  const opcaoOutra = document.createElement('option');
  opcaoOutra.value = '__outra__';
  opcaoOutra.textContent = 'Outra…';
  menuForm.appendChild(opcaoOutra);

  // Restaura a plataforma selecionada no filtro.
  filtro.value = plataformaSelecionada;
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
    const dialogo = document.getElementById('dialogo-jogo');
    const botaoAdicionar = document.getElementById('botao-adicionar');
    const botaoCancelar = document.getElementById('botao-cancelar');
    const formulario = document.getElementById('form-jogo');

    const menuPlataforma = document.getElementById('form-plataforma');
    const campoNovaPlataforma = document.getElementById('campo-nova-plataforma');
    const inputNovaPlataforma = formulario.elements.novaPlataforma;

    // Eventos dos filtros.
    campoBusca.addEventListener('input', atualizarLista);
    filtroPlataforma.addEventListener('change', atualizarLista);
    filtroTipo.addEventListener('change', atualizarLista);

    // Mostra ou esconde o campo para cadastrar outra plataforma.
    menuPlataforma.addEventListener('change', () => {
      const outraSelecionada = menuPlataforma.value === '__outra__';

      campoNovaPlataforma.hidden = !outraSelecionada;
      inputNovaPlataforma.required = outraSelecionada;
    });

    // Abre o formulário.
    botaoAdicionar.addEventListener('click', () => {
      dialogo.showModal();
    });

    // Fecha o formulário.
    botaoCancelar.addEventListener('click', () => {
      dialogo.close();
    });

    // Cadastra um novo jogo.
    formulario.addEventListener('submit', async (evento) => {
      evento.preventDefault();

      const titulo = formulario.elements.titulo.value.trim();
      const tituloAlternativo =
        formulario.elements.tituloAlternativo.value.trim() || null;

      const plataforma = menuPlataforma.value === '__outra__'
        ? inputNovaPlataforma.value.trim()
        : menuPlataforma.value.trim();

      const tipo = formulario.elements.tipo.value;
      const autenticidade = formulario.elements.autenticidade.value;
      const temCaixa = formulario.elements.temCaixa.checked;
      const testado = formulario.elements.testado.checked;
      const obs = formulario.elements.obs.value.trim() || null;

      // Segunda camada de validação (o HTML pode ser contornado).
      if (titulo === '' || plataforma === '') {
        return;
      }

      const novoId = todosOsItens.reduce(
        (maior, item) => Math.max(maior, item.id),
        0
      ) + 1;

      const novo = {
        id: novoId,
        titulo: titulo,
        tituloAlternativo: tituloAlternativo,
        plataforma: plataforma,
        tipo: tipo,
        edicao: null,
        temCaixa: temCaixa,
        autenticidade: autenticidade,
        testado: testado,
        regiao: null,
        obs: obs
      };

      try {
        await salvarItens(banco, [novo]);

        todosOsItens.push(novo);

        // Atualiza os menus com a nova plataforma, se necessário.
        preencherPlataformas(todosOsItens);

        atualizarLista();

        formulario.reset();

        // O reset não dispara o evento change.
        campoNovaPlataforma.hidden = true;
        inputNovaPlataforma.required = false;

        dialogo.close();

      } catch (erro) {
        console.error(erro.message);
        status.textContent = `Erro ao salvar o jogo: ${erro.message}`;
      }
    });

  } catch (erro) {
    console.error(erro.message);
    status.textContent = `Erro: ${erro.message}`;
  }
}

iniciar();