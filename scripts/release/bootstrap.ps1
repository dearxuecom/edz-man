<#
.SYNOPSIS
  edz installer bootstrap (Windows). Fetch -> verify sha256 -> hand off to install.cmd.

.DESCRIPTION
  Structure deliberately mirrors Anthropic's Claude Code bootstrap.ps1: resolve a
  version pointer, download, verify a checksum, then delegate the real work to
  the product's own installer. This script never touches PATH, the browser, or
  the registry itself -- install.cmd does that.

  Five differences from Claude's script, each forced by an edz fact:

  1. The artifact is a ZIP, not a bare exe.
     Release assets contain edz.exe + install.cmd + README.md + the extension zip.
     install.cmd resolves its own directory via %~dp0, so it must run IN PLACE
     next to edz.exe. Hence Expand-Archive into a temp dir, then invoke.
     Claude downloads one self-contained exe and runs `<exe> install`.

  2. Version pointer is GitHub Releases, not a downloads CDN.
     GET /repos/<owner>/<repo>/releases/latest  ->  .tag_name
     NOTE: /releases/latest EXCLUDES drafts and prereleases. A draft Release is
     invisible here until published.

  3. Integrity comes from the `checksums.txt` release asset (sha256sums format:
     "<hex>  <filename>"), not a per-platform manifest.json.

  4. There is no win32-arm64 build. On ARM64 Windows the x64 exe runs under
     emulation. That is reported explicitly instead of silently mislabelled.

  5. The whole body lives in one function and failures `return`, never `exit`.
     A top-level `exit` is fine when the file is executed, but under
     `iex (irm ...)` the text runs INSIDE the user's interactive session and a
     top-level exit would CLOSE THEIR TERMINAL WINDOW on any error. Returning
     keeps the session alive; the process exit code is still propagated when
     the script runs as a file (see the tail). Session-wide preferences
     ($ErrorActionPreference, StrictMode) are set inside the function for the
     same reason: piping must not reconfigure the user's shell.

  Also sets TLS 1.2: Windows PowerShell 5.1 negotiates TLS 1.0/1.1 by default,
  which api.github.com rejects. Without this the script fails on stock 5.1.

.PARAMETER Target
  "latest" (default), or a release tag such as "v0.1.0".
  When invoked via `iex (irm ...)` a positional arg cannot be passed, so
  $env:EDZ_TARGET is honoured as a fallback.

.EXAMPLE
  iex (irm 'https://raw.githubusercontent.com/dearxuecom/edz-man/main/scripts/release/bootstrap.ps1')

.EXAMPLE
  irm https://raw.githubusercontent.com/dearxuecom/edz-man/main/scripts/release/bootstrap.ps1 -OutFile bootstrap.ps1
  .\bootstrap.ps1

.EXAMPLE
  .\bootstrap.ps1 v0.1.0

.EXAMPLE
  $env:EDZ_TARGET = 'v0.1.0'
  iex (irm 'https://raw.githubusercontent.com/dearxuecom/edz-man/main/scripts/release/bootstrap.ps1')

.NOTES
  ASCII-only on purpose: Windows PowerShell 5.1 reads a BOM-less .ps1 in the ANSI
  codepage, so non-ASCII literals would be garbled on a Chinese Windows install.
  The checkmark is emitted via [char]0x2705 rather than a literal glyph.
#>
param(
    [Parameter(Position = 0)]
    [string]$Target = ""
)

function Invoke-EdzBootstrap {
    # Exit code travels through this script-scoped variable, NOT through the
    # function's return value: the function must write its progress straight to
    # the pipeline (Write-Output), and assigning a function call to a variable
    # would swallow every one of those lines.
    $script:EdzBootstrapExitCode = 0
    Set-StrictMode -Version Latest
    $ErrorActionPreference = "Stop"
    $ProgressPreference = 'SilentlyContinue'

    $OWNER = "dearxuecom"
    $REPO = "edz-man"
    # Overridable for testing against a fixture server, and for enterprise mirrors.
    # Do NOT point this at an untrusted host: it decides what binary you install.
    $API = if ($env:EDZ_API) { $env:EDZ_API.TrimEnd('/') } else { "https://api.github.com/repos/$OWNER/$REPO" }
    $DOWNLOAD_DIR = if ($env:EDZ_DOWNLOAD_DIR) { $env:EDZ_DOWNLOAD_DIR } else { "$env:USERPROFILE\.edz\downloads" }
    $Headers = @{
        'Accept'     = 'application/vnd.github+json'
        'User-Agent' = 'edz-bootstrap'
    }

    # --- 0. resolve Target (param wins, then env, then "latest") --------------
    if ([string]::IsNullOrWhiteSpace($Target)) { $Target = $env:EDZ_TARGET }
    if ([string]::IsNullOrWhiteSpace($Target)) { $Target = "latest" }
    $Target = $Target.Trim()

    # Accept only "latest" or a semver-ish tag. Same guard idea as Claude's
    # ValidatePattern, but done at runtime so a piped invocation cannot bypass it.
    if ($Target -notmatch '^(latest|v?\d+\.\d+\.\d+(-[0-9A-Za-z.\-]+)?)$') {
        Write-Output "FATAL: invalid target '$Target'. Use 'latest' or a release tag like 'v0.1.0'."
        $script:EdzBootstrapExitCode = 2
        return
    }

    # --- 1. TLS 1.2 (Windows PowerShell 5.1 defaults to TLS 1.0/1.1) ----------
    try {
        [Net.ServicePointManager]::SecurityProtocol =
            [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    } catch {
        Write-Warning "Could not set TLS 1.2: $_"
    }

    # --- 2. platform: only x64 is built; ARM64 runs it under emulation --------
    if ($env:PROCESSOR_ARCHITECTURE -eq "ARM64") {
        Write-Output "NOTE: no native ARM64 build exists. Installing the x64 build"
        Write-Output "      (runs under Windows-on-ARM emulation)."
    }
    $assetPattern = 'edz-.*-windows-x64\.zip'

    # --- 3. resolve the release -----------------------------------------------
    $release = $null
    $resolveOk = $true
    $resolveErr = $null
    try {
        if ($Target -eq "latest") {
            $release = Invoke-RestMethod -Uri "$API/releases/latest" -Headers $Headers -ErrorAction Stop
        } else {
            $tag = if ($Target.StartsWith("v")) { $Target } else { "v$Target" }
            $release = Invoke-RestMethod -Uri "$API/releases/tags/$tag" -Headers $Headers -ErrorAction Stop
        }
    } catch {
        $resolveOk = $false
        $resolveErr = $_
    }
    if (-not $resolveOk) {
        Write-Output "FATAL: failed to resolve release '$Target': $resolveErr"
        Write-Output ""
        Write-Output "If the HTTP status was 404, the usual causes are:"
        Write-Output "  - the repository is private (anonymous requests get 404, not 403)"
        Write-Output "  - the latest release is still a DRAFT (/releases/latest skips drafts)"
        Write-Output "  - the tag does not exist"
        Write-Output "Release page: https://github.com/$OWNER/$REPO/releases"
        $script:EdzBootstrapExitCode = 1
        return
    }

    if (-not $release.tag_name) {
        Write-Output "FATAL: release payload had no tag_name (got unexpected content)."
        $script:EdzBootstrapExitCode = 1
        return
    }
    $version = $release.tag_name
    Write-Output "Resolved release: $version"

    # --- 4. pick the platform asset -------------------------------------------
    $asset = $release.assets | Where-Object { $_.name -match $assetPattern } | Select-Object -First 1
    if (-not $asset) {
        Write-Output "FATAL: no asset matching '$assetPattern' in release $version."
        $script:EdzBootstrapExitCode = 1
        return
    }

    # checksums.txt is optional-but-expected: warn loudly if a release lacks it.
    $checksumAsset = $release.assets | Where-Object { $_.name -eq "checksums.txt" } | Select-Object -First 1

    New-Item -ItemType Directory -Force -Path $DOWNLOAD_DIR | Out-Null
    $zipPath = "$DOWNLOAD_DIR\$($asset.name)"

    # --- 5. download (zip, then checksums.txt) --------------------------------
    $dlOk = $true
    $dlErr = $null
    try {
        Invoke-WebRequest -Uri $asset.browser_download_url -Headers $Headers -OutFile $zipPath -ErrorAction Stop
    } catch {
        $dlOk = $false
        $dlErr = $_
    }
    if (-not $dlOk) {
        if (Test-Path $zipPath) { Remove-Item -Force $zipPath -ErrorAction SilentlyContinue }
        Write-Output "FATAL: failed to download $($asset.name): $dlErr"
        $script:EdzBootstrapExitCode = 1
        return
    }
    Write-Output "Downloaded $($asset.name) ($([math]::Round($asset.size / 1MB, 2)) MB)"

    $actualChecksum = (Get-FileHash -Path $zipPath -Algorithm SHA256).Hash.ToLower()

    # Fail CLOSED on any verification problem. Two distinct outcomes must not be
    # conflated:
    #   - transport failure fetching checksums.txt  -> cannot verify -> refuse
    #   - checksum mismatch / no entry for asset    -> tampered or broken -> refuse
    # Earlier this block used Write-Error inside a try{} whose catch only warned,
    # and because $ErrorActionPreference is "Stop" the mismatch threw INTO that
    # catch -- so a corrupt download was downgraded to a warning and install
    # proceeded. Verified by fixture test: mismatch printed "Continuing WITHOUT
    # integrity verification" and then ran install.cmd. Do not reintroduce.
    #
    # Only an ABSENT checksums.txt asset is treated as non-fatal (older releases),
    # and even then it is a loud warning plus the observed hash.
    if ($checksumAsset) {
        $sumsPath = "$DOWNLOAD_DIR\checksums-$version.txt"

        $fetchOk = $true
        $fetchErr = $null
        try {
            Invoke-WebRequest -Uri $checksumAsset.browser_download_url -Headers $Headers -OutFile $sumsPath -ErrorAction Stop
        } catch {
            $fetchOk = $false
            $fetchErr = $_
        }

        if (-not $fetchOk) {
            Remove-Item -Force $zipPath, $sumsPath -ErrorAction SilentlyContinue
            Write-Output "FATAL: could not fetch checksums.txt, so integrity cannot be verified."
            Write-Output "       Refusing to install an unverified binary."
            Write-Output "       error: $fetchErr"
            $script:EdzBootstrapExitCode = 1
        return
        }

        $expected = $null
        foreach ($line in Get-Content -Path $sumsPath) {
            # sha256sums format: "<hex><space><space><filename>" (optional '*' binary marker)
            if ($line -match '^\s*([0-9a-fA-F]{64})\s+\*?(.+?)\s*$') {
                if ($matches[2].Trim() -eq $asset.name) { $expected = $matches[1].ToLower(); break }
            }
        }

        Remove-Item -Force $sumsPath -ErrorAction SilentlyContinue

        if (-not $expected) {
            Remove-Item -Force $zipPath -ErrorAction SilentlyContinue
            Write-Output "FATAL: checksums.txt has no entry for $($asset.name)."
            Write-Output "       Refusing to install an unverifiable binary."
            $script:EdzBootstrapExitCode = 1
        return
        }

        if ($actualChecksum -ne $expected) {
            Remove-Item -Force $zipPath -ErrorAction SilentlyContinue
            Write-Output "FATAL: checksum verification FAILED for $($asset.name)"
            Write-Output "       expected $expected"
            Write-Output "       actual   $actualChecksum"
            Write-Output "       The download is corrupt or was tampered with. Not installing."
            $script:EdzBootstrapExitCode = 1
        return
        }

        Write-Output "Checksum OK  $actualChecksum"
    } else {
        Write-Warning "Release $version ships no checksums.txt -- integrity NOT verified."
        Write-Warning "Observed sha256 was $actualChecksum"
    }

    # --- 6. expand and hand off to install.cmd --------------------------------
    $stageDir = "$DOWNLOAD_DIR\stage-$version"
    if (Test-Path $stageDir) { Remove-Item -Recurse -Force $stageDir }

    $installExitCode = 0
    try {
        Expand-Archive -Path $zipPath -DestinationPath $stageDir -Force
        $installer = Join-Path $stageDir "install.cmd"
        if (-not (Test-Path $installer)) {
            Write-Output "FATAL: install.cmd missing from the archive (layout changed?)."
            $installExitCode = 1
        } else {
            Write-Output "Running install.cmd..."
            # install.cmd edits the USER PATH, so it must run in this process tree.
            & cmd.exe /c "`"$installer`""
            # Native exit codes do not trigger $ErrorActionPreference -- capture explicitly.
            $installExitCode = $LASTEXITCODE
        }
    } finally {
        Start-Sleep -Seconds 1
        foreach ($p in @($zipPath, $stageDir)) {
            try { if (Test-Path $p) { Remove-Item -Recurse -Force $p -ErrorAction Stop } }
            catch { Write-Warning "Could not remove temporary item: $p" }
        }
    }

    if ($installExitCode -ne 0) {
        Write-Output "FATAL: installation failed (exit code $installExitCode)"
        $script:EdzBootstrapExitCode = $installExitCode
        return
    }

    # --- 7. done ---------------------------------------------------------------
    Write-Output ""
    Write-Output "$([char]0x2705) edz installed. Open a NEW terminal, then:"
    Write-Output ""
    Write-Output "    edz doctor --json          # full D1-D13 environment check"
    Write-Output "    edz bridge serve --daemon  # start the local bridge"
    Write-Output ""
    Write-Output "Chrome extension: install from the Chrome Web Store (preferred),"
    Write-Output "or load it unpacked from the edz-ads-extension-*.zip in the release."
    Write-Output "Release page: https://github.com/$OWNER/$REPO/releases"
    Write-Output ""
    $script:EdzBootstrapExitCode = 0
    return
}

Invoke-EdzBootstrap
$edzExitCode = $script:EdzBootstrapExitCode

# Propagate the exit code ONLY when executed as a script file. Under
# `iex (irm ...)` this text runs inside the caller's scope: a top-level `exit`
# there would close the user's terminal window (or abort their script). Instead
# we publish the code into $LASTEXITCODE so scripts and humans can check it,
# and leave the session alive.
#
# Discriminator: when run as a file, $MyInvocation.MyCommand.Path IS this file.
# Under iex, $MyInvocation describes the CALLER (interactive prompt or their
# script), whose path never ends in bootstrap.ps1.
$edzRunningAsFile = $false
if ($MyInvocation -and $MyInvocation.MyCommand -and $MyInvocation.MyCommand.Path) {
    if ($MyInvocation.MyCommand.Path -like '*bootstrap.ps1') { $edzRunningAsFile = $true }
}
if ($edzRunningAsFile) {
    exit $edzExitCode
}
$global:LASTEXITCODE = $edzExitCode
