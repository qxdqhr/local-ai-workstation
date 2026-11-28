param([string]$OutputDirectory = (Join-Path $PSScriptRoot 'dist\windows-x64'))
$ErrorActionPreference = 'Stop'
$version = '1.0.4370.26'
$sdk = Join-Path $env:LOCALAPPDATA "LocalAIWorkstation\sdk\WebView2-$version"
$framework = Join-Path $sdk 'lib\net462'
$loader = Join-Path $sdk 'runtimes\win-x64\native\WebView2Loader.dll'
$assemblies = @(
    (Join-Path $framework 'Microsoft.Web.WebView2.Core.dll'),
    (Join-Path $framework 'Microsoft.Web.WebView2.WinForms.dll')
)
if (@($assemblies + $loader | Where-Object { -not (Test-Path -LiteralPath $_) }).Count) {
    New-Item -ItemType Directory -Path $sdk -Force | Out-Null
    $archive = Join-Path $sdk "webview2-$version.zip"
    $url = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg"
    Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $archive
    Expand-Archive -LiteralPath $archive -DestinationPath $sdk -Force
}

$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compiler)) { throw 'The Windows .NET Framework 4.x compiler is required.' }
$output = [IO.Path]::GetFullPath($OutputDirectory)
New-Item -ItemType Directory -Path $output -Force | Out-Null
$exe = Join-Path $output 'LocalAIWorkstation.exe'
$source = Join-Path $PSScriptRoot 'WorkstationDesktop.cs'
$icon = Join-Path $PSScriptRoot 'icon.ico'
$references = @('System.dll', 'System.Core.dll', 'System.Drawing.dll', 'System.Windows.Forms.dll',
    'System.Net.Http.dll', 'System.Web.Extensions.dll') + $assemblies
$referenceArgs = $references | ForEach-Object { "/reference:$_" }
& $compiler /nologo /target:winexe /platform:x64 /codepage:65001 /optimize+ "/out:$exe" "/win32icon:$icon" "/resource:$icon,Workstation.ico" @referenceArgs $source
if ($LASTEXITCODE -ne 0) { throw "Desktop compilation failed ($LASTEXITCODE)." }
Copy-Item -LiteralPath ($assemblies + $loader) -Destination $output -Force
Write-Host "Desktop app built: $exe"
