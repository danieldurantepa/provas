# Provas

**Editor de provas lógicas em dedução natural · Versão 1.3.0 (proposicional)**

[Abrir o Provas no navegador](https://danieldurantepa.github.io/provas/)

O Provas permite construir e verificar demonstrações lógicas em dedução natural no estilo Fitch. Você pode escolher um dos 30 exercícios organizados em cinco níveis de dificuldade, retomar um dos 24 exercícios da série **Complementares**, abrir um arquivo de prova ou inserir as premissas e a conclusão de um argumento próprio.

Para demonstrar um teorema, deixe vazio o campo das premissas e insira apenas a conclusão.

Para avaliar a demonstração que você construiu, o editor confere cada aplicação de regra, o alcance das hipóteses e as dependências entre as linhas.

Você pode escolher entre dois sistemas formais de lógica proposicional, o do livro *Language, Proof and Logic* (LPL) e o do livro *Para Todxs – Natal*.

O Provas ainda é um protótipo. A versão 1.1.1 foi a primeira versão estável para uso em sala de aula. A 1.2.0 foi a primeira distribuída aos estudantes. A 1.3.0 amplia o catálogo e permite construir e corrigir uma demonstração pelo toque no tablet. Para as próximas versões, pretendemos incluir a lógica de primeira ordem, sistemas modais e sistemas não clássicos, além de ferramentas mais sofisticadas de verificação.

## Para começar

1. Escolha o sistema **LPL** ou **Para Tod*x*s**. Em **Ajuda**, a seção **Faça uma primeira prova** acompanha a construção de uma demonstração passo a passo.
2. Na tela inicial, use **Escolher exercício**, **Insira seu argumento** ou **Abrir prova**. Para examinar uma demonstração pronta da lei de Peirce, clique em **Ver exemplo de prova**. Durante a edição, use **Arquivo › Novo exercício…** para mudar de argumento.
3. Escreva uma fórmula, escolha a regra e clique nos números das linhas que a justificam. Para citar uma subprova encerrada, clique no número de uma de suas linhas. Cada citação fica em verde. Uma faixa branca separa citações vizinhas.
4. Clique em **Verificar prova**. Chegar à fórmula desejada e ter uma prova verificada são coisas distintas. Confira também as justificações e as hipóteses de que a conclusão depende.

Se apagar a linha que vinha logo depois de uma subprova, selecione a última fórmula da subprova e use **Encerrar subprova**. O editor volta um nível. Se já houver uma linha de continuação, você pode usá-la.

## No tablet

O botão ao lado do zoom da prova abre ou bloqueia o teclado virtual. Com o teclado bloqueado, use os botões de letras e símbolos, as setas para posicionar o cursor e a tecla de apagar. Você pode continuar usando um teclado físico. O zoom da prova pode ser reduzido até 40%.

## Digitação e atalhos

A linha azul indica onde os comandos de edição atuam, mesmo que o cursor esteja fora da fórmula. As teclas ↑ e ↓ movem o foco entre as linhas. Esc alterna entre edição e visualização. Consulte **Atalhos** para ver as combinações do seu teclado.

Você pode usar os botões ou digitar a fórmula inteira. Os botões de letras acompanham o argumento. É possível digitar outras letras, usar índices (por exemplo, `p12` produz P₁₂) e agrupar expressões com parênteses, colchetes ou chaves.

| Para escrever | ¬ | ∧ | ∨ | → | ↔ | ⊥ |
| --- | --- | --- | --- | --- | --- | --- |
| Digite | `*n` | `*e` | `*o` | `*i` | `*b` | `*a` |

## Sistemas formais

Os dois sistemas diferem em algumas regras e na maneira de escrever justificações. Por exemplo, no LPL, de **¬¬P** obtemos **P** por **¬ Elim**. No Para Tod*x*s, **¬E** se aplica a uma sentença e à sua negação para obter **⊥**. Nesse perfil, a prova indireta (**PI**) permite concluir **P** ao encerrar uma subprova que parte de **¬P** e chega a **⊥**.

## Como salvar uma prova

**Salve antes de fechar a página.** O editor não salva automaticamente.

- **Arquivo › Salvar prova…** grava um arquivo `.json`. Guarde esse arquivo mesmo se a prova estiver incompleta.
- **Arquivo › Abrir prova…** recupera o trabalho para continuar a edição. Use esse comando também para abrir atividades recebidas do professor.
- **Arquivo › Exportar PDF…** gera uma cópia para leitura ou impressão.

A versão 1.3.0 abre as provas das versões anteriores. Para abrir arquivos dos 30 exercícios novos, use a versão 1.3.0 ou posterior. A versão 1.2.0 não reconhece os identificadores desses exercícios.

## Como usar o Provas sem conexão com a internet

O Provas roda no seu navegador e verifica as provas localmente, sem usar inteligência artificial. Você pode guardar uma cópia do editor no computador e usá-la mesmo sem conexão com a internet.

1. Com a [página do Provas](https://danieldurantepa.github.io/provas/) aberta, use o comando **Salvar página como…** do menu do navegador.
2. Se o navegador oferecer opções de formato, escolha **Página da Web, somente HTML** (*Webpage, HTML Only*). Dê ao arquivo um nome como `Provas-1.3.0.html`.
3. Para usar o editor sem conexão, abra esse arquivo no navegador.

**Salvar o editor e salvar uma prova são operações diferentes.** No Provas, **Arquivo › Salvar prova…**, `Ctrl+S` e `⌘S` salvam a demonstração em um arquivo `.json`. Para continuar o trabalho, abra o editor e use **Arquivo › Abrir prova…**.

Se preferir baixar o editor pelo GitHub, abra [docs/index.html](docs/index.html) e clique em **Download raw file**. O arquivo `index.html` da raiz do repositório serve para o desenvolvimento.

## Código-fonte e compilação

O [código da versão 1.3.0](src/) inclui o analisador de fórmulas e a verificação em `src/logic/`, a estrutura e a edição das provas em `src/proof/` e a interface, a leitura de arquivos e a exportação em `src/interface/`.

Para compilar, use Node.js 24 e npm. Na raiz do projeto, execute

```sh
npm ci
npm run build
```

O segundo comando verifica os tipos e gera `dist/index.html`. Para trabalhar localmente durante a edição, use `npm run dev`. A compilação padrão da versão 1.2.0 pressupõe que a variável `VITE_SUPORTES` esteja ausente.

| Arquivo | Função |
| --- | --- |
| `index.html` | Entrada de desenvolvimento para o Vite. |
| `dist/index.html` | Resultado da compilação local. |
| [docs/index.html](docs/index.html) | Cópia autônoma da versão estável servida pelo GitHub Pages. |
| [docs/TERCEIROS.txt](docs/TERCEIROS.txt) | Créditos e licenças incorporados ao editor durante a compilação. |

Os subconjuntos tipográficos já estão incluídos. Só para regenerá-los, use Python 3 com fontTools e execute `python3 scripts/pdf-font.py` e `python3 scripts/screen-fonts.py`. A variável `FITCH_FONTS` indica a pasta com DejaVuSans.ttf e DejaVuSans-Oblique.ttf.

Consulte o [histórico das versões públicas](CHANGELOG.md) para conhecer os limites desta versão.

## Autoria e desenvolvimento

**Daniel Durante**  
Departamento de Filosofia  
Universidade Federal do Rio Grande do Norte (UFRN)  
Natal, RN, Brasil.

[Página pessoal](https://www.danieldurante.net.br/) · [daniel.durante@ufrn.br](mailto:daniel.durante@ufrn.br)

O Provas foi concebido e desenvolvido por Daniel Durante, com o auxílio de ferramentas de inteligência artificial (ChatGPT e Codex) na implementação, nos testes e na documentação do software.

A concepção didática, a especificação dos sistemas formais, a definição das regras de inferência e as decisões relativas ao funcionamento do editor são de responsabilidade do autor.

O mecanismo de verificação das provas é inteiramente algorítmico, determinístico e independente de modelos de inteligência artificial.

## Licença

Copyright © 2026 Daniel Durante.

Este é um software livre, distribuído sob os termos da [Licença Pública Geral GNU, versão 3](LICENSE) (GPLv3). Você é livre para usar, copiar, modificar e distribuir este software e suas versões derivadas, inclusive para fins comerciais, desde que mantenha esta mesma licença e disponibilize o código-fonte correspondente em suas distribuições.

Os componentes de terceiros conservam suas [licenças próprias](docs/TERCEIROS.txt).
