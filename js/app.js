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
let idEmEdicao = null;   // null = cadastrando; um número = editando aquele id

const NOME_BANCO = 'colecao-de-jogos';
const VERSAO_BANCO = 1;

// ===== Banco de dados (IndexedDB) =====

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
// Usa put(): cria se o id não existe, substitui se já existe.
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

// Apaga um item do banco pelo id.
function apagarItem(banco, id) {
  return new Promise((resolve, reject) => {
    const transacao = banco.transaction('itens', 'readwrite');
    const store = transacao.objectStore('itens');

    store.delete(id);

    transacao.oncomplete = () => resolve();
    transacao.onerror = () => reject(transacao.error);
  });
}

// Busca a coleção no arquivo JSON (a semente do banco).
// Lança um erro se o arquivo não puder ser carregado.
async function carregarJogos() {
  const resposta = await fetch('data/jogos.json');

  if (!resposta.ok) {
    throw new Error(`Erro ao carregar os jogos (status ${resposta.status})`);
  }

  const jogos = await resposta.json();
  return jogos;
}

// ===== Lista, busca e filtros =====

// Mostra cada jogo como um item da lista na página.
// Usa textContent (e não innerHTML) para evitar XSS.
function mostrarJogos(itens) {
  const lista = document.getElementById('lista-jogos');
  lista.replaceChildren();

  for (const jogo of itens) {
    const li = document.createElement('li');
    li.classList.add('jogo');
    li.dataset.id = jogo.id;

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

// ===== Formulário de cadastro e edição =====

// Esconde o campo "Nova plataforma" e tira a obrigatoriedade dele.
function esconderNovaPlataforma() {
  const campo = document.getElementById('campo-nova-plataforma');
  const input = document.getElementById('form-jogo').elements.novaPlataforma;

  campo.hidden = true;
  input.required = false;
}

// Coloca os dados de um jogo nos campos do formulário.
function preencherFormulario(jogo) {
  const campos = document.getElementById('form-jogo').elements;

  campos.titulo.value = jogo.titulo;
  campos.tituloAlternativo.value = jogo.tituloAlternativo || '';
  campos.plataforma.value = jogo.plataforma;
  campos.tipo.value = jogo.tipo;
  campos.autenticidade.value = jogo.autenticidade;
  campos.temCaixa.checked = jogo.temCaixa;
  campos.testado.checked = jogo.testado;
  campos.obs.value = jogo.obs || '';
}

// Lê, limpa e valida os campos do formulário.
// Devolve um objeto com os campos, ou null se estiver inválido.
function lerFormulario() {
  const campos = document.getElementById('form-jogo').elements;

  const titulo = campos.titulo.value.trim();
  const tituloAlternativo = campos.tituloAlternativo.value.trim() || null;

  const plataforma = campos.plataforma.value === '__outra__'
    ? campos.novaPlataforma.value.trim()
    : campos.plataforma.value;

  // Segunda camada de validação (o HTML pode ser contornado).
  if (titulo === '' || plataforma === '') {
    return null;
  }

  return {
    titulo,
    tituloAlternativo,
    plataforma,
    tipo: campos.tipo.value,
    temCaixa: campos.temCaixa.checked,
    autenticidade: campos.autenticidade.value,
    testado: campos.testado.checked,
    obs: campos.obs.value.trim() || null
  };
}

// Monta o item que vai para o banco, no modo cadastro ou edição.
function montarItem(camposDoForm) {
  if (idEmEdicao === null) {
    // Cadastro: id novo; campos que o formulário não tem começam como null.
    const novoId = todosOsItens.reduce(
      (maior, item) => Math.max(maior, item.id),
      0
    ) + 1;

    return { id: novoId, edicao: null, regiao: null, ...camposDoForm };
  }

  // Edição: mantém tudo do jogo antigo e sobrescreve com o formulário.
  const antigo = todosOsItens.find(item => item.id === idEmEdicao);
  return { ...antigo, ...camposDoForm };
}

// Abre o diálogo: sem jogo = cadastro; com jogo = edição.
function abrirDialogo(jogo = null) {
  const dialogo = document.getElementById('dialogo-jogo');
  const tituloDialogo = document.getElementById('titulo-dialogo');
  const botaoApagar = document.getElementById('botao-apagar');
  const formulario = document.getElementById('form-jogo');

  formulario.reset();
  esconderNovaPlataforma();

  if (jogo === null) {
    idEmEdicao = null;
    tituloDialogo.textContent = 'Adicionar jogo';
    botaoApagar.hidden = true;
  } else {
    idEmEdicao = jogo.id;
    preencherFormulario(jogo);
    tituloDialogo.textContent = 'Editar jogo';
    botaoApagar.hidden = false;
  }

  dialogo.showModal();
}

// Registra o Service Worker para permitir o funcionamento offline.
async function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  try {
    await navigator.serviceWorker.register('sw.js');
  } catch (erro) {
    console.error('Erro ao registrar Service Worker:', erro);
  }
}

// ===== Inicialização =====

// Ponto de entrada do app: carrega os dados e liga os eventos.
async function iniciar() {
  registrarServiceWorker();
  const status = document.getElementById('status');

  try {
    const banco = await abrirBanco();

    // Na primeira vez, o banco está vazio: usa o JSON como semente.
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
    const lista = document.getElementById('lista-jogos');
    const dialogo = document.getElementById('dialogo-jogo');
    const botaoAdicionar = document.getElementById('botao-adicionar');
    const botaoCancelar = document.getElementById('botao-cancelar');
    const botaoApagar = document.getElementById('botao-apagar');
    const formulario = document.getElementById('form-jogo');
    const menuPlataforma = document.getElementById('form-plataforma');

    // Eventos dos filtros.
    campoBusca.addEventListener('input', atualizarLista);
    filtroPlataforma.addEventListener('change', atualizarLista);
    filtroTipo.addEventListener('change', atualizarLista);

    // Mostra ou esconde o campo para cadastrar outra plataforma.
    menuPlataforma.addEventListener('change', () => {
      const outraSelecionada = menuPlataforma.value === '__outra__';
      const campo = document.getElementById('campo-nova-plataforma');

      campo.hidden = !outraSelecionada;
      formulario.elements.novaPlataforma.required = outraSelecionada;
    });

    // Abre o formulário no modo cadastro.
    botaoAdicionar.addEventListener('click', () => {
      abrirDialogo();
    });

    // Abre o formulário no modo edição ao tocar num jogo da lista.
    // Usa delegação de eventos: um único ouvinte na lista inteira.
    lista.addEventListener('click', (evento) => {
      const li = evento.target.closest('li[data-id]');

      if (!li) {
        return;
      }

      const id = Number(li.dataset.id);
      const jogo = todosOsItens.find(item => item.id === id);

      if (jogo) {
        abrirDialogo(jogo);
      }
    });

    // Fecha o formulário sem salvar.
    botaoCancelar.addEventListener('click', () => {
      dialogo.close();
    });

    // Apaga o jogo que está sendo editado.
    botaoApagar.addEventListener('click', async () => {
      const jogo = todosOsItens.find(
        item => item.id === idEmEdicao
      );

      if (!jogo) {
        return;
      }

      const confirmar = confirm(
        `Deseja apagar "${jogo.titulo}" (${jogo.plataforma})?`
      );

      if (!confirmar) {
        return;
      }

      try {
        await apagarItem(banco, idEmEdicao);

        todosOsItens = todosOsItens.filter(
          item => item.id !== idEmEdicao
        );

        preencherPlataformas(todosOsItens);
        atualizarLista();

        idEmEdicao = null;

        dialogo.close();
      } catch (erro) {
        console.error(erro.message);
        status.textContent = `Erro ao apagar o jogo: ${erro.message}`;
      }
    });

    // Cadastra um jogo novo ou salva a edição.
    formulario.addEventListener('submit', async (evento) => {
      evento.preventDefault();

      const camposDoForm = lerFormulario();

      if (camposDoForm === null) {
        return;
      }

      const novo = montarItem(camposDoForm);

      try {
        await salvarItens(banco, [novo]);

        // Atualiza a lista em memória: substitui se já existia, senão adiciona.
        const indice = todosOsItens.findIndex(item => item.id === novo.id);

        if (indice === -1) {
          todosOsItens.push(novo);
        } else {
          todosOsItens[indice] = novo;
        }

        // Atualiza os menus com a nova plataforma, se necessário.
        preencherPlataformas(todosOsItens);
        atualizarLista();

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