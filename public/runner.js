importScripts("python/pyodide.js");
const ready = loadPyodide({ indexURL: new URL("python/", location.href).href });
onmessage = async ({ data }) => {
  try {
    const py = await ready;
    py.globals.set("payload", JSON.stringify(data));
    const result = py.runPython(`
import ast,json,sys
def evaluate(d):
    code=d['code']
    tree=ast.parse(code)
    if len(tree.body)!=1 or not isinstance(tree.body[0],ast.FunctionDef):
        raise ValueError('Genau eine Funktion definieren.')
    f=tree.body[0]
    if f.name!=d['name'] or [a.arg for a in f.args.args]!=d['args'] or f.decorator_list:
        raise ValueError('Funktionskopf aus der Vorlage übernehmen.')
    for node in ast.walk(tree):
        if type(node) not in (ast.Module,ast.FunctionDef,ast.arguments,ast.arg,ast.Return,ast.If,ast.Compare,ast.Name,ast.Load,ast.Store,ast.Assign,ast.Constant,ast.BoolOp,ast.And,ast.Or,ast.UnaryOp,ast.Not,ast.USub,ast.BinOp,ast.Add,ast.Sub,ast.Mult,ast.Div,ast.Lt,ast.LtE,ast.Gt,ast.GtE,ast.Eq,ast.NotEq) or isinstance(node,ast.FunctionDef) and node!=f:
            raise ValueError('Nur Bedingungen, Variablen, Grundrechenarten und return verwenden.')
        if isinstance(node,ast.Constant) and type(node.value) not in (int,float,bool):
            raise ValueError('Nur Zahlen und Wahrheitswerte verwenden.')
    env={'__builtins__':{}}
    exec(compile(tree,'<team>','exec'),env)
    results=[]
    def trace(frame,event,arg):
        if event=='line' and frame.f_code.co_filename=='<team>':
            lines.append(frame.f_lineno)
        return trace
    for case in d['cases']:
        lines=[]
        sys.settrace(trace)
        try:
            v=env[f.name](*case)
        finally:
            sys.settrace(None)
        if type(v)!=bool:
            raise ValueError('Jeder Pfad muss True oder False zurückgeben.')
        results.append([v,lines])
    return json.dumps(results)
evaluate(json.loads(payload))
`);
    postMessage(
      data.request
        ? { request: data.request, results: JSON.parse(result) }
        : JSON.parse(result),
    );
  } catch (e) {
    let s = String(e);
    postMessage({
      request: data.request,
      error:
        s.includes("SyntaxError") || s.includes("IndentationError")
          ? "Syntax prüfen. Achtet auf Doppelpunkt und Einrückung. " +
            (s.match(/line \d+/g)?.pop() || "")
          : s.includes("NameError")
            ? "Unbekannte Variable. Prüft die Schreibweise."
            : s.includes("ZeroDivision")
              ? "Division durch null."
              : s.split("ValueError: ").pop().trim().split("\n").pop() ||
                "Python konnte nicht starten.",
    });
  }
};
