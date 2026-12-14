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
// entre cópias do módulo), senão o nome da classe (TypeError, AI_APICallError...) com o código fixo da
// biblioteca quando houver (Error:ARRAY_REMOVED, PostgresError:23505). Nunca a mensagem, que pode trazer
// texto da pessoa.
const NOME_DE_ERRO = /^[A-Za-z][A-Za-z0-9_]{0,39}$/
// Código de biblioteca: só maiúsculas, dígitos e "_" (o do driver Postgres, o SQLSTATE). Com o nome, cabe nos 64 do atributo.
const CODIGO_DE_BIBLIOTECA = /^[A-Z0-9_]{1,23}$/

export function codigoDoErro(e: unknown): string {
  if (!(e instanceof Error)) return "desconhecido"
  const { code, [MARCA_RITU]: marca } = e as { code?: unknown; [MARCA_RITU]?: unknown }
  if (marca === true && typeof code === "string") return code
  if (!NOME_DE_ERRO.test(e.name)) return "desconhecido"
  return typeof code === "string" && CODIGO_DE_BIBLIOTECA.test(code) ? `${e.name}:${code}` : e.name
}
