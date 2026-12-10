/*
 * Tabelas e regras de cálculo (valores de 2026).
 * Funções puras: nada aqui acessa a página.
 */
"use strict";

const Calc = (() => {
  const SALARIO_MINIMO = 1621.00;
  const FGTS = 0.08;

  // INSS do empregado: alíquota progressiva por faixa, até o teto
  const INSS_FAIXAS = [[1621.00, 0.075], [2902.84, 0.09], [4354.27, 0.12], [8475.55, 0.14]];
  const INSS_TETO = 8475.55;

  // IRRF mensal: [limite da base de cálculo, alíquota, parcela a deduzir]
  const IR_FAIXAS = [[2428.80, 0, 0], [2826.65, 0.075, 182.16], [3751.05, 0.15, 394.16],
                     [4664.68, 0.225, 675.49], [Infinity, 0.275, 908.73]];
  const IR_POR_DEPENDENTE = 189.59;
  const IR_SIMPLIFICADO = 607.20;
  // Lei 15.270/2025: isenção até R$ 5.000 e redução parcial até R$ 7.350
  const IR_ISENTO_ATE = 5000;
  const IR_REDUCAO_ATE = 7350;

  // Simples Nacional: [receita bruta dos últimos 12 meses até, alíquota nominal, parcela a deduzir]
  const ANEXO_III = [[180000, 0.06, 0], [360000, 0.112, 9360], [720000, 0.135, 17640],
                     [1800000, 0.16, 35640], [3600000, 0.21, 125640], [4800000, 0.33, 648000]];
  const ANEXO_V = [[180000, 0.155, 0], [360000, 0.18, 4500], [720000, 0.195, 9900],
                   [1800000, 0.205, 17100], [3600000, 0.23, 62100], [4800000, 0.305, 540000]];
  const LIMITE_SIMPLES = 4800000;
  const FATOR_R = 0.28;
  const INSS_PRO_LABORE = 0.11;

  // Lucros e dividendos: retenção de 10% quando passam de R$ 50 mil no mês (Lei 15.270/2025)
  const DIVIDENDOS_ISENTO_MES = 50000;
  const DIVIDENDOS_ALIQUOTA = 0.10;

  // Encargos da empresa sobre a folha (Lucro Presumido/Real): INSS 20% + RAT ~2% + terceiros 5,8%
  const ENCARGOS_EMPRESA = 0.278;

  function inssEmpregado(bruto) {
    let total = 0, piso = 0;
    for (const [teto, aliquota] of INSS_FAIXAS) {
      if (bruto <= piso) break;
      total += (Math.min(bruto, teto) - piso) * aliquota;
      piso = teto;
    }
    return total;
  }

  // Contribuinte individual (pró-labore, cooperado): alíquota única até o teto
  function inssIndividual(bruto, aliquota) {
    return Math.min(Math.max(bruto, 0), INSS_TETO) * aliquota;
  }

  function irrf(bruto, inss, dependentes) {
    if (bruto <= IR_ISENTO_ATE) return 0;
    const deducao = Math.max(inss + dependentes * IR_POR_DEPENDENTE, IR_SIMPLIFICADO);
    const base = bruto - deducao;
    const [, aliquota, parcela] = IR_FAIXAS.find(([teto]) => base <= teto);
    let imposto = Math.max(0, base * aliquota - parcela);
    if (bruto <= IR_REDUCAO_ATE) imposto = Math.max(0, imposto - (978.62 - 0.133145 * bruto));
    return imposto;
  }

  function aliquotaSimples(tabela, receita12m) {
    if (receita12m <= 0) return tabela[0][1];
    const [, nominal, parcela] = tabela.find(([teto]) => receita12m <= teto) || tabela[tabela.length - 1];
    return (receita12m * nominal - parcela) / receita12m;
  }

  // Um pagamento de folha CLT (salário, 13º, mês de férias)
  function folha(nome, bruto, dependentes) {
    const inss = inssEmpregado(bruto);
    const ir = irrf(bruto, inss, dependentes);
    return { nome, bruto, inss, ir, liquido: bruto - inss - ir };
  }

  /*
   * Pacote CLT de um ano.
   * beneficios: [{ nome, mensal }] já em R$/mês, tratados como valor líquido.
   */
  function clt({ salario, dependentes, venderFerias, contarFgts, beneficios }) {
    const mes = folha("Salário (11 meses)", salario, dependentes);
    const onzeMeses = { ...mes, bruto: mes.bruto * 11, inss: mes.inss * 11, ir: mes.ir * 11, liquido: mes.liquido * 11 };

    // Mês de férias: 30 dias + 1/3, ou 20 dias + 1/3 + 10 dias trabalhados quando vende 10 dias
    const brutoFerias = venderFerias ? salario * (20 / 30) * (4 / 3) + salario * (10 / 30) : salario * 4 / 3;
    const ferias = folha(venderFerias ? "Mês de férias (20 dias + 1/3 + 10 dias trabalhados)"
                                      : "Mês de férias (30 dias + 1/3)", brutoFerias, dependentes);
    const decimo = folha("13º salário", salario, dependentes);

    const linhas = [onzeMeses, ferias, decimo];
    if (venderFerias) {
      const abono = salario * (10 / 30) * (4 / 3);
      linhas.push({ nome: "Abono pecuniário (10 dias vendidos + 1/3, isento)", bruto: abono, inss: 0, ir: 0, liquido: abono });
    }

    const baseFgts = onzeMeses.bruto + ferias.bruto + decimo.bruto;
    const fgts = FGTS * baseFgts;
    linhas.push({ nome: "FGTS (8% depositado pela empresa)", bruto: fgts, inss: 0, ir: 0, liquido: fgts, foraDoTotal: !contarFgts });

    for (const b of beneficios) {
      linhas.push({ nome: b.nome, bruto: b.mensal * 12, inss: 0, ir: 0, liquido: b.mensal * 12, beneficio: true });
    }

    const somadas = linhas.filter(l => !l.foraDoTotal);
    const soma = campo => somadas.reduce((t, l) => t + l[campo], 0);
    const beneficiosAnual = beneficios.reduce((t, b) => t + b.mensal * 12, 0);

    return {
      linhas,
      liquidoMensal: mes.liquido,
      inssMensal: mes.inss,
      irMensal: mes.ir,
      total: { bruto: soma("bruto"), inss: soma("inss"), ir: soma("ir"), liquido: soma("liquido") },
      custoEmpresa: baseFgts * (1 + ENCARGOS_EMPRESA) + fgts + beneficiosAnual,
    };
  }

  /*
   * PJ no Simples Nacional, para um faturamento mensal.
   * Anexo III: pró-labore de 28% do faturamento (Fator R). Anexo V: pró-labore de 1 salário mínimo.
   */
  function pj({ faturamento, meses, anexo, dependentes, custos }) {
    const receita = faturamento * meses;
    const tabela = anexo === "III" ? ANEXO_III : ANEXO_V;
    const proLabore = anexo === "III" ? Math.max(SALARIO_MINIMO, FATOR_R * receita / 12) : SALARIO_MINIMO;
    const aliquota = aliquotaSimples(tabela, receita);
    const das = receita * aliquota;
    const inssMes = inssIndividual(proLabore, INSS_PRO_LABORE);
    const irMes = irrf(proLabore, inssMes, dependentes);
    const custosAnual = custos.reduce((t, c) => t + c.mensal * 12, 0);
    const lucro = receita - das - proLabore * 12 - custosAnual;
    const irDividendos = lucro / 12 > DIVIDENDOS_ISENTO_MES ? lucro * DIVIDENDOS_ALIQUOTA : 0;

    const descontos = [
      { nome: `DAS – Simples Nacional, Anexo ${anexo}`, anual: das, aliquota },
      { nome: "INSS do pró-labore", anual: inssMes * 12, aliquota: INSS_PRO_LABORE },
      { nome: "IR do pró-labore", anual: irMes * 12 },
    ];
    if (irDividendos) descontos.push({ nome: "IR sobre lucros (acima de R$ 50 mil/mês)", anual: irDividendos, aliquota: DIVIDENDOS_ALIQUOTA });
    for (const c of custos) descontos.push({ nome: c.nome, anual: c.mensal * 12, custo: true });

    const avisos = [];
    if (receita > LIMITE_SIMPLES) avisos.push("Faturamento acima do limite do Simples Nacional (R$ 4,8 mi/ano).");

    return {
      faturamento, receita, proLabore, descontos, avisos,
      liquido: receita - descontos.reduce((t, d) => t + d.anual, 0),
    };
  }

  // Cooperativa de trabalho: taxa administrativa, INSS do cooperado e IR na tabela progressiva
  function cooperado({ faturamento, meses, taxaAdm, aliquotaInss, dependentes, custos }) {
    const repasse = faturamento * (1 - taxaAdm);
    const inssMes = inssIndividual(repasse, aliquotaInss);
    const irMes = irrf(repasse, inssMes, dependentes);

    const descontos = [
      { nome: "Taxa administrativa da cooperativa", anual: faturamento * taxaAdm * meses, aliquota: taxaAdm },
      { nome: "INSS do cooperado", anual: inssMes * meses, aliquota: aliquotaInss },
      { nome: "IR (tabela progressiva)", anual: irMes * meses },
    ];
    for (const c of custos) descontos.push({ nome: c.nome, anual: c.mensal * 12, custo: true });

    const receita = faturamento * meses;
    return {
      faturamento, receita, descontos, avisos: [],
      liquido: receita - descontos.reduce((t, d) => t + d.anual, 0),
    };
  }

  // Menor faturamento mensal cujo líquido anual alcança o alvo (busca binária)
  function faturamentoNecessario(simular, alvoAnual) {
    if (alvoAnual <= 0) return simular(0);
    let baixo = 0, alto = alvoAnual / 6;
    while (simular(alto).liquido < alvoAnual && alto < 1e9) alto *= 2;
    for (let i = 0; i < 60; i++) {
      const meio = (baixo + alto) / 2;
      if (simular(meio).liquido < alvoAnual) baixo = meio; else alto = meio;
    }
    return simular(alto);
  }

  return {
    SALARIO_MINIMO, INSS_TETO, FATOR_R, ENCARGOS_EMPRESA,
    inssEmpregado, inssIndividual, irrf, aliquotaSimples,
    clt, pj, cooperado, faturamentoNecessario,
  };
})();

if (typeof module !== "undefined") module.exports = Calc;
