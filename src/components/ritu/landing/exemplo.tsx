import { textosLanding } from "@config/index"
import { Surface } from "@/components/base/surface"
import { FalaDaPessoa, FalaDoAgente } from "@/components/ritu/conversa/fala"
import { BlocoDeSugestao } from "@/components/ritu/conversa/sugestao"
import type { SugestaoNaTela } from "@/core/conversation/visao"

const T = textosLanding.exemplo

export function ConversaDeExemplo({ sugestoes }: { sugestoes: SugestaoNaTela[] }) {
  return (
    <section aria-labelledby="exemplo" className="flex flex-col items-center gap-6">
      <h2 id="exemplo" className="font-title text-title text-ink">
        {T.titulo}
      </h2>
      <figure className="w-full max-w-prose">
        <Surface
          tone="surface"
          radius="lg"
          shadow="soft"
          padding="md"
          className="flex flex-col gap-5 border border-line"
        >
          <FalaDaPessoa texto={T.pessoa} />
          <FalaDoAgente texto={T.agente} />
          <div className="flex flex-col gap-3">
            {sugestoes.map((s) => (
              <BlocoDeSugestao key={s.posicao} sugestao={s} exemplo />
            ))}
          </div>
          <p className="text-sm text-ink-muted">{T.aviso}</p>
        </Surface>
        <figcaption className="mt-3 text-sm text-ink-muted">{T.nota}</figcaption>
      </figure>
    </section>
  )
}
