// Runs the exported files through Microsoft's own engines:
// the Power Fx interpreter executes the collections, ScriptDom parses the T-SQL.
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.PowerFx;
using Microsoft.PowerFx.Types;
using Microsoft.SqlServer.TransactSql.ScriptDom;

var folder = args.Length > 0 ? args[0] : "acceptance-out";
var failures = 0;
foreach (var path in Directory.GetFiles(folder, "*.json").Order())
{
    var stem = path[..^5];
    var data = JsonDocument.Parse(File.ReadAllText(path)).RootElement;
    try
    {
        var cells = CheckPowerFx(File.ReadAllText(stem + ".fx"), data, stem.EndsWith(".fr") ? "fr-FR" : "en-US");
        Console.WriteLine($"OK    fx  {Path.GetFileName(stem)}: {cells} cells equal");
    }
    catch (Exception error)
    {
        failures++;
        Console.WriteLine($"FAIL  fx  {Path.GetFileName(stem)}: {error.Message[..Math.Min(400, error.Message.Length)]}");
    }
    using var reader = new StreamReader(stem + ".sql");
    new TSql160Parser(true).Parse(reader, out var errors);
    if (errors.Count > 0) failures++;
    Console.WriteLine(errors.Count == 0
        ? $"OK    sql {Path.GetFileName(stem)}"
        : $"FAIL  sql {Path.GetFileName(stem)}: line {errors[0].Line} {errors[0].Message}");
}
return failures == 0 ? 0 : 1;

static bool IsDate(string? text) => text is not null && Regex.IsMatch(text, @"^\d{4}-\d\d-\d\d$");

static FormulaType TypeOf(JsonElement rows, string column)
{
    foreach (var row in rows.EnumerateArray())
    {
        var value = row.GetProperty(column);
        switch (value.ValueKind)
        {
            case JsonValueKind.Number: return FormulaType.Decimal;
            case JsonValueKind.True or JsonValueKind.False: return FormulaType.Boolean;
            case JsonValueKind.String: return IsDate(value.GetString()) ? FormulaType.Date : FormulaType.String;
        }
    }
    return FormulaType.String;
}

static int CheckPowerFx(string script, JsonElement data, string culture)
{
    var config = new PowerFxConfig { MaximumExpressionLength = 10_000_000 };
    config.SymbolTable.EnableMutationFunctions();
    var engine = new RecalcEngine(config);
    foreach (var table in data.EnumerateObject())
    {
        var type = RecordType.Empty();
        foreach (var column in table.Value[0].EnumerateObject())
            type = type.Add(column.Name, TypeOf(table.Value, column.Name));
        engine.UpdateVariable(table.Name, FormulaValue.NewTable(type));
    }
    var options = new ParserOptions(new CultureInfo(culture)) { AllowsSideEffects = true, MaxExpressionLength = 10_000_000 };
    var check = engine.Check(script, options);
    check.ThrowOnErrors();
    var result = check.GetEvaluator().Eval();
    if (result is ErrorValue error) throw new Exception(error.Errors[0].Message);

    var cells = 0;
    foreach (var table in data.EnumerateObject())
    {
        var actual = ((TableValue)engine.GetValue(table.Name)).Rows.ToList();
        if (actual.Count != table.Value.GetArrayLength())
            throw new Exception($"{table.Name}: {actual.Count} rows instead of {table.Value.GetArrayLength()}");
        var index = 0;
        foreach (var row in table.Value.EnumerateArray())
        {
            var record = actual[index++].Value;
            foreach (var column in row.EnumerateObject())
            {
                var found = record.GetField(column.Name).ToObject();
                var text = found switch
                {
                    null => null,
                    DateTime date => date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                    bool flag => flag ? "true" : "false",
                    IFormattable number => Convert.ToDecimal(number).ToString("0.####", CultureInfo.InvariantCulture),
                    _ => found.ToString(),
                };
                var expected = column.Value.ValueKind switch
                {
                    JsonValueKind.Null => null,
                    JsonValueKind.String => column.Value.GetString(),
                    JsonValueKind.Number => column.Value.GetDecimal().ToString("0.####", CultureInfo.InvariantCulture),
                    _ => column.Value.GetRawText(),
                };
                if (text != expected) throw new Exception($"{table.Name}[{index}].{column.Name}: {text} instead of {expected}");
                cells++;
            }
        }
    }
    return cells;
}
