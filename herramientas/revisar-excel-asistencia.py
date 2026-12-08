"""Revisa el Excel de asistencia que genera probar-respaldo.js (P19).
Uso: python3 herramientas/revisar-excel-asistencia.py carpeta/asistencia.xlsx"""
import sys
from openpyxl import load_workbook

wb = load_workbook(sys.argv[1])
fallas = []
def ok(cond, msg):
    print(("OK    " if cond else "FALLA ") + msg)
    if not cond: fallas.append(msg)

ok(wb.sheetnames[0] == "2° B" and wb.sheetnames[-1] == "Cómo leerlo" and len(wb.sheetnames) == 3, "hojas: " + ", ".join(wb.sheetnames))
ok(all(c not in wb.sheetnames[1] for c in "[]:*?/\\"), "nombre de hoja sin caracteres prohibidos: " + wb.sheetnames[1])
h = wb["2° B"]
enc = [c.value for c in h[4]]
ok(enc == ["N.°", "Alumno", "01/12/2026", "02/12/2026", "03/12/2026", "Asistencias", "Faltas", "Retardos", "Justificadas", "% asistencia"], "encabezados: " + str(enc))
filas = [[c.value for c in f] for f in h.iter_rows(min_row=5, max_row=7)]
ok(filas[0][:5] == [1, "Ávila Peña Ana", "A", "J", "A"], "Ana: " + str(filas[0]))
ok(filas[1][:5] == [2, "Beltrán Ruiz Luis", "F", "F", "A"] and filas[1][5:9] == [1, 2, 0, 0], "Luis: " + str(filas[1]))
ok(abs(filas[1][9] - 1/3) < 0.01 and h.cell(row=6, column=10).number_format == "0%", "Luis: 33 % con formato de porcentaje")
ok(filas[2][0] == 4 and filas[2][9] == 1, "Eva: número 4 y 100 %")
ok("Todavía no hay listas" in " ".join(str(c.value) for f in wb[wb.sheetnames[1]].iter_rows() for c in f if c.value), "grupo sin listas lo dice")
sys.exit(1 if fallas else 0)
