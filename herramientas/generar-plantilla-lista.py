"""
Genera ejemplos/plantilla-lista-alumnos.xlsx: plantilla para escribir la lista de un grupo
e importarla en "Mis grupos reales" (P17b).
Uso: python3 herramientas/generar-plantilla-lista.py
"""
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation

AZUL = "1F4E79"
CLARO = "E8EFF6"
fuente = "Arial"
borde = Border(bottom=Side(style="thin", color="C9D9EA"))

libro = Workbook()
hoja = libro.active
hoja.title = "Lista"
encabezados = ["N.°", "Apellido paterno", "Apellido materno", "Nombre(s)"]
for c, texto in enumerate(encabezados, start=1):
    celda = hoja.cell(row=1, column=c, value=texto)
    celda.font = Font(name=fuente, bold=True, color="FFFFFF", size=12)
    celda.fill = PatternFill("solid", fgColor=AZUL)
    celda.alignment = Alignment(horizontal="center" if c == 1 else "left", vertical="center")
hoja.row_dimensions[1].height = 24
for fila in range(2, 82):
    for c in range(1, 5):
        celda = hoja.cell(row=fila, column=c)
        celda.font = Font(name=fuente, size=12)
        celda.border = borde
        if c == 1:
            celda.alignment = Alignment(horizontal="center")
            celda.number_format = "0"
for col, ancho in zip("ABCD", [7, 24, 24, 28]):
    hoja.column_dimensions[col].width = ancho
hoja.freeze_panes = "A2"
dv = DataValidation(type="whole", operator="between", formula1="1", formula2="999", allow_blank=True,
                    errorTitle="Número de lista", error="Escribe un número entero de 1 a 999.")
hoja.add_data_validation(dv)
dv.add("A2:A81")

inst = libro.create_sheet("Instrucciones")
lineas = [
    ("Cómo llenar la plantilla:", True),
    ("1. En la hoja «Lista», escribe un alumno por renglón, empezando en el renglón 2.", False),
    ("2. Llena las columnas: N.° (número de lista), Apellido paterno, Apellido materno y Nombre(s).", False),
    ("3. Si no sabes el número de lista, déjalo vacío: la app los numera en orden.", False),
    ("4. No cambies los títulos del renglón 1.", False),
    ("5. Guarda el archivo y súbelo en la app: Grupos → Mis grupos reales → Importar desde Excel.", False),
    ("", False),
    ("Ejemplo de un renglón:   N.° 1  ·  García  ·  López  ·  Ana Sofía", False),
    ("", False),
    ("El archivo se lee en tu celular: no se sube a internet. Solo se guardan el número y el nombre.", False),
]
for i, (texto, titulo) in enumerate(lineas, start=1):
    celda = inst.cell(row=i, column=1, value=texto)
    celda.font = Font(name=fuente, size=14 if titulo else 12, bold=titulo, color=AZUL if titulo else "1B2430")
inst.column_dimensions["A"].width = 100
libro.active = 0
libro.save("ejemplos/plantilla-lista-alumnos.xlsx")
print("ejemplos/plantilla-lista-alumnos.xlsx")
