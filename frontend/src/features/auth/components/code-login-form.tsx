import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'

import { ApiErrorAlert } from '@/components/shared/api-error-alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { errorMessages } from '@/lib/api'

import { useLoginWithCode, useRequestLoginCode } from '../hooks'
import { codeLoginSchema, codeRequestSchema, type CodeLoginValues, type CodeRequestForm } from '../schemas'
import { useCountdown } from '../use-countdown'
import { useSession } from '../use-session'

const RESEND_SECONDS = 60

/** Entrar com um código enviado por e-mail: etapa do e-mail → etapa do código. */
export function CodeLoginForm() {
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [resent, setResent] = useState(false)
  const { signIn } = useSession()
  const requestCode = useRequestLoginCode()
  const loginWithCode = useLoginWithCode()
  const countdown = useCountdown(RESEND_SECONDS)

  const emailForm = useForm<CodeRequestForm>({
    resolver: zodResolver(codeRequestSchema),
    defaultValues: { email: '' },
  })

  const codeForm = useForm<CodeLoginValues>({
    resolver: zodResolver(codeLoginSchema),
    defaultValues: { code: '', keepSignedIn: true },
  })

  const onRequest = emailForm.handleSubmit((values) =>
    requestCode.mutate(
      { email: values.email },
      {
        onSuccess: () => {
          setSentTo(values.email)
          setResent(false)
          codeForm.reset({ code: '', keepSignedIn: codeForm.getValues('keepSignedIn') })
          loginWithCode.reset()
          countdown.restart()
        },
      },
    ),
  )

  const onResend = () => {
    if (!sentTo) return
    requestCode.mutate(
      { email: sentTo },
      {
        onSuccess: () => {
          setResent(true)
          loginWithCode.reset()
          countdown.restart()
        },
      },
    )
  }

  const onLogin = codeForm.handleSubmit((values) => {
    if (!sentTo) return
    loginWithCode.mutate(
      { email: sentTo, code: values.code },
      {
        onSuccess: (data) => signIn(data.tokens.accessToken, data.name, values.keepSignedIn),
        onError: () => {
          codeForm.setValue('code', '')
          codeForm.setFocus('code')
        },
      },
    )
  })

  const backToEmail = () => {
    setSentTo(null)
    setResent(false)
    requestCode.reset()
    loginWithCode.reset()
  }

  if (sentTo === null) {
    return (
      <form onSubmit={onRequest} noValidate className="space-y-6">
        <FieldGroup>
          <Field data-invalid={!!emailForm.formState.errors.email}>
            <FieldLabel htmlFor="code-email">E-mail</FieldLabel>
            <Input
              id="code-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              aria-invalid={!!emailForm.formState.errors.email}
              {...emailForm.register('email')}
            />
            <FieldDescription>Enviaremos um código de 6 números para este e-mail.</FieldDescription>
            <FieldError errors={[emailForm.formState.errors.email]} />
          </Field>
        </FieldGroup>

        {requestCode.isError && <ApiErrorAlert messages={errorMessages(requestCode.error)} />}

        <Button type="submit" className="w-full" size="lg" disabled={requestCode.isPending}>
          {requestCode.isPending && <Loader2 className="animate-spin" aria-hidden />}
          {requestCode.isPending ? 'Enviando...' : 'Enviar código'}
        </Button>
      </form>
    )
  }

  return (
    <form onSubmit={onLogin} noValidate className="space-y-6">
      <div className="space-y-1 text-sm">
        <p>
          Se o e-mail estiver cadastrado, você vai receber um código em instantes. Confira também a caixa de spam.
        </p>
        <p className="text-muted-foreground">
          Enviado para <span className="font-medium text-foreground">{sentTo}</span>
        </p>
      </div>

      <FieldGroup>
        <Controller
          control={codeForm.control}
          name="code"
          render={({ field, fieldState }) => (
            <Field data-invalid={!!fieldState.error}>
              <FieldLabel htmlFor="login-code">Código</FieldLabel>
              <Input
                id="login-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                className="text-center text-lg tracking-[0.5em]"
                aria-invalid={!!fieldState.error}
                name={field.name}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
                ref={field.ref}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        <Controller
          control={codeForm.control}
          name="keepSignedIn"
          render={({ field }) => (
            <Field orientation="horizontal">
              <Checkbox
                id="code-keepSignedIn"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
              />
              <FieldLabel htmlFor="code-keepSignedIn" className="font-normal">
                Manter conectado
              </FieldLabel>
            </Field>
          )}
        />
      </FieldGroup>

      {loginWithCode.isError && <ApiErrorAlert messages={errorMessages(loginWithCode.error)} />}
      {requestCode.isError && <ApiErrorAlert messages={errorMessages(requestCode.error)} />}
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground empty:hidden">
        {resent ? 'Enviamos um novo código.' : ''}
      </p>

      <Button type="submit" className="w-full" size="lg" disabled={loginWithCode.isPending}>
        {loginWithCode.isPending && <Loader2 className="animate-spin" aria-hidden />}
        {loginWithCode.isPending ? 'Entrando...' : 'Entrar'}
      </Button>

      <div className="flex flex-col items-center gap-1 sm:flex-row sm:justify-between">
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={onResend}
          disabled={countdown.remaining > 0 || requestCode.isPending}
        >
          {countdown.remaining > 0 ? `Reenviar em ${countdown.remaining}s` : 'Reenviar código'}
        </Button>
        <Button type="button" variant="link" size="sm" onClick={backToEmail}>
          Usar outro e-mail
        </Button>
      </div>
    </form>
  )
}
