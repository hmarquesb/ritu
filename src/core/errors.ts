// Marca global: `Symbol.for` é o mesmo em toda cópia do módulo (o Next carrega cópias separadas),
// então vale onde `instanceof` falha.
export const MARCA_RITU = Symbol.for("ritu.error")

export class RituError extends Error {
  readonly code: string
  readonly [MARCA_RITU] = true

  constructor(code: string, message: string) {
    super(message)
    this.name = "RituError"
    this.code = code
  }
}

export class MissingEnvError extends RituError {
  constructor(variable: string) {
    super("env_ausente", `Defina ${variable} no .env.local`)
    this.name = "MissingEnvError"
  }
}

// Código seguro para log de um erro inesperado: o `code` de um RituError (pela marca global, que vale
// entre cópias do módulo), senão o nome da classe (TypeError, AI_APICallError...). Nunca a mensagem,
// que pode trazer texto da pessoa.
const NOME_DE_ERRO = /^[A-Za-z][A-Za-z0-9_]{0,39}$/

export function codigoDoErro(e: unknown): string {
  if (!(e instanceof Error)) return "desconhecido"
  const { code, [MARCA_RITU]: marca } = e as { code?: unknown; [MARCA_RITU]?: unknown }
  if (marca === true && typeof code === "string") return code
  return NOME_DE_ERRO.test(e.name) ? e.name : "desconhecido"
}
