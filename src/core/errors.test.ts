import { describe, expect, it } from "vitest"
import { codigoDoErro, MissingEnvError, RituError } from "./errors"

describe("marca de RituError", () => {
  it("a instância e as subclasses levam a marca global", () => {
    const marca = Symbol.for("ritu.error")
    expect((new RituError("x", "m") as unknown as Record<symbol, unknown>)[marca]).toBe(true)
    expect((new MissingEnvError("A") as unknown as Record<symbol, unknown>)[marca]).toBe(true)
  })
})

describe("MissingEnvError", () => {
  it("é um RituError com código env_ausente", () => {
    const erro = new MissingEnvError("GEMINI_API_KEY")

    expect(erro).toBeInstanceOf(RituError)
    expect(erro.code).toBe("env_ausente")
  })

  it("monta a mensagem com o nome da variável", () => {
    const erro = new MissingEnvError("GEMINI_API_KEY")

    expect(erro.message).toBe("Defina GEMINI_API_KEY no .env.local")
  })

  it("usa o nome da própria classe", () => {
    expect(new MissingEnvError("AUTH_SECRET").name).toBe("MissingEnvError")
  })
})

describe("codigoDoErro", () => {
  it("usa o code de um RituError, também de outra cópia do módulo", () => {
    expect(codigoDoErro(new MissingEnvError("GEMINI_API_KEY"))).toBe("env_ausente")
    const deOutraCopia = Object.assign(new Error("m"), {
      code: "cota",
      [Symbol.for("ritu.error")]: true,
    })
    expect(codigoDoErro(deOutraCopia)).toBe("cota")
  })

  it("usa o nome da classe e nunca a mensagem", () => {
    expect(codigoDoErro(new TypeError("acordei com frio"))).toBe("TypeError")
    const comNome = Object.assign(new Error("x"), { name: "AI_APICallError" })
    expect(codigoDoErro(comNome)).toBe("AI_APICallError")
  })

  it("junta ao nome o código fixo da biblioteca, nunca um code com texto livre", () => {
    const doDriver = Object.assign(new Error("sql.array() is removed"), { code: "ARRAY_REMOVED" })
    expect(codigoDoErro(doDriver)).toBe("Error:ARRAY_REMOVED")
    const doBanco = Object.assign(new Error("x"), { name: "PostgresError", code: "23505" })
    expect(codigoDoErro(doBanco)).toBe("PostgresError:23505")
    const livre = Object.assign(new TypeError("x"), { code: "acordei com frio" })
    expect(codigoDoErro(livre)).toBe("TypeError")
  })

  it("um nome estranho ou algo que não é Error vira desconhecido", () => {
    expect(codigoDoErro(Object.assign(new Error("x"), { name: "acordei com frio" }))).toBe(
      "desconhecido",
    )
    expect(codigoDoErro("texto")).toBe("desconhecido")
    expect(codigoDoErro(undefined)).toBe("desconhecido")
  })
})
