const CONCURRENCY = 1
const cacheItens = {}
let valoresSelecionados = []

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms))
}

async function fetchComRetry(url, tentativas = 5) {

    for (let i = 0; i < tentativas; i++) {

        const res = await fetch(url)

        if (res.status !== 429) {
            return res
        }

        const tempo = 1000 * (i + 1)
        console.log("429 recebido, esperando", tempo)

        await sleep(tempo)
    }

    throw new Error("Muitas requisições")
}


document.getElementById("busca").addEventListener("keydown", function(e) {

    if (e.key === "Enter") {
        e.preventDefault()
        buscar()
    }

})


async function buscar() {

    const resultadosDiv = document.getElementById("resultados")
    const status = document.getElementById("status")
    const buscaInput = document.getElementById("busca").value

    resultadosDiv.innerHTML = ""
    status.innerHTML = "Buscando..."

    let pagina = 1
    let total = 1
    let resultados = []

    while (pagina <= total && pagina <= 1) {

        const url = `https://pncp.gov.br/api/search/?q=${buscaInput}&tipos_documento=contrato&ordenacao=-data&pagina=${pagina}&tam_pagina=300&status=todos`

        const res = await fetchComRetry(url)
        const data = await res.json()

        total = Math.min(data.total || 1, 2)

        const lista = data.items || []
        resultados.push(...lista)

        status.innerHTML = `Processando página ${pagina} de ${total}`

        pagina++

        await sleep(300)
    }

    status.innerHTML = `${resultados.length} resultados encontrados`

    mostrar(resultados)
}


function extrairCompra(str) {

    if (!str) return null

    const [cnpj, tipo, resto] = str.split("-")
    const [sequencial, ano] = resto.split("/")

    return {
        contrato: cnpj,
        sequencial,
        ano
    }
}


async function buscarItens(numeroControle) {

    if (!numeroControle) return []

    if (cacheItens[numeroControle]) {
        return cacheItens[numeroControle]
    }

    const dados = extrairCompra(numeroControle)
    if (!dados) return []

    try {

        const urlContrato = `https://pncp.gov.br/api/pncp/v1/orgaos/${dados.contrato}/contratos/${dados.ano}/${dados.sequencial}`

        const resContrato = await fetchComRetry(urlContrato)
        const contrato = await resContrato.json()

        await sleep(300)

        const numeroCompra = contrato.numeroControlePncpCompra
        if (!numeroCompra) return []

        const dadosCompra = extrairCompra(numeroCompra)
        if (!dadosCompra) return []

        const urlItens = `https://pncp.gov.br/api/pncp/v1/orgaos/${dadosCompra.contrato}/compras/${dadosCompra.ano}/${dadosCompra.sequencial}/itens?pagina=1&tamanhoPagina=15`

        const resItens = await fetchComRetry(urlItens)
        const dataItens = await resItens.json()

        const itens = dataItens || []

        cacheItens[numeroControle] = itens

        await sleep(300)

        return itens

    } catch {

        return []
    }
}


function filtrarItens(itens, busca) {

    if (!busca) return itens

    const palavras = busca
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)

    return itens.filter(i => {

        const desc = (i.descricao || "").toLowerCase()

        return palavras.every(p => desc.includes(p))

    })
}


async function mostrar(lista) {

    const div = document.getElementById("resultados")
    div.innerHTML = ""

    if (lista.length === 0) {
        div.innerHTML = "Nenhum resultado encontrado"
        return
    }

    const cards = []

    for (const c of lista) {

        const el = document.createElement("div")
        el.className = "card"

        el.innerHTML = `
        <div class="card-title">
            ${c.title || ""}
        </div>

        <div class="card-obj">
            ${c.description || ""}
        </div>

        <div class="card-orgao">
            Órgão: ${c.orgao_nome || ""}
        </div>

        <div class="card-linkContrato">
            <a href="https://pncp.gov.br/app${c.item_url || ""}" target="_blank"> Ver contrato </a>
        </div>

        <div class="card-itens">
            Carregando itens...
        </div>
        `

        div.appendChild(el)

        cards.push({
            el,
            compra: c.numero_controle_pncp
        })
    }

    await processarFila(cards)
}


async function processarFila(cards) {

    let index = 0

    async function worker() {

        while (index < cards.length) {

            const atual = cards[index++]

            const itens = await buscarItens(atual.compra)

            const buscaInput = document.getElementById("busca").value
            const itensFiltrados = filtrarItens(itens, buscaInput)

            const html = itensFiltrados.map((i, idx) => `

                    <div class="item">

                    <label class="item-check">

                    <input 
                    type="checkbox"
                    onchange="toggleItem(this, ${Number(i.valorUnitarioEstimado)})"
                    />

                    <span class="checkmark"></span>

                    <div class="item-content">

                    <b>${i.descricao}</b><br>

                    Quantidade:
                    ${Number(i.quantidade).toLocaleString('pt-BR')} <br>

                    Total:
                    R$ ${Number(i.valorTotal).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} <br>

                    Unitário estimado:
                    R$ ${Number(i.valorUnitarioEstimado).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}

                    </div>

                    </label>

                    <hr>

                    </div>

            `).join("")

            atual.el.querySelector(".card-itens").innerHTML = html || "Nenhum item"

            await sleep(300)
        }
    }

    const workers = []

    for (let i = 0; i < CONCURRENCY; i++) {
        workers.push(worker())
    }

    await Promise.all(workers)
}


function atualizarEstatisticas() {

    const qtd = valoresSelecionados.length

    if (qtd === 0) {
        document.getElementById("media").innerText = "0"
        document.getElementById("mediana").innerText = "0"
        document.getElementById("qtd").innerText = "0"
        return
    }

    const soma = valoresSelecionados.reduce((a, b) => a + b, 0)
    const media = soma / qtd

    const ordenado = [...valoresSelecionados].sort((a, b) => a - b)

    let mediana

    if (qtd % 2 === 0) {
        mediana = (ordenado[qtd / 2 - 1] + ordenado[qtd / 2]) / 2
    } else {
        mediana = ordenado[Math.floor(qtd / 2)]
    }

    document.getElementById("media").innerText =
        media.toLocaleString('pt-BR', { minimumFractionDigits: 2 })

    document.getElementById("mediana").innerText =
        mediana.toLocaleString('pt-BR', { minimumFractionDigits: 2 })

    document.getElementById("qtd").innerText = qtd
}

function toggleItem(checkbox, valor) {

    valor = Number(valor)

    if (checkbox.checked) {
        valoresSelecionados.push(valor)
    } else {
        const i = valoresSelecionados.indexOf(valor)
        if (i > -1) valoresSelecionados.splice(i, 1)
    }

    atualizarEstatisticas()
}