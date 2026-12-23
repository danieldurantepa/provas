# Versões públicas do Provas

## 1.3.0

- 30 exercícios distribuídos em cinco níveis de dificuldade. Os 24 exercícios anteriores continuam disponíveis na série **Complementares**.
- Edição por toque no tablet com controle do teclado virtual, botões para posicionar o cursor e apagar e zoom da prova até 40%. O teclado físico permanece disponível.
- Demonstração mais curta da lei de Peirce nos dois sistemas. A Ajuda compara as duas demonstrações e apresenta os exemplos canônicos de introdução e eliminação da conjunção.
- Correção da saída de uma subprova depois de excluir a linha que a seguia, inclusive quando se exclui a última linha da prova.
- Ajustes na apresentação dos atalhos e no destaque das citações. A janela **Sobre o Provas** pode ser aberta pelo nome do editor ou pelo menu **Arquivo**.

O cálculo, as regras de inferência e o formato dos arquivos de prova foram preservados. A versão 1.3.0 abre arquivos das versões anteriores. A 1.2.0 não reconhece os identificadores dos 30 exercícios novos.

### Limites conhecidos

A versão é proposicional e admite uma conclusão por exercício. Não há gravação automática nem importação de arquivos `.prf`. A inserção automática de suportes continua desativada. A interface específica para celulares está prevista para uma etapa posterior.

### Identificação do arquivo

O HTML tem 528.988 bytes. No macOS, execute `shasum -a 256 docs/index.html` na raiz do projeto. O SHA-256 esperado é

```text
9f358678ee5b01d70e5aeaf3c6e20f1d163d9f6c0127a033be754bdf74861908
```

## 1.2.0

- Tela inicial com escolha de exercício, entrada de argumento próprio, abertura de arquivo e demonstração da lei de Peirce.
- Ajuda com uma primeira prova guiada e exemplos de aplicação das regras nos dois sistemas.
- Painel de atalhos e botões opcionais para as letras do argumento. A digitação pelo teclado continua livre. As dicas mostram as combinações dos operadores e dos comandos. Letras e parênteses dispensam dicas.
- Comandos de edição aplicados à linha em foco, mesmo com o cursor fora da fórmula. Uma faixa branca separa as citações adjacentes. Uma subprova citada como um todo permanece com destaque contínuo.
- No Para Tod*x*s, quando há uma única ordem de primeira utilização das referências em ∧I, ela é exibida na prova, na análise de dependências e no PDF. Por exemplo, com R na linha 1 e L na linha 2, a justificação de R ∧ L aparece como ∧I 1, 2 mesmo que se tenha selecionado 2 antes de 1. Se a ordem for ambígua ou não puder ser determinada, permanece a ordem da seleção.

O cálculo, as regras de inferência e o formato dos arquivos JSON continuam os da 1.1.1. A correção das citações preserva a seleção gravada e o preenchimento de fórmulas. No LPL, as referências continuam na ordem escolhida.

### Limites conhecidos

A versão é proposicional e admite uma conclusão por exercício. Não há gravação automática nem importação de arquivos `.prf`. A inserção automática de suportes continua desativada.

### Identificação do arquivo

O HTML tem 510.598 bytes. No macOS, execute `shasum -a 256 docs/index.html` na raiz do projeto. O SHA-256 esperado é

```text
31abc4dda8e48cfea961c8f2de700431d55a7ddffb29c7574bbcca62823aa023
```

## 1.1.1

Primeira versão destinada ao uso com estudantes. O endereço [danieldurantepa.github.io/provas/](https://danieldurantepa.github.io/provas/) acompanha a versão estável.

- Dedução natural proposicional nos sistemas LPL e Para Tod*x*s, com 24 exercícios e criação de argumentos próprios.
- Edição de subprovas, verificação de regras e análise de dependências.
- Demonstração editável da lei de Peirce nos dois sistemas.
- Gravação e reabertura de provas em JSON e exportação em PDF.
- Uso local em arquivo HTML único, inclusive sem conexão.

### Limites conhecidos

Cada exercício tem uma conclusão. O editor não trata quantificadores nem importa arquivos .prf. A inserção automática de suportes está desativada.

No Para Tod*x*s, a ordem de exibição das referências de ∧I pode acompanhar os cliques mesmo quando a fórmula determina outra ordem. Por exemplo, se a linha 1 contém R e a linha 2 contém L, ao escrever R ∧ L e clicar primeiro em 2 e depois em 1, o editor exibe ∧I 2, 1 na tela e no PDF. A inferência é verificada corretamente.

### Identificação do arquivo

O HTML desta versão tem 489.746 bytes. Para conferir uma cópia no macOS, execute `shasum -a 256 docs/index.html` na raiz do projeto. O resultado esperado é

```text
880a70a94f46649f45e489ad0ce474aa92c30e7fea222b45ad666b1ef823f593
```
