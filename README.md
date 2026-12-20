# Provas

**Editor de dedução natural proposicional · Versão 1.1.1**

[Abrir o Provas no navegador](https://danieldurantepa.github.io/provas/)

O Provas permite construir e verificar demonstrações em dedução natural no estilo Fitch. Você pode escolher um dos 24 exercícios ou escrever as premissas e a conclusão de um argumento próprio. Para demonstrar um teorema, deixe vazio o campo das premissas.

O editor confere cada aplicação de regra, o alcance das hipóteses e as dependências entre as linhas. Ele avalia a demonstração que você construiu. Uma tentativa incorreta, por si só, nada diz sobre a validade do argumento.

## Para começar

1. Escolha o sistema indicado na atividade, **LPL** ou **Para Tod*x*s**.
2. Para conhecer o editor, abra **Prova › Exemplo de prova**. Você pode editar a demonstração da lei de Peirce. Para começar outro argumento, use **Arquivo › Novo exercício…**.
3. Escreva uma fórmula, escolha a regra e clique nos números das linhas que a justificam. Para citar uma subprova encerrada, clique no número de uma de suas linhas ao aplicar a regra correspondente.
4. Clique em **Verificar prova**. Chegar à fórmula desejada e ter uma prova verificada são coisas distintas. Confira também as justificações e as hipóteses de que a conclusão depende.

| Para escrever | ¬ | ∧ | ∨ | → | ↔ | ⊥ |
| --- | --- | --- | --- | --- | --- | --- |
| Digite | `*n` | `*e` | `*o` | `*i` | `*b` | `*a` |

Os perfis diferem em algumas regras e na maneira de escrever justificações. Por exemplo, no LPL, de ¬¬P obtemos P por ¬ Elim. No Para Tod*x*s, ¬E se aplica a uma sentença e à sua negação para obter ⊥. Nesse perfil, a prova indireta (PI) permite concluir P ao encerrar uma subprova que parte de ¬P e chega a ⊥.

## Como guardar uma prova

**Salve antes de fechar a página.** O editor não salva automaticamente.

- **Arquivo › Salvar prova…** grava um arquivo JSON. Guarde esse arquivo mesmo se a prova estiver incompleta.
- **Arquivo › Abrir prova…** recupera o trabalho para continuar a edição. Use esse comando também para abrir atividades recebidas do professor.
- **Arquivo › Exportar PDF…** gera uma cópia para leitura ou impressão. Para retomar a edição, use o JSON.

A verificação é feita no próprio navegador, sem modelos de linguagem. O editor não envia as provas a um servidor. Para trabalhar sem conexão, abra [docs/index.html](docs/index.html) no GitHub, use **Download raw file** e abra a cópia baixada no navegador.

## Código-fonte e compilação

O [código da versão 1.1.1](src/) inclui o analisador de fórmulas e a verificação em `src/logic/`, a estrutura e a edição das provas em `src/proof/` e a interface, a leitura de arquivos e a exportação em `src/interface/`.

Para compilar, use Node.js 24 e npm. Na raiz do projeto, execute

```sh
npm ci
npm run build
```

O segundo comando verifica os tipos e gera `dist/index.html`. Para trabalhar localmente durante a edição, use `npm run dev`. A compilação padrão da versão 1.1.1 pressupõe que a variável `VITE_SUPORTES` esteja ausente.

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

O Provas foi concebido e desenvolvido por Daniel Durante, com o auxílio de ferramentas de inteligência artificial da OpenAI (ChatGPT e Codex) na implementação, nos testes e na documentação do software.

A concepção didática, a especificação dos sistemas formais, a definição das regras de inferência e as decisões relativas ao funcionamento do editor são de responsabilidade do autor.

O mecanismo de verificação das provas é inteiramente algorítmico, determinístico e independente de modelos de inteligência artificial.

## Licença

Copyright © 2026 Daniel Durante.

Este programa é software livre, distribuído sob os termos da [Licença Pública Geral GNU, versão 3](LICENSE) (GPLv3).

Os componentes de terceiros conservam suas [licenças próprias](docs/TERCEIROS.txt).
