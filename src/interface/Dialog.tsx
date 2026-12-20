import { type Profile, PT } from '../proof/model'
import notices from '../../docs/TERCEIROS.txt?raw'
import { useRef, useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
export function SystemName({ profile }: { profile: Profile }) {
  return profile === PT ? (
    <span className="book-name">
      Para Tod<i>x</i>s
    </span>
  ) : (
    <>LPL</>
  )
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const el = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = el.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={el}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="dialogBody">
        <header>
          <h2>{title}</h2>
          <button aria-label="Fechar janela" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Guide({ profile, insertion }: { profile: Profile; insertion: boolean }) {
  return (
    <div className="guide">
      <p>
        Escolha o exercício no alto da tela. Para começar uma demonstração condicional, use{' '}
        <b>Nova subprova</b> e escreva a hipótese. Em <b>Argumento próprio</b>, digite uma premissa por
        linha ou deixe a lista vazia. Informe a conclusão. As regras e ajudas ficam fixas ao começar. Uma
        nova escolha abre outra tentativa. Reit é uma regra estrutural sempre disponível.
      </p>
      <h3>Sistema e exemplo</h3>
      <p>
        Escolha LPL ou <SystemName profile={PT} /> na barra superior. A prova recebida em arquivo mantém
        o sistema escolhido por quem a preparou. Para criar outra atividade use{' '}
        <b>Arquivo › Novo exercício…</b>.
      </p>
      <p>
        Em <b>Prova › Exemplo de prova</b>, abra uma cópia editável da lei de Peirce. Compare os casos ¬A
        e A nas linhas 1–8 e 9–12. Por que basta, agora, demonstrar A ∨ ¬A? Observe o bloco 13–19. No
        LPL, use ¬ Intro e ¬ Elim. No <SystemName profile={PT} />, PI permite concluir o terceiro
        excluído diretamente. Se a cópia ainda estiver intacta, troque o sistema para comparar as duas
        versões.
      </p>
      <h3>Ver a prova e mudar o foco</h3>
      <p>
        Clique no espaço branco ao lado ou abaixo das linhas, use <b>Prova › Visualizar prova</b> ou
        pressione <kbd>Esc</kbd>. Os destaques saem e as justificações ficam. Clique novamente no fundo
        para voltar à linha em que estava ou clique em outra linha para editá-la. Os suportes ficam como
        estavam.
      </p>
      <p>
        Clique na margem à esquerda do número para mudar o foco sem citar a linha. Use <kbd>↑</kbd> e{' '}
        <kbd>↓</kbd> para mover o triângulo uma linha por vez, inclusive em subprovas. Uma fórmula com
        quebra de linha conta como um só passo. Se a janela ficar estreita, role a prova na horizontal
        para ver as justificações.
      </p>
      <h3>Como editar</h3>
      <p>
        Clique na <b>fórmula</b> para editá-la. Clique no <b>número</b> de uma linha anterior para
        citá-la. Repita o clique para retirar a citação. Ao sair de uma subprova, cite o bloco pelo
        número de qualquer linha dele.
      </p>
      <p>
        Use os símbolos da barra ou digite <kbd>-&gt;</kbd> e <kbd>&lt;-&gt;</kbd>. Escreva{' '}
        <kbd>P12</kbd> para P₁₂. A tecla <kbd>Enter</kbd> insere um passo. Use parênteses para separar
        conectivos diferentes ou encadear condicionais.
      </p>
      <p>
        Em <b>Regra</b>, escolha <b>Intro</b> ou <b>Elim</b> e depois o símbolo. <b>Reit</b> é uma
        escolha direta. Para retirar a regra, clique no × da linha em foco. As setas percorrem o menu e{' '}
        <kbd>Esc</kbd> volta um nível.
      </p>
      <p>
        Digite o asterisco e a letra em sequência, inclusive nas premissas e na conclusão. <kbd>*n</kbd>{' '}
        ¬, <kbd>*e</kbd> ∧, <kbd>*o</kbd> ∨, <kbd>*i</kbd> →, <kbd>*b</kbd> ↔ e <kbd>*a</kbd> ⊥. Por
        exemplo, p*i*nq escreve P → ¬Q. As letras das fórmulas passam a maiúsculas, inclusive ao colar.
      </p>
      <p>
        Nova subprova aproveita o passo vazio em foco. Se já há um passo externo depois do bloco, passe a
        ele para encerrar ou clique em Encerrar subprova. No fim da prova, use Encerrar subprova para
        retornar ao nível externo. Use <b>Excluir passo</b> para retirar uma linha. Na hipótese, o mesmo
        botão oferece <b>Excluir subprova</b> e pede confirmação se houver outros passos no bloco.
      </p>
      <p>
        Ao abrir um arquivo, o cadeado indica que as regras e ajudas estão fixas. Clique no nome do
        exercício para consultá-las. Recomeçar conserva essas escolhas.
      </p>
      <h3>Quando a prova está pronta</h3>
      <p>
        Clique em <b>Verificar prova</b>, inclusive ao reabrir um arquivo. <b>Demonstrada</b> indica que
        a conclusão foi demonstrada no nível principal. Se aparecer <b>Exercício em aberto</b>, clique em
        <b> Revisar</b>. Corrija erros e pendências, encerre as subprovas e retire os passos posteriores
        à demonstração. Com <b>Prova verificada</b>, a tarefa está concluída. A retirada de passos
        intermediários dispensáveis é opcional.
      </p>
      <p>
        Para uma conclusão como A ∧ B ∧ C, o editor também reconhece uma linha correta com (A ∧ B) ∧ C ou
        A ∧ (B ∧ C) no nível principal. A ordem e as repetições precisam ser as mesmas. O agrupamento
        escrito continua valendo para a aplicação das regras.
      </p>
      <h3>Regras do exercício</h3>
      <p>
        <b>Reit</b> repete a fórmula de uma linha acessível. De P ∧ Q obtenha P ∧ Q. A ordem Q ∧ P é
        diferente.
      </p>
      <p>
        <b>→ Elim</b> exige um condicional e seu antecedente. De P → Q e P, obtenha Q. Com P → Q e Q,
        obter P é incorreto.
      </p>
      <p>
        <b>→ Intro</b> cita um bloco fechado. Se começar em P e terminar em Q, obtenha P → Q. A hipótese
        P pode, sozinha, justificar P → P. Se ela ocupa a linha 1, encerre a subprova e cite o bloco 1–1.
        Também pode reiterar P antes de encerrar. Uma hipótese P sozinha não justifica P → Q.
      </p>
      <p>
        <b>∧ Intro</b> reúne as fórmulas inteiras. Com A ∧ B e C, escreva (A ∧ B) ∧ C. Para A ∧ B ∧ C, na
        modalidade estrita, obtenha A e B separadamente por ∧ Elim. Se o exercício permitir abrir
        conjunções em ∧ Intro, pode reunir A ∧ B e C diretamente em A ∧ B ∧ C. Ao abrir um grupo,
        mantenha todos os seus componentes juntos e na ordem original. De A ∧ B e C, nem A ∧ C nem B ∧ A
        ∧ C são permitidos com essas duas citações.
      </p>
      <p>
        Com o preenchimento habilitado, cite apenas A e verifique o passo em branco para obter A ∧ A. Com
        dois ou mais suportes, a sugestão no modo imediato segue a ordem dos cliques. Clique em{' '}
        <b>Aceitar fórmula sugerida</b> ou verifique o passo.
      </p>
      <p>
        <b>∧ Elim</b> extrai um componente imediato. De P ∧ (Q ∧ R), obtenha Q ∧ R. Para obter R, aplique
        a regra novamente a esta última linha. Com o preenchimento habilitado e a conclusão em branco,
        clique na parte destacada que quer extrair da linha citada.
      </p>
      <p>
        <b>∨ Intro</b> permite obter B ∨ A de A. Para obter B ∨ (A ∨ C) de A, é preciso introduzir antes
        A ∨ C. Escreva a disjunção desejada.
      </p>
      <p>
        <b>∨ Elim</b> cita a disjunção e os blocos dos casos. Para A ∨ B, derive C sob A e também sob B.
        Terminar um caso em D e outro em C impede a conclusão. Em (B ∧ A) ∨ A, derive A por ∧ Elim no
        primeiro caso. No segundo, basta abrir e encerrar o bloco com A. Cite o bloco inteiro, mesmo com
        uma única linha. Em A ∨ A ∨ B, um caso sob A e um sob B bastam. Também se aceitam dois casos sob
        A e um sob B. Em A ∨ (A ∨ B), assuma A e A ∨ B nos respectivos casos.
      </p>
      <p>
        <b>↔ Intro</b> exige dois blocos em sentidos opostos. De A até B e de B até A justificam A ↔ B.
        Duas linhas com condicionais recíprocos não substituem os blocos. Para P ↔ P, use dois blocos
        distintos, cada um com a hipótese P.
      </p>
      <p>
        <b>↔ Elim</b> admite as duas direções. Com A ↔ B e B, conclua A. Apenas o bicondicional não basta
        para obter um dos lados.
      </p>
      <p>
        <b>¬ Intro</b> exige uma subprova que começa em A e termina em ⊥ para concluir ¬A. Terminar em ¬A
        por si só não atende à regra. Se a hipótese já for ⊥, o bloco sozinho permite concluir ¬⊥.
      </p>
      {profile === PT ? (
        <>
          <p>
            <b>¬E</b> conclui ⊥ a partir de ¬A e A. As duas linhas podem ser citadas em qualquer ordem.
            ¬A e B não bastam. Uma única linha com ¬¬A também não basta.
          </p>
          <p>
            <b>PI</b> significa prova indireta. Para concluir A, suponha ¬A, derive ⊥ e cite o bloco
            encerrado inteiro. De um bloco que vai de A a ⊥, use ¬ Intro para obter ¬A. PI aparece no
            primeiro menu de regras.
          </p>
          <p>
            As justificações abreviam Intro e Elim como I e E. Por exemplo, →E cita o condicional antes
            do antecedente.
          </p>
        </>
      ) : (
        <>
          <p>
            <b>¬ Elim</b> retira duas negações iniciais. De ¬¬¬¬A obtenha ¬¬A. Para chegar a A, repita a
            operação.
          </p>
          <p>
            <b>⊥ Intro</b> exige uma fórmula e sua negação. P e ¬P justificam ⊥. P e ¬(P ∧ Q) não formam
            o par exigido.
          </p>
        </>
      )}
      <p>
        <b>⊥ Elim</b> permite escrever qualquer fórmula a partir de ⊥. Com P e ¬P em linhas distintas,
        primeiro obtenha ⊥ por {profile === PT ? '¬E' : '⊥ Intro'}.
      </p>
      {insertion && (
        <>
          <h3>De trás para a frente</h3>
          <p>
            Com a ajuda habilitada, escreva um condicional, escolha → Intro e clique em{' '}
            <b>Inserir suportes</b>. O editor cria um bloco por vez. Justifique o passo pendente antes de
            concluir a prova. Para P → P, o comando cria só o bloco com a hipótese P.
          </p>
          <p>
            Com <b>∧ Intro</b>, use o mesmo comando. Se o editor avisar que há suportes disponíveis,
            selecione-os pelos números. Ele insere automaticamente uma linha para cada fórmula distinta
            que ainda falta justificar.
          </p>
        </>
      )}
      <h3>Guardar ou imprimir</h3>
      <p>
        Use <b>Arquivo › Exportar PDF…</b> para obter uma cópia para impressão. O PDF mostra as linhas e
        justificações, inclusive quando a prova está incompleta. Num argumento próprio, o nome escolhido
        para o PDF aparece no alto da folha, sem a extensão. Guarde também o JSON para continuar a
        editar.
      </p>
      <p>
        Use <b>Salvar</b> para escolher o nome e, quando o navegador permitir, a pasta. A cada novo
        salvamento, o editor pede ao navegador que abra a última pasta usada para salvar. Se o editor
        oferecer o download, confira o arquivo antes de confirmar. Em <b>Arquivo › Abrir prova</b>,
        selecione o JSON para retomar seu trabalho. Passos incompletos também são preservados.
      </p>
      <details className="licenses">
        <summary>Créditos e licenças de terceiros</summary>
        <pre>{notices}</pre>
      </details>
      <small>
        Provas 1.1.1 · <SystemName profile={profile} />
      </small>
    </div>
  )
}
