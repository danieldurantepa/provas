import { type Profile, type Rule, rulesFor, LPL, PT } from '../proof/model'
import { ruleLabel } from '../proof/systems'
import notices from '../../docs/TERCEIROS.txt?raw'
import { useState, useRef, useLayoutEffect, type ReactNode } from 'react'
import { version } from '../../package.json'
import { X, ChevronLeft, ChevronRight, Delete, Keyboard, KeyboardOff } from 'lucide-react'
import { hasTouch } from './TouchInput'
export const release = version.replace(/-experimental\.(\d+)$/, ' · Experimental $1')
export function Credits() {
  return (
    <details className="licenses">
      <summary>Créditos e licenças de terceiros</summary>
      <pre>{notices}</pre>
    </details>
  )
}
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
  useLayoutEffect(() => {
    const d = el.current!
    // D60.5. Manter a posição de navegação, sem desenhar um contorno
    // ao retornar de Sobre por clique ou toque. Tab volta a indicá-lo.
    const trigger = d.querySelector('.about') && document.activeElement
    let pointer = trigger?.hasAttribute('data-about-pointer')
    const quiet = () => {
      pointer = true
    }
    const reset = () => trigger?.removeAttribute('data-about-pointer')
    if (trigger) d.addEventListener('pointerdown', quiet)
    d.showModal()
    return () => {
      d.close()
      d.removeEventListener('pointerdown', quiet)
      if (pointer && trigger && document.activeElement === trigger) {
        trigger.setAttribute('data-about-pointer', '')
        trigger.addEventListener('blur', reset, { once: true })
      } else reset()
    }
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
          <button aria-label="Fechar janela" data-key="Esc" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

// Exemplos para consulta. O julgamento dos passos é feito em logic/verify.
const examples: Record<Rule, [string, string, string]> = {
  Reit: [
    'Reiteração',
    'De uma linha acessível com P ∧ Q, repita P ∧ Q.',
    'Q ∧ P troca a ordem. Outro erro é citar a hipótese de um bloco já encerrado para repeti-la fora do bloco.',
  ],
  '→ Intro': [
    'Introdução do condicional',
    'Cite um bloco fechado que começa em P e termina em Q para obter P → Q. Com a hipótese P sozinha, o bloco 1–1 justifica P → P.',
    'Só a hipótese P não justifica P → Q. É preciso chegar a Q sob essa hipótese.',
  ],
  '→ Elim': [
    'Eliminação do condicional',
    'De P → Q e P, conclua Q.',
    'De P → Q e Q, passar a P é afirmar o consequente. A regra pede o antecedente.',
  ],
  '∧ Intro': [
    'Introdução da conjunção',
    'De A e B, conclua A ∧ B. Cite a linha de A e a linha de B.',
    'Citar apenas a linha de A para concluir A ∧ B. Falta citar a linha de B.',
  ],
  '∧ Elim': [
    'Eliminação da conjunção',
    'De A ∧ B, conclua A. Da mesma conjunção, também é possível concluir B. Em cada passo, cite a linha de A ∧ B.',
    'De A ∧ B, concluir B ∧ A em um só passo. A eliminação permite extrair um dos dois componentes.',
  ],
  '∨ Intro': [
    'Introdução da disjunção',
    'De A, obtenha B ∨ A. O disjunto acrescentado é de sua escolha.',
    'Para escrever B ∨ (A ∨ C) a partir de A, é preciso obter A ∨ C primeiro.',
  ],
  '∨ Elim': [
    'Eliminação da disjunção',
    'Cite A ∨ B e dois blocos fechados. Sob A, obtenha C. Sob B, obtenha C também. Conclua C. Para A ∨ A ∨ B, basta um caso sob A e outro sob B.',
    'Se o segundo caso termina em D, os dois casos não justificam C. Em A ∨ (A ∨ B), os casos imediatos são A e A ∨ B.',
  ],
  '↔ Intro': [
    'Introdução do bicondicional',
    'Com um bloco de A até B e outro de B até A, obtenha A ↔ B. Para A ↔ A, use dois blocos distintos.',
    'Duas linhas com condicionais recíprocos não substituem os dois blocos.',
  ],
  '↔ Elim': [
    'Eliminação do bicondicional',
    'De A ↔ B e B, obtenha A. Com o mesmo bicondicional e A, obtenha B.',
    'O bicondicional sozinho não justifica nenhum dos lados.',
  ],
  '¬ Intro': [
    'Introdução da negação',
    'Suponha A e obtenha ⊥. Encerre a subprova e cite o bloco para concluir ¬A.',
    'Terminar o bloco em ¬A sem chegar a ⊥ não satisfaz a regra.',
  ],
  '¬ Elim': [
    'Eliminação da negação',
    'De ¬¬A, obtenha A.',
    'De ¬¬¬¬A, passar diretamente a A elimina dois pares. Para cada par é necessário um passo.',
  ],
  '⊥ Intro': [
    'Introdução do absurdo',
    'De A e ¬A, obtenha ⊥.',
    'P e ¬(P ∧ Q) não são uma fórmula e sua negação.',
  ],
  '⊥ Elim': [
    'Eliminação do absurdo',
    'De uma linha com ⊥, obtenha qualquer fórmula, por exemplo, B.',
    'Citar apenas P e ¬P aqui não basta. Primeiro obtenha uma linha com ⊥.',
  ],
  PI: [
    'Prova indireta',
    'Suponha ¬A, obtenha ⊥ e encerre o bloco. Cite o bloco inteiro para concluir A.',
    'Uma linha com ¬¬A não basta para aplicar PI. Um bloco de A até ⊥ justifica ¬A por ¬I.',
  ],
}
function Rules({ system }: { system: Profile }) {
  return (
    <>
      {rulesFor(system).map((rule) => {
        const [name, positive, negative] =
          system === PT && rule === '¬ Elim'
            ? [
                'Eliminação da negação',
                'De ¬A e A, conclua ⊥. Pode clicar nas linhas em qualquer ordem.',
                'Uma única linha com ¬¬A não permite concluir A por ¬E neste sistema. Também não basta citar ¬A e B para obter ⊥.',
              ]
            : examples[rule]
        return (
          <details key={system + rule} className="rule-help">
            <summary>
              <b>{ruleLabel(system, rule)}</b>
              {name}
            </summary>
            <p>
              <strong>Exemplo.</strong> {positive}
            </p>
            <p>
              <strong>Erro frequente.</strong> {negative}
            </p>
          </details>
        )
      })}
    </>
  )
}
export function Guide({ profile, insertion }: { profile: Profile; insertion: boolean }) {
  const [system, choose] = useState(profile)
  const touch = hasTouch()
  return (
    <div className="guide">
      {touch && (
        <details className="touch-guide" open>
          <summary>Edição pelo toque</summary>
          <p>
            Toque na fórmula para posicionar o cursor. Com o teclado virtual bloqueado, use os três
            botões junto ao zoom.
          </p>
          <ul>
            <li>
              <ChevronLeft aria-hidden="true" /> Mova o cursor uma posição para a esquerda.
            </li>
            <li>
              <ChevronRight aria-hidden="true" /> Mova o cursor uma posição para a direita.
            </li>
            <li>
              <Delete aria-hidden="true" /> Apague a seleção ou o caractere à esquerda do cursor.
            </li>
            <li>
              <KeyboardOff aria-hidden="true" /> Teclado bloqueado. Toque para digitar na fórmula.
            </li>
            <li>
              <Keyboard aria-hidden="true" /> Teclado liberado. Toque para fechá-lo e bloquear.
            </li>
          </ul>
          <p>
            O teclado físico e os botões continuam funcionando nos dois casos. Nos formulários, digite
            normalmente.
          </p>
        </details>
      )}
      <details open>
        <summary>Por onde começar?</summary>
        <p>
          Recebeu uma atividade? Use <b>Abrir prova</b> e escolha o arquivo <kbd>.json</kbd>. Clique no
          nome ao lado do cadeado para consultar as regras e as condições da atividade.
        </p>
        <p>
          Em <b>Escolher exercício</b>, escolha um dos seis níveis, com cinco exercícios cada. A série{' '}
          <b>Complementares</b> conserva os 24 exercícios da versão 1.2.0 na mesma ordem. Selecione o
          enunciado e clique em <b>Começar</b>. Em <b>Insira seu argumento</b>, escreva uma premissa por
          linha e a conclusão. Para demonstrar um teorema, deixe as premissas em branco.
        </p>
        <p>
          Se já estiver trabalhando, use <b>Arquivo › Novo exercício…</b> para iniciar outra tentativa.
        </p>
      </details>
      <details className="tutorial">
        <summary>Faça uma primeira prova</summary>
        <p>
          Suponha que você tenha duas premissas, P → Q e P. O que lhe permite concluir Q? A primeira
          afirma que se P, então Q. A segunda afirma P. Para justificar Q por eliminação do condicional,
          cite as duas.
        </p>
        <ol>
          <li>
            Na tela inicial, escolha <b>Insira seu argumento</b>. Em <b>Premissas</b>, digite{' '}
            <kbd>p*iq</kbd>, pressione Enter e digite <kbd>p</kbd>. Em <b>Conclusão</b>, digite{' '}
            <kbd>q</kbd>. Mantenha as regras disponíveis e clique em <b>Começar</b>.
          </li>
          <li>
            As premissas já estão nas linhas 1 e 2. Na linha 3, escreva <b>Q</b>.
          </li>
          <li>
            Na mesma linha, escolha <b>Regra › Elim › →</b>.
          </li>
          <li>
            Clique nos números <b>1</b> e <b>2</b> para citar as duas premissas.
          </li>
          <li>
            Use <b>Verificar passo</b> para conferir a aplicação da regra. Depois, <b>Verificar prova</b>{' '}
            para conferir a demonstração inteira.
          </li>
        </ol>
        <p>
          E se a segunda premissa fosse Q? De P → Q e Q você não poderia concluir P por essa regra. Teria
          o consequente do condicional. Para usar a eliminação do condicional, você precisa do
          antecedente.
        </p>
      </details>
      <details>
        <summary>Como escrever e corrigir uma linha?</summary>
        <p>
          Clique na <b>fórmula</b> para editá-la e no <b>número</b> de uma linha anterior para citá-la.
          Clique de novo no número para retirar a citação. Use a <b>margem à esquerda do número</b> ou ↑
          e ↓ para mudar de linha sem citar. A linha azul continua em foco mesmo sem o cursor na fórmula.
          Os comandos de edição atuam nessa linha. Uma faixa branca separa citações vizinhas em verde.
          Cada subprova citada forma uma seleção contínua.
        </p>
        <p>
          Digite <kbd>p12</kbd> para P₁₂. A barra oferece as letras do argumento. Você pode digitar
          outras letras, usar os botões ou combinar os dois meios. Parênteses, colchetes e chaves servem
          para agrupar. Se misturar conectivos binários, indique o agrupamento.
        </p>
        <p>
          Use <kbd>*n</kbd> ¬, <kbd>*e</kbd> ∧, <kbd>*o</kbd> ∨, <kbd>*i</kbd> →, <kbd>*b</kbd> ↔ e{' '}
          <kbd>*a</kbd> ⊥. Também pode digitar <kbd>-&gt;</kbd> e <kbd>&lt;-&gt;</kbd>. Veja as demais
          teclas em <b>Atalhos</b>.
        </p>
        {!touch && (
          <p>
            No tablet, toque na fórmula para posicionar o cursor. Com o teclado virtual desligado, use ‹
            e › para ajustar a posição e ⌫ para apagar a seleção ou o caractere anterior. Toque no
            teclado junto ao zoom para ativá-lo ou dispensá-lo. O teclado físico continua disponível. Nos
            formulários, digite normalmente.
          </p>
        )}
        <p>
          Em <b>Regra</b>, escolha Intro ou Elim e depois o símbolo. Reit aparece diretamente. O × retira
          a regra. Para apagar a linha use <b>Excluir passo</b>. Na hipótese, <b>Excluir subprova</b>{' '}
          retira o bloco inteiro. Use <b>Editar › Desfazer</b> para recuperar uma alteração.
        </p>
        <p>
          Pressione <kbd>Esc</kbd> ou clique no fundo da prova para alternar entre edição e visualização.
          Em uma tela estreita, role a prova horizontalmente para ver as justificações.
        </p>
      </details>
      <details>
        <summary>Quando usar uma subprova?</summary>
        <p>
          Para demonstrar P → Q, use <b>Nova subprova</b> e escreva P como hipótese. Ao obter Q, use{' '}
          <b>Encerrar subprova</b>. Se já houver um passo externo depois do bloco, passar a ele também
          encerra a subprova.
        </p>
        <p>
          Se apagar o passo que vinha logo depois da subprova, volte à última linha dela e use{' '}
          <b>Encerrar subprova</b> outra vez. Você sai um nível. Se faltar um passo nesse nível, o editor
          abre espaço para escrevê-lo.
        </p>
        <p>
          Na linha externa escreva P → Q e escolha <b>Regra › Intro › →</b>. Clique no número de qualquer
          linha do bloco. Confira se apareceu o intervalo inteiro. É a passagem da hipótese ao resultado
          que justifica o condicional.
        </p>
      </details>
      <details>
        <summary>O que o editor pode preencher?</summary>
        <p>
          Confira o modo de preenchimento nas condições da atividade. Em <b>Ao verificar</b>, deixe a
          fórmula em branco, escolha a regra, cite os suportes e verifique o passo. Em <b>Imediato</b>,
          observe a sugestão de ∧ Intro. Pode citar mais linhas antes de aceitá-la. Em{' '}
          <b>Desabilitado</b>, escreva a fórmula.
        </p>
        <p>
          Em <b>Imediato</b>, deixe a fórmula em branco e escolha ∧ Intro. Cite primeiro a linha de A e
          depois a de B. A sugestão será A ∧ B, na ordem dos cliques. Em ∧ Elim, quando houver destaque
          em A ∧ B, toque no componente que deseja extrair, A ou B. Em ∨ Intro e ⊥ Elim, escreva a
          conclusão desejada.
        </p>
      </details>
      <details>
        <summary>Como saber se terminei?</summary>
        <p>
          Use <b>Verificar prova</b>. <b>Demonstrada</b> indica que você obteve a conclusão no nível
          principal. Ainda pode haver uma linha incorreta, uma subprova aberta ou passos sobrando depois
          da demonstração.
        </p>
        <p>
          Se aparecer <b>Exercício em aberto</b>, clique em <b>Revisar</b>. Com <b>Prova verificada</b>,
          você terminou. Pode conservar passos intermediários dispensáveis.
        </p>
        <p>
          Se a meta é uma conjunção, o editor aceita outro agrupamento dos mesmos componentes na
          conclusão final, mantidas a ordem e as repetições. Ao aplicar uma regra, respeite o agrupamento
          escrito.
        </p>
      </details>
      <details>
        <summary>Como guardar, retomar ou imprimir?</summary>
        <p>
          Use <b>Salvar</b>, mesmo com a prova incompleta. O editor não salva automaticamente. Se houver
          download, confira o arquivo antes de confirmar. Guarde o <b>.json</b> para continuar com{' '}
          <b>Abrir prova</b> ou <b>Arquivo › Abrir prova…</b>. Verifique a prova novamente ao reabri-la.
        </p>
        <p>
          Para imprimir uma cópia de leitura, escolha <b>Arquivo › Exportar PDF…</b>. Em um argumento
          próprio, o título impresso vem do nome escolhido para o PDF.
        </p>
      </details>
      <details>
        <summary>Como comparar as provas da lei de Peirce?</summary>
        <p>
          Na tela inicial, escolha <b>Ver exemplo de prova</b>. Durante uma atividade, use{' '}
          <b>Prova › Exemplo de prova</b>. Troque o sistema antes de editar para comparar as duas
          demonstrações de ((A → B) → A) → A.
        </p>
        <p>
          Na linha 1, supomos (A → B) → A. Queremos obter A. Para isso, supomos ¬A na linha 2. Na
          subprova 3–5, supomos A, obtemos ⊥ com a linha 2 e daí extraímos B. Isso justifica A → B na
          linha 6.
        </p>
        <p>
          Por que a linha 7 cita 1 e 6? A hipótese A da linha 3 já está fora de alcance. Obtemos A
          por eliminação do condicional. Com ¬A da linha 2, chegamos a ⊥ na linha 8.
        </p>
        <p>
          O que se pode concluir da subprova <b>2–8</b>?
        </p>
        <p>
          <b>LPL.</b> Na linha 9, ¬ Intro dá ¬¬A. Na linha 10, ¬ Elim dá A. Na linha 11, → Intro encerra
          a demonstração citando 1–10.
        </p>
        <p>
          <b>
            <SystemName profile={PT} />.
          </b>{' '}
          Na linha 9, PI dá A diretamente. Na linha 10, →I encerra a demonstração citando 1–9.
        </p>
      </details>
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

      <h3>Consulta de regras</h3>
      <div className="problem-mode">
        {([LPL, PT] as const).map((s) => (
          <button key={s} aria-pressed={system === s} onClick={() => choose(s)}>
            <SystemName profile={s} />
          </button>
        ))}
      </div>
      <p>
        Esta escolha muda apenas a consulta. A atividade pode restringir as regras disponíveis. Reit está
        sempre disponível.
      </p>
      <p>
        {system === PT
          ? 'I e E abreviam Intro e Elim. Em →E, o condicional aparece primeiro. Em ∧I, as linhas aparecem na ordem do primeiro uso quando ela é determinada.'
          : 'As referências aparecem na ordem dos cliques.'}
      </p>
      <Rules system={system} />
      <Credits />
      <small>
        Provas {release} · Sistema em uso · <SystemName profile={profile} />
      </small>
    </div>
  )
}
