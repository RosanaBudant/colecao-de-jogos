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

// Ponto de entrada do app.
async function iniciar() {
  try {
    const dados = await carregarJogos();
    console.log(`Itens carregados: ${dados.itens.length}`);
  } catch (erro) {
    console.error(erro.message);
  }
}

iniciar();