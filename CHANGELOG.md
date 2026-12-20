# Versões públicas do Provas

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
