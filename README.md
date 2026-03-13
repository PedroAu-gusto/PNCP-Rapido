# Buscador de Contratações – PNCP

Interface simples para consultar contratações públicas utilizando a API do **Portal Nacional de Contratações Públicas (PNCP)**.

O projeto permite pesquisar itens e visualizar informações como descrição, quantidade e valores estimados.

---

## Demonstração

Acesse o projeto online:

```
https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO
```

---

## Funcionalidades

* Busca de contratações
* Visualização de itens da contratação
* Cálculo de valor unitário estimado
* Formatação de valores e quantidades
* Cache de requisições para melhorar desempenho
* Controle de requisições para evitar erro **429 (rate limit)**

---

## Tecnologias utilizadas

* HTML5
* CSS3
* JavaScript (Vanilla)
* API pública do PNCP

---

## Estrutura do projeto

```
/projeto
 ├── index.html
 ├── style.css
 ├── script.js
 └── README.md
```

---

## API utilizada

Portal Nacional de Contratações Públicas:

```
https://pncp.gov.br/api/consulta/v1/
```

Exemplo de endpoint:

```
/contratos?pagina=1&tamanhoPagina=500
```

---

## Como executar localmente

1. Baixe ou clone o repositório

```
git clone https://github.com/SEU-USUARIO/NOME-DO-REPOSITORIO.git
```

2. Abra o arquivo:

```
index.html
```

no navegador.

---

## Licença

Este projeto é de uso livre para fins de estudo e aprendizado.
