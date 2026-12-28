// Coleção de Jogos — lógica principal do app
//
// Roteiro (cada etapa a gente constrói junto):
//   3. Carregar data/jogos.json, mostrar a lista e fazer a busca instantânea
//   4. Filtros por plataforma e categoria
//   5. Cadastrar e editar jogos, guardando no IndexedDB
//   6. PWA: funcionar offline e instalar no celular
//   7. Segurança: CSP, renderização com textContent, backup/exportação

'use strict';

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

  for (const jogo of itens) {
    const li = document.createElement('li');
    li.textContent = `${jogo.titulo} - ${jogo.plataforma}`;
    lista.appendChild(li);
  }
}

// Ponto de entrada do app.
async function iniciar() {
  const status = document.getElementById('status');
  try {
    const dados = await carregarJogos();
    mostrarJogos(dados.itens);
    status.textContent = `${dados.itens.length} itens encontrados.`;
  } catch (erro) {
    console.error(erro.message);
    status.textContent = `Erro: ${erro.message}`;
  }
}

iniciar();