#requires -Version 7.4
[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidateSet('Init','Preflight','Build','Migrate','Start','Open','Bootstrap','Status','Stop','Down','Backup','RestoreTest','Smoke','EmailSmoke','UiSmoke','PixSmoke','PixDemo','PixReceive','PixCleanup','Cleanup')]
    [string]$Action,
    [switch]$Disposable,
    [switch]$TrustCertificate,
    [switch]$NoBrowser,
    [switch]$UseBuiltImage
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$pix = $Action -in 'PixSmoke','PixDemo','PixReceive','PixCleanup'
if ($pix -and (!$Disposable -or $TrustCertificate)) { throw 'A demonstração Pix exige -Disposable sem confiança de certificado.' }
$project = if ($pix) { 'indicaa2-pix-smoke' } elseif ($Disposable) { 'indicaa2-homologacao-smoke' } else { 'indicaa2-homologacao' }
$private = Join-Path $root $(if ($pix) { '.homologacao-pix-smoke' } elseif ($Disposable) { '.homologacao-smoke' } else { '.homologacao' })
$emptyEnv = Join-Path $private 'compose.env'
$database = 'indicaa2_homologacao'
$ownerLabel = "com.docker.compose.project=$project"
$env:INDICAA2_PRIVATE_DIR = $private
$env:INDICAA2_HOST_PORT = if ($pix) { '19443' } elseif ($Disposable) { '18443' } else { '8443' }
$origin = "https://localhost:$env:INDICAA2_HOST_PORT"

function Invoke-Docker {
    param([string[]]$Arguments, [int]$Timeout = 120, [string]$InputFile, [string]$OutputFile)
    $info = [Diagnostics.ProcessStartInfo]::new('docker')
    $info.UseShellExecute = $false
    $info.RedirectStandardOutput = $true
    $info.RedirectStandardError = $true
    $info.RedirectStandardInput = [bool]$InputFile
    $info.WorkingDirectory = $root
    foreach ($argument in $Arguments) { $info.ArgumentList.Add($argument) }
    $process = [Diagnostics.Process]::Start($info)
    $inputStream = $null
    $outputStream = $null
    try {
        $errorTask = $process.StandardError.ReadToEndAsync()
        $outputTask = if ($OutputFile) {
            $outputStream = [IO.File]::Open($OutputFile, 'CreateNew')
            $process.StandardOutput.BaseStream.CopyToAsync($outputStream)
        } else { $process.StandardOutput.ReadToEndAsync() }
        $inputTask = if ($InputFile) {
            $inputStream = [IO.File]::OpenRead($InputFile)
            $inputStream.CopyToAsync($process.StandardInput.BaseStream)
        }
        $deadline = [Diagnostics.Stopwatch]::StartNew()
        if ($inputTask) {
            if (-not $inputTask.Wait([TimeSpan]::FromSeconds($Timeout))) { throw 'Timeout de entrada Docker.' }
            $process.StandardInput.Close()
        }
        $remaining = [Math]::Max(1, $Timeout * 1000 - $deadline.ElapsedMilliseconds)
        if (-not $process.WaitForExit([int]$remaining)) { throw 'Timeout Docker.' }
        if (-not $outputTask.Wait(5000) -or -not $errorTask.Wait(5000)) { throw 'Timeout lendo saída Docker.' }
        if ($process.ExitCode -ne 0) {
            if ($Arguments -contains 'build') { Write-Host $errorTask.Result }
            if ($Disposable -and -not $OutputFile -and (Test-Path (Join-Path $private 'admin.json'))) {
                $diagnostic = $errorTask.Result + $outputTask.Result
                Test-PrivateOutput $diagnostic
                Write-Host $diagnostic
            }
            throw "Docker falhou ($($process.ExitCode)) em $($Arguments[0])."
        }
        if (-not $OutputFile) { $outputTask.GetAwaiter().GetResult().Trim() }
    } finally {
        if (-not $process.HasExited) { $process.Kill($true); [void]$process.WaitForExit(5000) }
        if ($inputStream) { $inputStream.Dispose() }
        if ($outputStream) { $outputStream.Dispose() }
        $process.Dispose()
    }
}

function Invoke-Compose {
    param([string[]]$Arguments, [int]$Timeout = 120, [string]$InputFile, [string]$OutputFile)
    $overlay = if ($pix) { @('-f',(Join-Path $root 'compose.pix-smoke.yaml')) } elseif (Test-Path -LiteralPath (Join-Path $private 'mailpit-enabled')) { @('-f',(Join-Path $root 'compose.email-smoke.yaml')) } else { @() }
    Invoke-Docker -Arguments (@('compose','--project-name',$project,'--env-file',$emptyEnv,'-f',(Join-Path $root 'compose.yaml')) + $overlay + $Arguments) -Timeout $Timeout -InputFile $InputFile -OutputFile $OutputFile
}

function New-Secret { [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)) }

function Initialize-Private {
    if ($TrustCertificate -and (-not $IsWindows -or $Disposable)) { throw 'Confiança explícita disponível no perfil persistente Windows.' }
    if (Test-Path -LiteralPath $private) { throw 'Diretório privado já existe.' }
    if ($Disposable) {
        foreach ($kind in 'container','network','volume') {
            $flags = if ($kind -eq 'container') { @('-a') } else { @() }
            if (Invoke-Docker -Arguments (@($kind,'ls','-q','--filter',"label=$ownerLabel") + $flags)) {
                throw 'Projeto descartável já existe.'
            }
        }
        $networks = Invoke-Docker -Arguments @('network','ls','--format','{{.Name}}')
        $volumes = Invoke-Docker -Arguments @('volume','ls','--format','{{.Name}}')
        if ("$($project)_loopback" -in ($networks -split '\r?\n') -or "$($project)_private" -in ($networks -split '\r?\n') -or "$($project)_data" -in ($volumes -split '\r?\n')) {
            throw 'Nome Docker reservado já está em uso.'
        }
    }

    [void][IO.Directory]::CreateDirectory($private)
    if (-not $IsWindows) { [IO.File]::SetUnixFileMode($private, 'UserRead,UserWrite,UserExecute') }
    $settings = @{
        MySqlPassword = New-Secret
        JwtKey = New-Secret
        PixKey = New-Secret
        ChargeKey = New-Secret
        EmailTokenKey = New-Secret
        CertificatePassword = New-Secret
    }
    $rootPassword = New-Secret
    [IO.File]::WriteAllText($emptyEnv, '')
    [IO.File]::WriteAllText((Join-Path $private 'application.json'), ($settings | ConvertTo-Json))
    [IO.File]::WriteAllText((Join-Path $private 'mysql-password'), $settings.MySqlPassword)
    [IO.File]::WriteAllText((Join-Path $private 'mysql-root-password'), $rootPassword)
    [IO.File]::WriteAllLines((Join-Path $private 'mysql-client.cnf'),
        @('[client]','user=indicaa2',"password=$($settings.MySqlPassword)",'host=127.0.0.1','protocol=tcp',"database=$database"))
    [IO.File]::WriteAllLines((Join-Path $private 'mysql-root.cnf'), @('[client]','user=root',"password=$rootPassword",'protocol=socket'))

    $key = [Security.Cryptography.RSA]::Create(2048)
    try {
        $request = [Security.Cryptography.X509Certificates.CertificateRequest]::new(
            'CN=localhost', $key, 'SHA256', [Security.Cryptography.RSASignaturePadding]::Pkcs1)
        $san = [Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new()
        $san.AddDnsName('localhost')
        $request.CertificateExtensions.Add($san.Build())
        $oids = [Security.Cryptography.OidCollection]::new()
        [void]$oids.Add([Security.Cryptography.Oid]::new('1.3.6.1.5.5.7.3.1'))
        $request.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509EnhancedKeyUsageExtension]::new($oids, $false))
        $now = [DateTimeOffset]::UtcNow
        $certificate = $request.CreateSelfSigned($now.AddMinutes(-5), $now.AddDays(30))
        try {
            [IO.File]::WriteAllBytes((Join-Path $private 'localhost.pfx'), $certificate.Export('Pfx', $settings.CertificatePassword))
            [IO.File]::WriteAllText((Join-Path $private 'localhost.crt'), $certificate.ExportCertificatePem())
            if ($TrustCertificate) {
                $store = [Security.Cryptography.X509Certificates.X509Store]::new('Root','CurrentUser')
                try { $store.Open('ReadWrite'); $store.Add($certificate) } finally { $store.Dispose() }
            }
        } finally { $certificate.Dispose() }
    } finally { $key.Dispose() }

    if ($Disposable) {
        $admin = @{Name='Administrador fictício'; Email="$([guid]::NewGuid().ToString('N'))@example.invalid"; Password=(New-Secret)}
        [IO.File]::WriteAllText((Join-Path $private 'admin.json'), ($admin | ConvertTo-Json))
        [IO.File]::WriteAllText((Join-Path $private 'disposable-owner'), $project)
    }
}

function Assert-Owned {
    foreach ($resource in @(@('network',"$($project)_private"), @('network',"$($project)_loopback"), @('volume',"$($project)_data"))) {
        $names = Invoke-Docker -Arguments @($resource[0],'ls','--format','{{.Name}}')
        if ($resource[1] -in ($names -split '\r?\n')) {
            $label = Invoke-Docker -Arguments @($resource[0],'inspect','--format','{{index .Labels "com.docker.compose.project"}}',$resource[1])
            if ($label -cne $project) { throw 'Recurso Docker pertence a outro projeto.' }
        }
    }
    $containers = Invoke-Docker -Arguments @('container','ls','-a','--filter',"label=$ownerLabel",'--format','{{.Names}}')
    foreach ($name in ($containers -split '\r?\n' | Where-Object { $_ })) {
        if ($name -cnotmatch "^$project-(mysql|migrate|api|mailpit)-1$") { throw 'Container não previsto no projeto.' }
    }
}

function Remove-Disposable {
    $marker = Join-Path $private 'disposable-owner'
    if (-not $Disposable -or -not (Test-Path -LiteralPath $marker) -or
        [IO.File]::ReadAllText($marker) -cne $project) { throw 'Limpeza exige perfil descartável inicializado por este script.' }
    Assert-Owned
    Invoke-Compose -Arguments @('down','--volumes','--timeout','30') | Out-Null
    foreach ($kind in 'container','network','volume') {
        $flags = if ($kind -eq 'container') { @('-a') } else { @() }
        if (Invoke-Docker -Arguments (@($kind,'ls','-q','--filter',"label=$ownerLabel") + $flags)) {
            throw 'Restaram recursos descartáveis do projeto.'
        }
    }
    foreach ($file in 'compose.env','application.json','localhost.pfx','localhost.crt','admin.json','mysql-password','mysql-root-password','mysql-client.cnf','mysql-root.cnf','mailpit-enabled','disposable-owner') {
        [IO.File]::Delete((Join-Path $private $file))
    }
    [IO.Directory]::Delete($private)
    'Containers, redes e volumes descartáveis restantes: 0.'
}

$mysqlWithCredentials = 'umask 077; f=$(mktemp); trap ''rm -f "$f"'' EXIT; cat /run/secrets/mysql-root.cnf > "$f" && tool=$1 && shift && "$tool" --defaults-extra-file="$f" "$@"'

function Invoke-MySql {
    param([string]$Sql, [string]$Schema = '', [string]$InputFile)
    $args = @('exec','-T')
    if (-not $InputFile) { $args += '--interactive=false' }
    $args += @('mysql','sh','-c',$mysqlWithCredentials,'mysql-admin','mysql','--batch','--skip-column-names')
    if ($Schema) { $args += "--database=$Schema" }
    if ($Sql) { $args += "--execute=$Sql" }
    Invoke-Compose -Arguments $args -InputFile $InputFile
}

function Save-Backup {
    $path = Join-Path $private "backup-$([Guid]::NewGuid().ToString('N')).sql"
    try {
        Invoke-Compose -Arguments @('exec','-T','--interactive=false','mysql','sh','-c',$mysqlWithCredentials,'mysql-admin','mysqldump',
            '--single-transaction','--no-tablespaces','--set-gtid-purged=OFF',$database) -OutputFile $path
    } catch { [IO.File]::Delete($path); throw }
    $path
}

function Test-Restore([string]$Path) {
    $temporary = 'indicaa2_restore_' + [Guid]::NewGuid().ToString('N')
    if ($temporary -cnotmatch '^indicaa2_restore_[0-9a-f]{32}$') { throw 'Nome temporário inválido.' }
    Invoke-MySql -Sql "CREATE DATABASE $temporary CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci" | Out-Null
    try {
        Invoke-MySql -Schema $temporary -InputFile $Path | Out-Null
        $query = "SET SESSION group_concat_max_len=8192; SELECT CONCAT(COUNT(*), ':', SHA2(GROUP_CONCAT(CONCAT_WS(':',ordinal,name,sha256,applied_at) ORDER BY ordinal SEPARATOR '|'),256)) FROM migration_journal WHERE applied_at IS NOT NULL"
        $restored = Invoke-MySql -Schema $temporary -Sql $query
        if ($restored -notmatch '^17:' -or $restored -cne (Invoke-MySql -Schema $database -Sql $query)) {
            throw 'Journal restaurado difere do principal.'
        }
        $query = 'SELECT COUNT(*) FROM usuarios'
        if ((Invoke-MySql -Schema $temporary -Sql $query) -cne (Invoke-MySql -Schema $database -Sql $query)) {
            throw 'Contagem de usuários restaurados divergente.'
        }
    } finally { Invoke-MySql -Sql "DROP DATABASE $temporary" | Out-Null }
    'Backup restaurado e banco temporário removido.'
}

function Invoke-Migrations {
    Invoke-Compose -Arguments @('up','-d','--wait','--wait-timeout','90','mysql') | Out-Null
    Invoke-Compose -Arguments @('up','--no-deps','--exit-code-from','migrate','migrate') -Timeout 150
}

function Start-Environment {
    Invoke-Migrations | Out-Null
    Invoke-Compose -Arguments @('up','-d','--no-build','--wait','--wait-timeout','90','api') | Out-Null
}

function Open-Environment {
    if ($Disposable -and !(Test-Path -LiteralPath (Join-Path $private 'disposable-owner'))) { throw 'Perfil descartável não inicializado por este script.' }
    foreach ($name in 'compose.env','application.json','localhost.pfx','localhost.crt','mysql-password','mysql-root-password','mysql-client.cnf','mysql-root.cnf') {
        if (!(Test-Path -LiteralPath (Join-Path $private $name) -PathType Leaf)) {
            throw 'Perfil local incompleto. Siga a preparação inicial no runbook.'
        }
    }
    try { Invoke-Docker -Arguments @('info','--format','{{.ServerVersion}}') -Timeout 12 | Out-Null }
    catch { throw 'Docker indisponível. Abra o Docker Desktop e aguarde o Engine.' }
    foreach ($image in 'indicaa2-homologacao-api:local','mysql:8.0.46') {
        try { Invoke-Docker -Arguments @('image','inspect','--format','{{.Id}}',$image) -Timeout 10 | Out-Null }
        catch { throw "Imagem local indisponível: $image. Siga a preparação inicial no runbook." }
    }
    Assert-Owned
    Start-Environment
    Wait-Ready 200
    if ($IsWindows -and !$NoBrowser) { Start-Process $origin }
    "IndicA2 disponível em $origin."
}

function Invoke-Bootstrap {
    if (-not $Disposable -and -not (Test-Path -LiteralPath (Join-Path $private 'admin.json'))) {
        $name = Read-Host 'Nome fictício'
        $email = Read-Host 'E-mail fictício'
        $password = Read-Host 'Senha (20 a 72 bytes UTF-8)' -MaskInput
        [IO.File]::WriteAllText((Join-Path $private 'admin.json'), (@{Name=$name;Email=$email;Password=$password} | ConvertTo-Json))
    }
    try {
        Invoke-Compose -Arguments @('run','--rm','--no-deps','-T','bootstrap') | Out-Null
    } finally {
        if (-not $Disposable) { [IO.File]::Delete((Join-Path $private 'admin.json')) }
    }
}

function Request([string]$Path, [hashtable]$Options = @{}) {
    Invoke-WebRequest -Uri "$origin$Path" -SkipCertificateCheck -SkipHttpErrorCheck -TimeoutSec 6 @Options
}

function Assert-Response([string]$Path, [int]$Code) {
    $response = Request $Path
    if ($response.StatusCode -ne $Code) { throw "HTTP inesperado para $Path ($($response.StatusCode))." }
    $response
}

function Wait-Ready([int]$Code) {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    do {
        try { if ((Request '/health/ready').StatusCode -eq $Code) { return } } catch { }
        Start-Sleep -Milliseconds 500
    } while ($timer.Elapsed.TotalSeconds -lt 60)
    throw "Timeout aguardando readiness $Code."
}

function Test-PrivateOutput([string]$Output, [string[]]$Additional = @()) {
    $settings = Get-Content -Raw (Join-Path $private 'application.json') | ConvertFrom-Json -AsHashtable
    $admin = Get-Content -Raw (Join-Path $private 'admin.json') | ConvertFrom-Json
    $sensitive = @($settings.Values) + @($admin.Password, [IO.File]::ReadAllText((Join-Path $private 'mysql-root-password'))) + $Additional
    foreach ($value in $sensitive) {
        if ($value -and $Output.Contains($value, [StringComparison]::Ordinal)) { throw 'Material privado detectado; saída omitida.' }
    }
    if ($Output -match '(?i)Server=mysql;|User ID=indicaa2;|BEGIN (?:RSA |EC )?PRIVATE KEY') { throw 'Configuração privada detectada.' }
}

function Get-Mailpit([string]$Path) {
    $json = Invoke-Compose -Arguments @('exec','-T','--interactive=false','api','curl',
        '--silent','--fail','--max-time','4',"http://mailpit:8025/api/v1/$Path")
    $json | ConvertFrom-Json
}

function Wait-Mail([string]$Subject) {
    $deadline = [DateTimeOffset]::UtcNow.AddSeconds(45)
    do {
        $found = @((Get-Mailpit 'messages').messages | Where-Object Subject -eq $Subject)
        if ($found.Count -gt 1) { throw 'Entrega duplicada no Mailpit.' }
        if ($found.Count -eq 1) { return Get-Mailpit "message/$($found[0].ID)" }
        Start-Sleep -Milliseconds 300
    } while ([DateTimeOffset]::UtcNow -lt $deadline)
    throw 'Entrega esperada não apareceu no Mailpit.'
}

function Test-EmailFlow($Admin, [string]$Jwt) {
    $auth = @{Authorization="Bearer $Jwt"}
    $existing = Request '/api/auth/esqueci-senha' @{Method='Post';ContentType='application/json';Body=(@{email=$Admin.Email}|ConvertTo-Json)}
    $absent = Request '/api/auth/esqueci-senha' @{Method='Post';ContentType='application/json';Body='{"email":"ausente@example.invalid"}'}
    if ($existing.StatusCode -ne 202 -or $absent.StatusCode -ne 202 -or $existing.Content -cne $absent.Content) {
        throw 'Contrato genérico de redefinição divergente.'
    }
    $reset = Wait-Mail 'Redefina sua senha'
    $resetToken = [regex]::Match($reset.Text, ([regex]::Escape($origin) + '/redefinir-senha#([0-9a-f]{64})')).Groups[1].Value
    if (!$resetToken) { throw 'Link de redefinição inválido.' }

    if ((Request '/api/minha-conta/email/confirmacao' @{Method='Post';Headers=$auth}).StatusCode -ne 202) {
        throw 'Solicitação de confirmação falhou.'
    }
    $confirmation = Wait-Mail 'Confirme seu e-mail'
    $confirmToken = [regex]::Match($confirmation.Text, ([regex]::Escape($origin) + '/confirmar-email#([0-9a-f]{64})')).Groups[1].Value
    if (!$confirmToken -or (Request '/api/auth/confirmar-email' @{Method='Post';Headers=@{'X-Conta-Token'=$confirmToken}}).StatusCode -ne 204) {
        throw 'Confirmação falhou.'
    }
    $security = Request '/api/minha-conta/seguranca' @{Headers=$auth}
    if ($security.StatusCode -ne 200 -or !(($security.Content | ConvertFrom-Json).emailConfirmado)) {
        throw 'Confirmação não persistiu.'
    }

    $newPassword = New-Secret
    $data = @{Method='Post';Headers=@{'X-Conta-Token'=$resetToken};ContentType='application/json';Body=(@{senha=$newPassword}|ConvertTo-Json)}
    if ((Request '/api/auth/redefinir-senha' $data).StatusCode -ne 204 -or
        (Request '/api/auth/redefinir-senha' $data).StatusCode -ne 400) { throw 'O token não teve consumo único.' }
    if ((Request '/api/admin/dashboard' @{Headers=$auth}).StatusCode -ne 401) { throw 'JWT anterior ainda aceito.' }
    $login = @{Method='Post';ContentType='application/json';Body=(@{email=$Admin.Email;senha=$Admin.Password}|ConvertTo-Json)}
    if ((Request '/api/auth/login' $login).StatusCode -ne 401) { throw 'Senha antiga ainda aceita.' }
    $login.Body = @{email=$Admin.Email;senha=$newPassword}|ConvertTo-Json
    $newSession = Request '/api/auth/login' $login
    if ($newSession.StatusCode -ne 200) { throw 'Senha nova não autentica.' }
    $session = $newSession.Content | ConvertFrom-Json
    $uid = ([Guid]$session.usuarioId).ToString()
    Invoke-MySql -Schema $database -Sql "INSERT INTO notificacoes_internas(id,tipo,escopo,usuario_id,referencia_id,evento_chave,created_at) VALUES(UUID(),0,0,'$uid',UUID(),'email-smoke-vistoria',UTC_TIMESTAMP(6))" | Out-Null
    Wait-Mail 'Há uma atualização sobre sua vistoria' | Out-Null
    $newAuth = @{Authorization="Bearer $($session.accessToken)"}
    $report = Request '/api/admin/relatorios?tipo=Emails' @{Headers=$newAuth}
    if ($report.StatusCode -ne 200 -or ($report.Content | ConvertFrom-Json).total -ne 3) {
        throw 'Relatório de e-mails inesperado.'
    }
    if ((Request '/api/admin/relatorios/csv?tipo=Emails' @{Headers=$newAuth}).StatusCode -ne 200) { throw 'CSV falhou.' }
    Invoke-Compose -Arguments @('restart','api') | Out-Null
    Wait-Ready 200
    $sent = 'SELECT COUNT(*) FROM email_outbox WHERE status=2'
    $limit = [DateTimeOffset]::UtcNow.AddSeconds(8)
    do {
        if ((Invoke-MySql -Schema $database -Sql $sent) -cne '3' -or (Get-Mailpit 'messages').total -ne 3) {
            throw 'Reinício alterou as entregas confirmadas.'
        }
        Start-Sleep -Milliseconds 500
    } while ([DateTimeOffset]::UtcNow -lt $limit)
    Test-PrivateOutput (Invoke-Compose -Arguments @('logs','--no-color','api','mysql','migrate')) @($Jwt,$session.accessToken,$newPassword,$resetToken,$confirmToken)
    'EmailSmoke aprovado: Mailpit interno, confirmação, consumo único, revogação, jornada e relatórios.'
}

function Invoke-UiFlow {
    $web = Join-Path $root 'src/Web'
    $runner = Join-Path $web 'node_modules/@playwright/test/cli.js'
    if (!(Test-Path -LiteralPath $runner)) { throw 'Instale as dependências web e o Chromium antes de executar UiSmoke.' }
    $env:INDICAA2_UI_ADMIN_FILE = Join-Path $private 'admin.json'
    $env:INDICAA2_UI_OUTPUT_DIR = Join-Path $private 'playwright'
    $env:INDICAA2_UI_ORIGIN = $origin
    Push-Location $web
    try {
        $phases = if ($pix) { @('pix','pix-restart') } else { @('journey','restart') }
        foreach ($phase in $phases) {
            if ($phase -in 'restart','pix-restart') {
                Invoke-Compose -Arguments @('restart','api') | Out-Null
                Wait-Ready 200
            }
            $env:INDICAA2_UI_PHASE = $phase
            # A saída do navegador é privada, inclusive em falha de seletor.
            $env:INDICAA2_UI_HARNESS = if ($pix) { $PSCommandPath } else { '' }
            $filtro = if ($phase -eq 'pix') { @('--grep','jornada operacional real') }
                elseif ($phase -eq 'pix-restart') { @('--grep','dados fictícios após reiniciar') } else { @() }
            $runnerOutput = & node $runner test --config playwright.config.ts @filtro 2>&1
            $runnerCode = $LASTEXITCODE
            $runnerOutput | Where-Object { $_ -is [string] -and $_ -match '^(Chromium: (passed|failed|timedOut|interrupted) \(linha [0-9]+\)|Chromium rede: (ERR_CONNECTION_REFUSED|ERR_CONNECTION_RESET|ERR_CONNECTION_CLOSED|ERR_EMPTY_RESPONSE|ERR_NETWORK_CHANGED|ERR_HTTP2_PROTOCOL_ERROR))\.$' }
            if ($runnerCode) { throw "Playwright falhou na fase $phase. A saída foi omitida para proteger credenciais." }
        }
    } finally {
        Pop-Location
        Remove-Item Env:INDICAA2_UI_ADMIN_FILE,Env:INDICAA2_UI_PHASE,Env:INDICAA2_UI_OUTPUT_DIR,Env:INDICAA2_UI_ORIGIN,Env:INDICAA2_UI_HARNESS -ErrorAction SilentlyContinue
        $fixtureCliente = Join-Path $private 'cliente-ui.json'
        if (Test-Path -LiteralPath $fixtureCliente -PathType Leaf) {
            Remove-Item -LiteralPath $fixtureCliente -Force
        }
        $output = Join-Path $private 'playwright'
        if (Test-Path -LiteralPath $output) {
            $resolved = (Resolve-Path -LiteralPath $output).Path
            if ($resolved -cne [IO.Path]::GetFullPath($output)) { throw 'Diretório descartável inesperado.' }
            Remove-Item -LiteralPath $resolved -Recurse -Force
        }
    }
    'UiSmoke aprovado: Chromium, jornada, axe e persistência após reinício.'
}

function Invoke-Smoke {
    if (-not $Disposable) { throw 'Smoke exige -Disposable.' }
    Initialize-Private
    try {
        if ($Action -eq 'EmailSmoke') { [IO.File]::WriteAllText((Join-Path $private 'mailpit-enabled'), '') }
        Invoke-Compose -Arguments @('config','--quiet') | Out-Null
        if (!$UseBuiltImage) { Invoke-Compose -Arguments @('build','--pull','--no-cache','api') -Timeout 1200 | Out-Null }
        Invoke-Compose -Arguments @('run','--rm','--no-deps','-T','api','--preflight-homologation') | Out-Null
        Invoke-Compose -Arguments @('up','-d','--wait','--wait-timeout','90','mysql') | Out-Null
        Invoke-Compose -Arguments @('up','-d','--no-deps','api') | Out-Null
        Wait-Ready 503
        Assert-Response '/health/live' 200 | Out-Null
        Assert-Owned
        Invoke-Compose -Arguments @('rm','--stop','--force','api') | Out-Null
        Start-Environment
        Wait-Ready 200
        $apiId = Invoke-Compose -Arguments @('ps','-q','api')
        $migrationId = Invoke-Compose -Arguments @('ps','-a','-q','migrate')
        $apiStarted = Invoke-Docker -Arguments @('inspect','--format','{{.State.StartedAt}}',$apiId)
        $migrationFinished = Invoke-Docker -Arguments @('inspect','--format','{{.State.FinishedAt}}',$migrationId)
        if ([DateTimeOffset]::Parse($apiStarted) -lt [DateTimeOffset]::Parse($migrationFinished)) {
            throw 'API iniciou antes da conclusão administrativa.'
        }
        Invoke-Compose -Arguments @('exec','-T','--interactive=false','api','sh','-ec',
            'test "$(id -u)" -ne 0 && ! command -v node && test -z "$(dotnet --list-sdks)" && test ! -e /var/run/docker.sock') | Out-Null
        $live = Assert-Response '/health/live' 200
        $ready = Assert-Response '/health/ready' 200
        if ($live.Content -cne '{"status":"ok"}' -or $ready.Content -cne $live.Content -or
            ($ready.Headers['Cache-Control'] -join ',') -ne 'no-store') { throw 'Contrato de saúde divergente.' }
        $frontendPage = Assert-Response '/' 200
        if ($frontendPage.Content -notmatch '<div id="root">' -or
            ($frontendPage.Headers['X-Content-Type-Options'] -join ',') -ne 'nosniff' -or
            ($frontendPage.Headers['X-Frame-Options'] -join ',') -ne 'DENY' -or
            -not $frontendPage.Headers['Content-Security-Policy']) { throw 'Frontend ou headers inesperados.' }
        foreach ($attempt in 1..2) {
            if ((Assert-Response '/minha-conta' 200).Content -cne $frontendPage.Content) { throw 'Fallback SPA inesperado.' }
        }
        if ((Assert-Response '/api/rota-inexistente' 404).Content -match '<html|id="root"') { throw 'Fallback vazou para API.' }
        $js = [regex]::Match($frontendPage.Content,'src="(/assets/[^"]+\.js)"').Groups[1].Value
        if (-not $js) { throw 'Bundle frontend ausente.' }
        Test-PrivateOutput ((Assert-Response $js 200).Content)

        $admin = Get-Content -Raw (Join-Path $private 'admin.json') | ConvertFrom-Json
        $login = @{Method='Post';ContentType='application/json';Body=(@{email=$admin.Email;senha=(New-Secret)} | ConvertTo-Json)}
        $invalid = Request '/api/auth/login' $login
        if ($invalid.StatusCode -ne 401 -or $invalid.Content -match 'StackTrace|Exception|Password|senha_hash') { throw 'Login inválido inseguro.' }
        Invoke-Bootstrap
        Invoke-Bootstrap
        $login.Body = @{email=$admin.Email;senha=$admin.Password} | ConvertTo-Json
        $session = Request '/api/auth/login' $login
        if ($session.StatusCode -ne 200) { throw 'Login administrativo falhou.' }
        $token = ($session.Content | ConvertFrom-Json).accessToken
        if (-not $token) { throw 'Token administrativo ausente.' }
        if ((Request '/api/admin/dashboard' @{Headers=@{Authorization="Bearer $token"}}).StatusCode -ne 200) { throw 'Dashboard falhou.' }
        Assert-Response '/api/public/indicacoes/codigos/INVALID0' 404 | Out-Null

        if ($Action -eq 'UiSmoke') {
            & $PSCommandPath -Action Open -NoBrowser -Disposable
            Invoke-UiFlow
            return
        }

        if ($Action -eq 'EmailSmoke') {
            $config = Invoke-Compose -Arguments @('config','--format','json') | ConvertFrom-Json
            if (!$config.networks.private.internal -or $config.services.mailpit.ports -or
                @($config.services.mailpit.networks.PSObject.Properties.Name).Count -ne 1 -or
                $config.services.mailpit.networks.PSObject.Properties.Name -notcontains "private") {
                throw 'Isolamento do Mailpit inválido.'
            }
            Test-EmailFlow $admin $token
            return
        }

        $journalQuery = 'SELECT CONCAT(COUNT(*),":",MAX(applied_at)) FROM migration_journal WHERE applied_at IS NOT NULL'
        $journal = Invoke-MySql -Schema $database -Sql $journalQuery
        if ($journal -notmatch '^17:') { throw 'Journal incompleto.' }
        $hash = Invoke-MySql -Schema $database -Sql 'SELECT sha256 FROM migration_journal WHERE ordinal=17'
        try {
            Invoke-MySql -Schema $database -Sql "UPDATE migration_journal SET sha256=REPEAT('0',64) WHERE ordinal=17" | Out-Null
            Wait-Ready 503
            Assert-Response '/health/live' 200 | Out-Null
        } finally { Invoke-MySql -Schema $database -Sql "UPDATE migration_journal SET sha256='$hash' WHERE ordinal=17" | Out-Null }
        Wait-Ready 200

        Invoke-Compose -Arguments @('stop','mysql') | Out-Null
        Wait-Ready 503
        Assert-Response '/health/live' 200 | Out-Null
        Invoke-Compose -Arguments @('up','-d','--wait','--wait-timeout','90','mysql') | Out-Null
        Wait-Ready 200
        Invoke-Compose -Arguments @('restart','api') | Out-Null
        Wait-Ready 200
        Invoke-Compose -Arguments @('stop') | Out-Null
        Start-Environment
        Wait-Ready 200
        if ((Invoke-MySql -Schema $database -Sql $journalQuery) -cne $journal) { throw 'Journal mudou após restart.' }
        if ((Request '/api/auth/login' $login).StatusCode -ne 200) { throw 'Administrador não persistiu.' }

        $backup = Save-Backup
        try {
            Test-PrivateOutput ([IO.File]::ReadAllText($backup))
            Test-Restore $backup
        } finally { [IO.File]::Delete($backup) }
        $config = Invoke-Compose -Arguments @('config','--format','json') | ConvertFrom-Json
        if (-not $config.networks.private.internal -or $config.services.mysql.ports -or
            $config.services.api.ports.Count -ne 1 -or $config.services.api.ports[0].host_ip -ne '127.0.0.1' -or
            -not $config.services.api.read_only -or $config.services.api.privileged) { throw 'Isolamento Compose inválido.' }
        foreach ($setting in 'PagamentoPix__ProcessamentoWorker__Habilitado','RecebimentoPix__ProcessamentoWorker__Habilitado',
            'CashbackPagamentoPreparacaoWorker__Habilitado','RecebimentoPix__Habilitado') {
            if ($config.services.api.environment.$setting -cne 'false') { throw 'Worker ou recebimento habilitado.' }
        }
        foreach ($image in 'indicaa2-homologacao-api:local','mysql:8.0.46') {
            Test-PrivateOutput (Invoke-Docker -Arguments @('history','--no-trunc',$image))
        }
        foreach ($service in 'api','mysql') {
            $id = Invoke-Compose -Arguments @('ps','-q',$service)
            Test-PrivateOutput (Invoke-Docker -Arguments @('inspect',$id))
        }
        Test-PrivateOutput (Invoke-Compose -Arguments @('logs','--no-color','--tail','200')) @($token)
        'Smoke aprovado: HTTPS, SPA, API, journal, autenticação, recuperação, persistência, backup e privacidade.'
    } catch {
        Invoke-Compose -Arguments @('ps','-a') | Write-Output
        try {
            $log = Invoke-Compose -Arguments @('logs','--no-color','--tail','100')
            Test-PrivateOutput $log
            $log -split '\r?\n' | Where-Object { $_ -match 'Migration aplicada:|Falha administrativa|Configuração de homologação inválida|ready for connections' }
        } catch { 'Logs indisponíveis ou omitidos por conterem material privado.' }
        throw
    } finally { Remove-Disposable }
}

if ($Action -eq 'PixCleanup') { Remove-Disposable; return }
if ($Action -eq 'PixReceive') {
    $marker = Join-Path $private 'disposable-owner'
    if (!(Test-Path -LiteralPath $marker -PathType Leaf) -or [IO.File]::ReadAllText($marker) -cne $project) {
        throw 'Demonstração Pix descartável indisponível.'
    }
    Assert-Owned
    Invoke-Compose -Arguments @('exec','-T','--interactive=false','api','dotnet','API.dll','--pix-smoke-receive') -Timeout 40
    return
}
if ($Action -in 'PixSmoke','PixDemo') {
    Initialize-Private
    try {
        $config = Invoke-Compose -Arguments @('config','--format','json') | ConvertFrom-Json
        if (!$config.networks.private.internal -or $config.services.mysql.ports -or
            $config.services.api.ports.Count -ne 1 -or $config.services.api.ports[0].host_ip -ne '127.0.0.1' -or
            $config.networks.loopback.driver_opts.'com.docker.network.bridge.enable_ip_masquerade' -cne 'false' -or
            $config.services.api.build.target -cne 'pix-smoke' -or !$config.services.api.read_only) {
            throw 'Isolamento da demonstração inválido.'
        }
        if (!$UseBuiltImage) {
            # A imagem normal continua sendo usada para migrations e bootstrap.
            Invoke-Docker -Arguments @('compose','--project-name',$project,'--env-file',$emptyEnv,'-f',(Join-Path $root 'compose.yaml'),'build','api') -Timeout 1200 | Out-Null
            Invoke-Compose -Arguments @('build','api') -Timeout 1200 | Out-Null
        }
        Start-Environment
        Wait-Ready 200
        Invoke-Bootstrap
        Assert-Owned
        if ($Action -eq 'PixDemo') {
            "SIMULAÇÃO — NÃO REALIZE PAGAMENTO. Acesse $origin. Credenciais fictícias em $private/admin.json."
            [void](Read-Host 'Pressione Enter quando quiser encerrar e descartar a demonstração')
        } else {
            Invoke-UiFlow
        }
    } finally { Remove-Disposable }
    return
}
if ($Action -eq 'Open') { Open-Environment; return }
if ($Action -eq 'Init') { Initialize-Private; return }
if ($Action -in 'Smoke','EmailSmoke','UiSmoke') { Invoke-Smoke; return }
if (-not (Test-Path -LiteralPath $emptyEnv)) { throw 'Execute Init para preparar a configuração privada.' }

switch ($Action) {
    'Preflight' {
        Invoke-Compose -Arguments @('config','--quiet') | Out-Null
        Invoke-Compose -Arguments @('run','--rm','--no-deps','-T','api','--preflight-homologation')
    }
    'Build' { Invoke-Compose -Arguments @('build','--pull','--no-cache','api') -Timeout 1200 }
    'Migrate' { Invoke-Migrations }
    'Start' { Start-Environment }
    'Bootstrap' { Invoke-Bootstrap }
    'Status' { Invoke-Compose -Arguments @('ps','-a') }
    'Stop' { Assert-Owned; Invoke-Compose -Arguments @('stop','--timeout','30') }
    'Down' { Assert-Owned; Invoke-Compose -Arguments @('down','--timeout','30') }
    'Backup' { Save-Backup }
    'RestoreTest' {
        $backup = Save-Backup
        try { Test-Restore $backup } finally { [IO.File]::Delete($backup) }
    }
    'Cleanup' { Remove-Disposable }
}
