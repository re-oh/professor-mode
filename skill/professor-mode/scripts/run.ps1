param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$ProfessorArgs
)

$ErrorActionPreference = "Stop"

$candidates = @()
if ($env:PROFESSOR_MODE_HOME) {
    $candidates += $env:PROFESSOR_MODE_HOME
}
$candidates += [System.IO.Path]::GetFullPath(
    [System.IO.Path]::Combine($PSScriptRoot, "..", "..", "..")
)
$candidates += [System.IO.Path]::Combine(
    [Environment]::GetFolderPath("UserProfile"),
    ".codex",
    "tools",
    "professor-mode"
)

$project = $null
foreach ($candidate in $candidates) {
    $package = [System.IO.Path]::Combine($candidate, "package.json")
    if ([System.IO.File]::Exists($package)) {
        $metadata = Get-Content -LiteralPath $package -Raw | ConvertFrom-Json
        if ($metadata.name -eq "professor-mode") {
            $project = [System.IO.Path]::GetFullPath($candidate)
            break
        }
    }
}

if (-not $project) {
    throw "Professor Mode project not found. Set PROFESSOR_MODE_HOME to the repository path."
}

Push-Location -LiteralPath $project
try {
    & bun run src/cli.ts @ProfessorArgs
    exit $LASTEXITCODE
}
finally {
    Pop-Location
}
