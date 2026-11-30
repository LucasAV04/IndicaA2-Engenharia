import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter'

export default class SafeReporter implements Reporter {
  onTestEnd(test: TestCase, result: TestResult) {
    if (result.status === 'skipped') return
    const frame = result.errors[0]?.stack?.match(/aceite\.spec\.ts:(\d+):\d+/)
    const line = result.errors[0]?.location?.line ?? Number(frame?.[1] ?? test.location.line)
    // Asserções do navegador podem conter credenciais no diagnóstico bruto.
    process.stdout.write(`Chromium: ${result.status} (linha ${line}).\n`)
    const rede = result.errors[0]?.message?.match(/\bnet::(ERR_CONNECTION_REFUSED|ERR_CONNECTION_RESET|ERR_CONNECTION_CLOSED|ERR_EMPTY_RESPONSE|ERR_NETWORK_CHANGED|ERR_HTTP2_PROTOCOL_ERROR)\b/)
    if (rede) process.stdout.write(`Chromium rede: ${rede[1]}.\n`)
  }
}
