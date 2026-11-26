# Recursos de Latín e Grego

Web estática do departamento (carpeta `docs/`, publicada con GitHub Pages).

## Vocabulario

O vocabulario de cada materia ten unha única fonte, que é o ficheiro que se edita a man:

- Latín: `docs/lexico/vocabulario/latin/fonte.md`
- Grego: `docs/lexico/vocabulario/grego/fonte.md`

A web non le o `fonte.md`, senón o JSON que se xera a partir del. Despois de editar, hai que rexeneralo:

```
cd docs/lexico/vocabulario
node core/xerar_json.js          # as dúas materias
node core/xerar_json.js latin    # só latín
```

### Formato dunha entrada

```
- abduco, abducis, abducere, abduxi, abductum: levar fóra, sacar [1BAC]
  1. abducere exercitum: retirar o exército
```

- A liña empeza por `- `, despois o enunciado, dous puntos e o significado.
- As expresións van debaixo, numeradas e con dous espazos diante.
- As remisións escríbense `- abduxi: ver abduco` (na web son ligazóns).
- A etiqueta final `[4ESO]`, `[1BAC]` ou `[2BAC]` indica o **primeiro curso** no que se estuda a palabra. O vocabulario é acumulativo: quen escolle 1.º BAC ve tamén o de 4.º ESO. Sen etiqueta, a palabra só aparece en «Todo».

### Engadir a lista dun curso

```
node core/engadir_lista.js 4ESO lista.txt            # proba: só mostra o informe
node core/engadir_lista.js 4ESO lista.txt --aplicar  # garda os cambios
```

A lista pode ter unha palabra por liña, con ou sen significado (`amo, amas, amare: amar`, `puella - rapaza` ou só `rosa`). O script marca co curso as palabras que xa están, engade as novas que traen significado e deixa nun informe o que hai que decidir a man (homógrafos, palabras sen significado, significados distintos).

### PDF

O PDF completo xérase no Mac con `core/generate_vocab_pdf.sh latin` (ou `grego`). Para imprimir só un curso, na web: escoller o curso e premer «Imprimir».
