# Calculadora CLT × PJ × Cooperado

**Acesse:** https://0xjeanpierre.github.io/pj-calculator/

Calcula quanto você precisa faturar como PJ ou cooperado para ganhar o mesmo que no seu emprego CLT, com todos os impostos, benefícios e custos na conta.

## O que ela considera

**No pacote CLT (por ano)**
- Salário líquido, com INSS e Imposto de Renda pelas tabelas de 2026 (incluindo a isenção até R$ 5.000)
- 13º salário e férias com 1/3, cada um com INSS e IR calculados à parte
- Venda de 10 dias de férias (abono pecuniário, isento), opcional
- FGTS de 8%, com opção de não contar no pacote
- Benefícios ligáveis, em R$ por mês ou % do salário: VR/VA, plano de saúde, odontológico, seguro de vida, PLR/bônus, previdência privada, vale-transporte e outros
- Reserva para aviso prévio e multa de 40% do FGTS, opcional (só existem em demissão sem justa causa)
- Custo estimado do funcionário para a empresa

**Como PJ (Simples Nacional)**
- DAS pelo Anexo III (com Fator R, pró-labore de 28%) e pelo Anexo V (pró-labore de 1 salário mínimo)
- INSS de 11% e IR sobre o pró-labore
- IR de 10% sobre lucros acima de R$ 50 mil por mês
- Contador, certificado digital, taxas, tarifas bancárias e outros custos

**Como cooperado**
- Taxa administrativa da cooperativa
- INSS de 11% ou 20%, até o teto, e IR pela tabela progressiva

O resultado fica fixo ao lado dos campos e atualiza enquanto você digita. Há tema claro e escuro. Também dá para definir uma margem de segurança, escolher se vai tirar férias (faturar 11 ou 12 meses) e simular uma proposta para ver quanto sobra em cada modelo.

## Como usar

Abra o link acima, ou baixe o repositório e abra o `index.html` no navegador. Não precisa instalar nada.

## Estrutura

```
index.html        página (tema Tabler, sobre o Bootstrap)
css/style.css     ajustes de estilo
js/calculos.js    tabelas de 2026 e regras de cálculo
js/app.js         interface
js/tema.js        tema claro/escuro
```

## Aviso

Os valores são estimativas para referência. Confirme com um contador antes de fechar um contrato.
