# Open the exported workbooks in Excel and compare every cell with the JSON export.
# Usage: npx vitest run src/core/export, then this script from the repository root.
$ErrorActionPreference = 'Stop'
if (Get-Process EXCEL -ErrorAction SilentlyContinue) { throw 'Close Excel first.' }
$out = Join-Path (Get-Location) 'acceptance-out'
$epoch = [DateTime]::new(1899, 12, 30)
$excel = New-Object -ComObject Excel.Application
$failed = 0
try {
  $excel.DisplayAlerts = $false
  foreach ($file in Get-ChildItem $out -Filter *.xlsx) {
    $json = [IO.File]::ReadAllText([IO.Path]::ChangeExtension($file.FullName, '.json')) | ConvertFrom-Json
    $book = $excel.Workbooks.Open($file.FullName, 0, $true)
    $cells = 0; $wrong = 0
    foreach ($table in $json.PSObject.Properties) {
      $sheet = $book.Worksheets.Item($table.Name)
      # Excel drops a table it cannot read without a word: check that it is there and covers everything.
      $lists = $sheet.ListObjects
      if ($lists.Count -ne 1 -or $lists.Item(1).Name -cne $table.Name -or
        $lists.Item(1).Range.Address() -ne $sheet.UsedRange.Address()) { $wrong++ }
      $values = $sheet.UsedRange.Value2
      if ($values.GetLength(0) -ne $table.Value.Count + 1) { $wrong++ }
      $names = @($table.Value[0].PSObject.Properties.Name)
      $r = 2
      foreach ($row in $table.Value) {
        for ($c = 0; $c -lt $names.Count; $c++) {
          $expected = $row.($names[$c]); $actual = $values[$r, ($c + 1)]
          if ($expected -is [string] -and $expected -match '^\d{4}-\d\d-\d\d$') {
            $expected = ([DateTime]::ParseExact($expected, 'yyyy-MM-dd', $null) - $epoch).TotalDays
          }
          if ($null -ne $expected -and $expected -isnot [string] -and $expected -isnot [bool]) {
            $same = $actual -is [double] -and [Math]::Abs($actual - $expected) -lt 0.00001
          } else { $same = $actual -ceq $expected }
          if (-not $same) { $wrong++ }
          $cells++
        }
        $r++
      }
    }
    $book.Close($false)
    if ($wrong) { $failed++ }
    "$($file.BaseName): $cells cells, $wrong different"
  }
} finally { $excel.Quit() }
exit $failed
