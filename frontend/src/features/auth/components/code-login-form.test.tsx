import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { bodyOf, fakeToken, mockApi } from '@/test/mock-api'
import { currentLocation, renderApp } from '@/test/render'

const profile = { 'GET /users': { status: 200, body: { name: 'Família Silva', email: 'familia@x.com' } } }
const sent = { 'POST /login/code/request': { status: 204 } }
const loginOk = { status: 200, body: { name: 'Família Silva', tokens: { accessToken: fakeToken() } } }
const invalidCode = { status: 401, body: { errors: ['Código inválido ou expirado. Peça um novo código.'] } }

async function openCodeTab(user = userEvent.setup()) {
  await renderApp('/entrar')
  await user.click(screen.getByRole('tab', { name: 'Código por e-mail' }))
  return user
}

async function requestCodeFor(user: ReturnType<typeof userEvent.setup>, email: string) {
  await user.type(screen.getByLabelText('E-mail'), email)
  await user.click(screen.getByRole('button', { name: 'Enviar código' }))
  return screen.findByLabelText('Código')
}

afterEach(() => {
  vi.useRealTimers()
})

describe('Entrar com código por e-mail', () => {
  it('pede o código, entra e guarda a sessão', async () => {
    const { calls } = mockApi({ ...sent, 'POST /login/code': loginOk, ...profile })
    const user = await openCodeTab()

    const codeInput = await requestCodeFor(user, ' Familia@x.com ')

    expect(
      screen.getByText(/Se o e-mail estiver cadastrado, você vai receber um código em instantes/),
    ).toBeInTheDocument()
    expect(screen.getByText('Familia@x.com')).toBeInTheDocument()
    expect(codeInput).toHaveAttribute('inputmode', 'numeric')
    expect(codeInput).toHaveAttribute('autocomplete', 'one-time-code')

    await user.type(codeInput, '48 29-13')
    expect(codeInput).toHaveValue('482913')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { name: 'Resumo do mês' })).toBeInTheDocument()
    expect(currentLocation()).toBe('/')
    expect(localStorage.getItem('hozelo.session')).not.toBeNull()
    const request = calls.find((c) => c.key === 'POST /login/code/request')!
    const login = calls.find((c) => c.key === 'POST /login/code')!
    expect(bodyOf(request.init)).toEqual({ email: 'Familia@x.com' })
    expect(bodyOf(login.init)).toEqual({ email: 'Familia@x.com', code: '482913' })
  })

  it('valida e-mail e formato do código antes de enviar', async () => {
    const { calls } = mockApi(sent)
    const user = await openCodeTab()

    await user.click(screen.getByRole('button', { name: 'Enviar código' }))
    expect(await screen.findByText('Informe o e-mail.')).toBeInTheDocument()
    await user.type(screen.getByLabelText('E-mail'), 'abc')
    expect(await screen.findByText('Informe um e-mail válido.')).toBeInTheDocument()
    expect(calls).toHaveLength(0)

    await user.clear(screen.getByLabelText('E-mail'))
    const codeInput = await requestCodeFor(user, 'familia@x.com')
    await user.type(codeInput, '123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('O código tem 6 números.')).toBeInTheDocument()
    expect(calls.filter((c) => c.key === 'POST /login/code')).toHaveLength(0)
  })

  it('código errado mostra a mensagem da API e limpa o campo', async () => {
    mockApi({ ...sent, 'POST /login/code': invalidCode })
    const user = await openCodeTab()

    const codeInput = await requestCodeFor(user, 'familia@x.com')
    await user.type(codeInput, '000000')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('Código inválido ou expirado. Peça um novo código.')).toBeInTheDocument()
    expect(codeInput).toHaveValue('')
    expect(currentLocation()).toBe('/entrar')
  })

  it('bloqueio por tentativas mostra a mensagem da API', async () => {
    mockApi({
      ...sent,
      'POST /login/code': {
        status: 429,
        body: { errors: ['Muitas tentativas de login. Tente novamente em alguns minutos.'] },
      },
    })
    const user = await openCodeTab()

    const codeInput = await requestCodeFor(user, 'familia@x.com')
    await user.type(codeInput, '482913')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(
      await screen.findByText('Muitas tentativas de login. Tente novamente em alguns minutos.'),
    ).toBeInTheDocument()
  })

  it('reenvio só é liberado após 60 segundos e avisa o novo envio', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const { calls } = mockApi(sent)
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await openCodeTab(user)

    await requestCodeFor(user, 'familia@x.com')

    expect(screen.getByRole('button', { name: /Reenviar em 60s/ })).toBeDisabled()
    await act(() => vi.advanceTimersByTimeAsync(30_000))
    expect(screen.getByRole('button', { name: /Reenviar em 30s/ })).toBeDisabled()
    await act(() => vi.advanceTimersByTimeAsync(30_000))

    const resend = screen.getByRole('button', { name: 'Reenviar código' })
    expect(resend).toBeEnabled()
    await user.click(resend)

    expect(await screen.findByText('Enviamos um novo código.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Reenviar em 60s/ })).toBeDisabled()
    expect(calls.filter((c) => c.key === 'POST /login/code/request')).toHaveLength(2)
  })

  it('"Usar outro e-mail" volta para a etapa do e-mail com o campo preenchido', async () => {
    mockApi(sent)
    const user = await openCodeTab()

    await requestCodeFor(user, 'familia@x.com')
    await user.click(screen.getByRole('button', { name: 'Usar outro e-mail' }))

    await waitFor(() => expect(screen.getByLabelText('E-mail')).toHaveValue('familia@x.com'))
    expect(screen.getByRole('button', { name: 'Enviar código' })).toBeInTheDocument()
  })

  it('a aba "Com senha" continua sendo a padrão', async () => {
    mockApi({})
    await renderApp('/entrar')

    expect(screen.getByRole('tab', { name: 'Com senha' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByLabelText('Senha')).toBeInTheDocument()
  })
})
