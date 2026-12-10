/* Interface: lê os campos, chama Calc (js/calculos.js) e mostra os resultados. */
"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const num = id => parseFloat($(id).value) || 0;
  const brl = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const pct = v => (v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + "%";

  const DIAS_UTEIS = 22;

  // Unidades aceitas nas linhas .item, convertidas de/para R$ por mês
  const UNIDADES = {
    brl: { paraMensal: (v, sal) => v, deMensal: (m, sal) => m },
    pct: { paraMensal: (v, sal) => sal * v / 100, deMensal: (m, sal) => m / sal * 100 },
    dia: { paraMensal: (v, sal) => v * DIAS_UTEIS, deMensal: (m, sal) => m / DIAS_UTEIS },
    ano: { paraMensal: (v, sal) => v / 12, deMensal: (m, sal) => m * 12 },
    sal: { paraMensal: (v, sal) => sal * v / 12, deMensal: (m, sal) => m * 12 / sal },
  };

  // Lê as linhas .item de um grupo e devolve as ligadas em R$/mês
  function lerItens(grupo, salario) {
    const itens = [];
    for (const el of document.querySelectorAll(`.item[data-grupo="${grupo}"]`)) {
      const ativo = el.querySelector(".item-ativo").checked;
      const valor = parseFloat(el.querySelector(".item-valor").value) || 0;
      const unidade = el.querySelector(".item-unidade")?.value || "brl";
      const mensal = UNIDADES[unidade].paraMensal(valor, salario);

      el.classList.toggle("inativo", !ativo);
      const resolvido = el.querySelector(".item-resolvido");
      if (resolvido) {
        const partes = [];
        if (unidade !== "brl") partes.push(`${brl(mensal)} por mês`);
        if (unidade === "ano" || unidade === "sal" || unidade === "dia") partes.push(`${brl(mensal * 12)} por ano`);
        if (unidade !== "pct" && salario > 0) partes.push(`${pct(mensal / salario)} do salário`);
        resolvido.textContent = partes.length ? "= " + partes.join(" · ") : "";
      }
      if (ativo && mensal > 0) itens.push({ nome: el.dataset.nome, mensal });
    }
    return itens;
  }

  // Ao trocar de unidade, converte o valor para manter o mesmo montante
  function converterUnidade(select) {
    const input = select.closest(".item").querySelector(".item-valor");
    const salario = num("salario");
    const anterior = select.dataset.anterior || "brl";
    select.dataset.anterior = select.value;
    if (!salario) return;
    const mensal = UNIDADES[anterior].paraMensal(parseFloat(input.value) || 0, salario);
    input.value = Math.round(UNIDADES[select.value].deMensal(mensal, salario) * 100) / 100;
  }

  document.querySelectorAll(".item-unidade").forEach(s => s.dataset.anterior = s.value);

  function renderClt(r) {
    $("cltLinhas").innerHTML = r.linhas.map(l => `
      <tr class="${l.foraDoTotal ? "fora" : ""}">
        <td>${l.nome}${l.foraDoTotal ? ' <span class="badge bg-secondary-lt ms-1">não somado</span>' : ""}</td>
        <td class="text-end">${brl(l.bruto)}</td>
        <td class="text-end desconto">${l.inss ? "− " + brl(l.inss) : "–"}</td>
        <td class="text-end desconto">${l.ir ? "− " + brl(l.ir) : "–"}</td>
        <td class="text-end fw-medium">${brl(l.liquido)}</td>
      </tr>`).join("");
    $("cltTotal").innerHTML = `
      <tr>
        <th>Total no ano</th>
        <th class="text-end">${brl(r.total.bruto)}</th>
        <th class="text-end desconto">− ${brl(r.total.inss)}</th>
        <th class="text-end desconto">− ${brl(r.total.ir)}</th>
        <th class="text-end">${brl(r.total.liquido)}</th>
      </tr>`;
    $("custoEmpresa").textContent =
      `Custo estimado para a empresa: ${brl(r.custoEmpresa)} por ano (${brl(r.custoEmpresa / 12)} por mês), ` +
      `com ~${pct(Calc.ENCARGOS_EMPRESA)} de encargos sobre a folha + FGTS + benefícios.`;
  }

  const ESTILO = {
    "Cooperado": { icone: "users", cor: "purple" },
    "PJ Simples · Anexo III": { icone: "building", cor: "blue" },
    "PJ Simples · Anexo V": { icone: "building-skyscraper", cor: "orange" },
  };
  const carga = r => (r.receita ? (r.receita - r.liquido) / r.receita : 0);

  // Linhas compactas do painel de resultado
  function linhaResumo(titulo, r, melhor) {
    const { icone, cor } = ESTILO[titulo];
    return `
      <div class="modelo-linha ${melhor ? "melhor" : ""}">
        <span class="avatar bg-${cor}-lt"><i class="ti ti-${icone}"></i></span>
        <div class="flex-fill">
          <div class="fw-medium">${titulo}</div>
          <div class="text-secondary small">${pct(carga(r))} vai para impostos e custos</div>
        </div>
        <div class="text-end">
          <div class="valor-modelo">${brl(r.faturamento)}</div>
          ${melhor ? '<span class="badge bg-green-lt">menor valor</span>' : ""}
        </div>
      </div>`;
  }

  // Cartões com o passo a passo de cada modelo
  function cardModelo(titulo, nota, r, meses, melhor) {
    const { icone, cor } = ESTILO[titulo];
    const linhas = r.descontos.map(d => `
      <div class="detalhe-linha ${d.custo ? "custo" : "desconto"}">
        <span>${d.nome}${d.aliquota !== undefined ? ` <span class="text-secondary">${pct(d.aliquota)}</span>` : ""}</span>
        <span>− ${brl(d.anual)}</span>
      </div>`).join("");
    return `
      <div class="col-md-4">
        <div class="card h-100 ${melhor ? "card-melhor" : ""}">
          ${melhor ? '<div class="ribbon bg-green">menor valor</div>' : ""}
          <div class="card-body">
            <div class="d-flex align-items-center mb-3">
              <span class="avatar bg-${cor}-lt me-2"><i class="ti ti-${icone}"></i></span>
              <div>
                <div class="fw-medium">${titulo}</div>
                <div class="h2 m-0">${brl(r.faturamento)}<span class="text-secondary fs-5 fw-normal"> /mês</span></div>
              </div>
            </div>
            ${nota ? `<div class="text-secondary small mb-2">${nota}</div>` : ""}
            <div class="detalhe-linha"><span>Faturamento (${meses} meses)</span><span>${brl(r.receita)}</span></div>
            ${linhas}
            <div class="detalhe-linha total"><span>Líquido no ano</span><span>${brl(r.liquido)}</span></div>
            <div class="mt-3">
              <div class="d-flex justify-content-between small text-secondary mb-1">
                <span>Impostos e custos</span><span>${pct(carga(r))}</span>
              </div>
              <div class="progress progress-sm"><div class="progress-bar bg-${cor}" style="width: ${Math.min(100, carga(r) * 100)}%"></div></div>
            </div>
            ${r.avisos.map(a => `<div class="small text-danger mt-2">${a}</div>`).join("")}
          </div>
        </div>
      </div>`;
  }

  function renderProposta(valor, simuladores, pacote) {
    if (valor <= 0) {
      $("propostaResultado").innerHTML = "";
      return;
    }
    $("propostaResultado").innerHTML = `<div class="mt-2">${simuladores.map(({ titulo, simular }) => {
      const r = simular(valor);
      const diferenca = r.liquido - pacote;
      const sinal = diferenca >= 0 ? "+" : "−";
      return `
        <div class="detalhe-linha">
          <span>${titulo}<br><span class="text-secondary small">${brl(r.liquido / 12)} líquido/mês</span></span>
          <span class="text-end">
            <span class="badge ${diferenca >= 0 ? "bg-green-lt" : "bg-red-lt"}">${sinal} ${pct(Math.abs(pacote ? diferenca / pacote : 0))}</span><br>
            <span class="small ${diferenca >= 0 ? "text-green" : "text-red"}">${sinal} ${brl(Math.abs(diferenca))}/ano</span>
          </span>
        </div>`;
    }).join("")}</div>`;
  }

  function calcular() {
    const salario = num("salario");
    const dependentes = num("dependentes");

    const clt = Calc.clt({
      salario, dependentes,
      venderFerias: $("venderFerias").checked,
      contarFgts: $("contarFgts").checked,
      beneficios: lerItens("beneficio", salario),
    });
    const pacote = clt.total.liquido;
    const alvo = pacote * (1 + num("margem") / 100);
    const meses = $("tirarFerias").checked ? 11 : 12;

    $("rLiquido").textContent = brl(clt.liquidoMensal);
    $("rLiquidoDetalhe").textContent = `Salário − ${brl(clt.inssMensal)} de INSS − ${brl(clt.irMensal)} de IR`;
    $("rPacote").textContent = brl(pacote);
    $("rPacoteMes").textContent = `pacote = ${brl(pacote / 12)}/mês em média`;
    $("rAlvo").textContent = brl(alvo);
    $("rAlvoDetalhe").textContent = `alvo com ${num("margem")}% de margem`;
    renderClt(clt);

    const custosPj = lerItens("pj", salario);
    const custosCoop = lerItens("coop", salario);
    const simuladores = [
      {
        titulo: "Cooperado",
        nota: `Taxa de ${num("taxaAdm")}% e INSS de ${pct(parseFloat($("inssCoop").value))} sobre o repasse.`,
        simular: faturamento => Calc.cooperado({
          faturamento, meses, dependentes, custos: custosCoop,
          taxaAdm: num("taxaAdm") / 100,
          aliquotaInss: parseFloat($("inssCoop").value),
        }),
      },
      {
        titulo: "PJ Simples · Anexo III",
        simular: faturamento => Calc.pj({ faturamento, meses, dependentes, custos: custosPj, anexo: "III" }),
      },
      {
        titulo: "PJ Simples · Anexo V",
        simular: faturamento => Calc.pj({ faturamento, meses, dependentes, custos: custosPj, anexo: "V" }),
      },
    ];

    const resultados = simuladores.map(s => Calc.faturamentoNecessario(s.simular, alvo));
    resultados[1].nota = `Pró-labore de ${brl(resultados[1].proLabore)} por mês (28% do faturamento, Fator R).`;
    resultados[2].nota = `Pró-labore de ${brl(resultados[2].proLabore)} por mês (1 salário mínimo).`;
    const menor = Math.min(...resultados.map(r => r.faturamento));

    $("modelosResumo").innerHTML = simuladores.map((s, i) =>
      linhaResumo(s.titulo, resultados[i], resultados[i].faturamento === menor)
    ).join("");
    $("modelos").innerHTML = simuladores.map((s, i) =>
      cardModelo(s.titulo, s.nota || resultados[i].nota, resultados[i], meses, resultados[i].faturamento === menor)
    ).join("");

    renderProposta(num("proposta"), simuladores, pacote);
  }

  document.addEventListener("change", e => {
    if (e.target.matches(".item-unidade")) converterUnidade(e.target);
    calcular();
  });
  document.addEventListener("input", calcular);
  calcular();
})();
