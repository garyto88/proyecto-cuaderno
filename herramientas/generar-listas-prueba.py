"""
Crea archivos de lista INVENTADOS en distintos formatos para probar la importación (P17b).
Uso: python3 herramientas/generar-listas-prueba.py   (deja los archivos en herramientas/listas-prueba/)
Los .xls y .ods se hacen convirtiendo con LibreOffice (soffice) si está instalado.
"""
import os, subprocess, random
from openpyxl import Workbook

D = "herramientas/listas-prueba"
os.makedirs(D, exist_ok=True)
random.seed(7)
PAT = ["García", "Hernández", "López", "Martínez", "Pérez", "Sánchez", "Ramírez", "Cruz", "Gómez", "Flores",
       "Díaz", "Reyes", "Morales", "Jiménez", "Ruiz", "Ortiz", "Castillo", "Núñez", "Vázquez", "Domínguez"]
NOM = ["Ana Sofía", "Diego", "María José", "Emiliano", "Itzel", "Santiago", "Camila", "Mateo", "Ximena", "Iker",
       "Valeria", "Leonardo", "Regina", "Sebastián", "Renata", "Ángel", "Fernanda", "Íñigo", "Paola", "Saúl"]

def alumnos(n):
    usados, r = set(), []
    while len(r) < n:
        a = (random.choice(PAT), random.choice(PAT), random.choice(NOM))
        if a in usados: continue
        usados.add(a); r.append(a)
    return sorted(r)

def curp():
    L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    return "".join(random.choice(L) for _ in range(4)) + "110315" + random.choice("HM") + "MSRLT" + "A" + "5"

# 1. Formato tipo control escolar: títulos, CURP, MAYÚSCULAS, pie con total y firma, y una portada.
wb = Workbook(); ws = wb.active; ws.title = "Portada"
ws["A1"] = "LISTA OFICIAL DEL GRUPO"; ws["A2"] = "Documento de ejemplo con datos inventados"
ws2 = wb.create_sheet("Lista 2B")
ws2.append(["SECRETARÍA DE EDUCACIÓN PÚBLICA"]); ws2.append(["SECUNDARIA TÉCNICA EJEMPLO"])
ws2.append(["CICLO ESCOLAR 2026-2027", None, "GRUPO: 2° B"]); ws2.append([])
ws2.append(["NO.", "CURP", "APELLIDO PATERNO", "APELLIDO MATERNO", "NOMBRE(S)", "SEXO"])
lista = alumnos(30)
for i, (p, m, n) in enumerate(lista, 1):
    ws2.append([i, curp(), p.upper(), m.upper(), n.upper(), random.choice("HM")])
ws2.append([]); ws2.append([None, "TOTAL DE ALUMNOS: 30"]); ws2.append([]); ws2.append([None, "NOMBRE Y FIRMA DEL DIRECTOR"])
wb.save(f"{D}/control-escolar-2B.xlsx")

# 2. CSV de Excel en Windows: Windows-1252 y punto y coma, nombre completo en una columna.
filas = ["Núm;Nombre del alumno;Teléfono"] + [f"{i};{p} {m} {n};777{random.randint(1000000,9999999)}" for i, (p, m, n) in enumerate(alumnos(12), 1)]
open(f"{D}/lista-3a-windows.csv", "wb").write(("\r\n".join(filas) + "\r\n").encode("cp1252"))

# 3. CSV UTF-8 con BOM, comas y comillas.
filas = ['Nombre completo,Correo'] + ['"Peña, de la Rosa Ñeli",nr@ejemplo.mx', '"Ruiz ""Toño"" Antonio",ra@ejemplo.mx', 'Ávila Bravo Úrsula,ab@ejemplo.mx']
open(f"{D}/lista-utf8.csv", "w", encoding="utf-8-sig").write("\n".join(filas) + "\n")

# 4. Sin encabezados: tres columnas (paterno, materno, nombre).
wb = Workbook(); ws = wb.active; ws.title = "Hoja1"
for p, m, n in alumnos(8): ws.append([p, m, n])
wb.save(f"{D}/sin-encabezados.xlsx")

# 5. Demasiados alumnos (100).
wb = Workbook(); ws = wb.active; ws.append(["Nombre"])
for i in range(100): ws.append([f"Alumno Prueba {chr(65 + i % 26)}{chr(65 + i // 26)}"])
wb.save(f"{D}/demasiados.xlsx")

# 6. Archivos que no sirven.
open(f"{D}/vacio.csv", "w").close()
open(f"{D}/danado.xlsx", "wb").write(bytes(random.randrange(256) for _ in range(2000)))
open(f"{D}/documento.pdf", "wb").write(b"%PDF-1.4 no es una lista")

# 6b. ".xls" que en realidad es una tabla HTML (así exportan algunos sistemas escolares).
filas = "".join(f"<tr><td>{i}</td><td>{p} {m} {n}</td><td>{random.choice('HM')}</td></tr>" for i, (p, m, n) in enumerate(alumnos(6), 1))
open(f"{D}/exportado-sistema.xls", "w", encoding="utf-8").write(
    '<html><head><meta charset="utf-8"></head><body><table><tr><td colspan="3">Grupo 1° A</td></tr>'
    '<tr><th>No.</th><th>Nombre del Alumno</th><th>Sexo</th></tr>' + filas + '</table></body></html>')

# 6c. La plantilla de la app ya llenada.
from openpyxl import load_workbook
wb = load_workbook("ejemplos/plantilla-lista-alumnos.xlsx")
for i, fila in enumerate(alumnos(5), 1):
    for c, valor in enumerate((i,) + fila, 1):
        wb["Lista"].cell(row=i + 1, column=c, value=valor)
wb.save(f"{D}/plantilla-llena.xlsx")

# 7. Excel 97-2003 (.xls) y LibreOffice (.ods) a partir del de control escolar.
for formato in ("xls", "ods"):
    try:
        subprocess.run(["soffice", "--headless", "--convert-to", formato, "--outdir", D, f"{D}/control-escolar-2B.xlsx"],
                       check=True, capture_output=True, timeout=120)
    except Exception as e:
        print("No se pudo crear", formato, e)
print("\n".join(sorted(os.listdir(D))))
