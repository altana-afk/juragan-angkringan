import ast, json, sys, os
root=sys.argv[1]; out={}
for d in ['tools','tests/e2e']:
    for dp,_,fs in os.walk(os.path.join(root,d)):
        if 'node_modules' in dp: continue
        for f in fs:
            if not f.endswith('.py'): continue
            p=os.path.join(dp,f); rel=os.path.relpath(p,root)
            src=open(p,encoding='utf8').read(); t=ast.parse(src)
            syms=[]
            def doc(n): 
                d=ast.get_docstring(n); return (d or '').replace('\n',' ')[:300]
            for n in t.body:
                if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef)):
                    calls=sorted({c.func.id if isinstance(c.func,ast.Name) else c.func.attr for c in ast.walk(n) if isinstance(c,ast.Call) and isinstance(c.func,(ast.Name,ast.Attribute))})
                    syms.append(dict(kind='function',name=n.name,start=n.lineno,end=n.end_lineno,doc=doc(n),params=[dict(name=a.arg,type='',def_='') for a in n.args.args],calls=calls))
                elif isinstance(n,ast.ClassDef):
                    syms.append(dict(kind='class',name=n.name,start=n.lineno,end=n.end_lineno,doc=doc(n)))
                    for m in n.body:
                        if isinstance(m,ast.FunctionDef):
                            syms.append(dict(kind='method',owner=n.name,name=m.name,start=m.lineno,end=m.end_lineno,doc=doc(m),params=[dict(name=a.arg) for a in m.args.args],calls=[]))
            imps=[]
            for n in ast.walk(t):
                if isinstance(n,ast.ImportFrom) and n.module: imps.append(n.module)
                if isinstance(n,ast.Import): imps+= [a.name for a in n.names]
            out[rel]=dict(lines=src.count('\n')+1,header=(ast.get_docstring(t) or '').replace('\n',' ')[:300],symbols=syms,imports=sorted(set(imps)))
json.dump(out,open(sys.argv[2],'w'))
print(len(out))
