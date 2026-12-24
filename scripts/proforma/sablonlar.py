"""
Proforma fatura ve fiyat teklifi Excel ve Word şablonlarını (Türkçe / İngilizce) üretir.
Çalıştırma:  python3 scripts/proforma/sablonlar.py public/sablonlar [tr en teklif_tr teklif_en]
Makro yoktur. Excel formülleri src/lib/proforma/index.ts içindeki calcProforma ile aynı hesabı yapar.
"""
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Protection, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.workbook.properties import CalcProperties
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ITEM_FIRST, ITEM_ROWS = 14, 15
ITEM_LAST = ITEM_FIRST + ITEM_ROWS - 1

T = {
    "tr": dict(
        file="proforma-fatura-ornegi",
        sheet="Proforma",
        title="PROFORMA FATURA",
        logo="LOGO\n(Ekle › Resim ile logonu buraya koy)",
        number="Proforma No",
        date="Tarih",
        validity="Geçerlilik",
        currency="Para Birimi",
        currencies="TL,USD,EUR",
        seller="SATICI",
        buyer="ALICI",
        party_hint="Firma adı · Adres · Vergi dairesi / no · Telefon, e-posta",
        cols=["No", "Ürün / Hizmet", "Miktar", "Birim", "Birim Fiyat", "İsk. %", "KDV %", "Tutar"],
        gross="Brüt Toplam",
        line_disc="Satır İskontoları",
        subtotal="Ara Toplam",
        global_disc="Genel İskonto %",
        base="KDV Matrahı",
        vat="KDV",
        grand="GENEL TOPLAM",
        terms=["Teslim Şekli", "Teslim Süresi", "Ödeme Koşulu", "Banka Bilgileri (IBAN)", "Not"],
        sign="Kaşe / İmza",
        disclaimer="Bu belge proforma faturadır; resmî fatura yerine geçmez. Fiyatlar belirtilen geçerlilik süresi içinde geçerlidir.",
        date_fmt="dd.mm.yyyy",
        pct_err=("Geçersiz oran", "0 ile 100 arasında bir oran yaz (örn. 20)."),
        help_sheet="Nasıl Kullanılır",
        help=[
            "Proforma fatura Excel şablonu — nasıl kullanılır?",
            "1. Yeşil zeminli hücreleri doldur; gri hücreler formüldür ve kendiliğinden hesaplanır.",
            "2. Satıcı ve alıcı kutusunda yeni satıra geçmek için Alt+Enter (Mac: Option+Enter) kullan.",
            "3. Her kalem için miktar, birim fiyat, varsa iskonto % ve KDV % yaz. Tutar = Miktar × Birim fiyat × (1 − İskonto % ÷ 100).",
            "4. Genel iskonto % hücresine oran yazarsan ara toplamdan düşülür; KDV iskontolu tutar üzerinden hesaplanır.",
            "5. Para birimini listeden seç (TL, USD, EUR). Genel toplam satırı seçtiğin para birimini gösterir.",
            "6. Logo için: Ekle › Resim. Sayfa A4'e tek sayfa basılacak şekilde ayarlıdır.",
            "Formül hücreleri yanlışlıkla silinmesin diye sayfa şifresiz korunur: Gözden Geçir › Sayfa Korumasını Kaldır ile kapatabilirsin.",
            "Proforma fatura resmî fatura yerine geçmez. Satış gerçekleşince e-Fatura / e-Arşiv fatura düzenlenmelidir.",
            "Online doldurup PDF indirmek için: https://www.bidix.app/proforma-fatura-ornegi",
        ],
        word_cols_w=[1.0, 6.0, 1.6, 1.5, 2.3, 1.4, 1.5, 2.7],
    ),
    "en": dict(
        file="proforma-invoice-template",
        sheet="Proforma Invoice",
        title="PROFORMA INVOICE",
        logo="LOGO\n(Insert › Picture to add your logo)",
        number="Proforma No",
        date="Date",
        validity="Valid Until",
        currency="Currency",
        currencies="TRY,USD,EUR",
        seller="SELLER / EXPORTER",
        buyer="BUYER / CONSIGNEE",
        party_hint="Company name · Address · Tax ID · Phone, e-mail",
        cols=["No", "Description", "Qty", "Unit", "Unit Price", "Disc. %", "VAT %", "Amount"],
        gross="Gross Total",
        line_disc="Line Discounts",
        subtotal="Subtotal",
        global_disc="Discount %",
        base="Taxable Amount",
        vat="VAT",
        grand="TOTAL",
        terms=["Delivery Terms (Incoterms)", "Delivery Time", "Payment Terms", "Bank Details (IBAN / SWIFT)", "Notes"],
        sign="Stamp / Signature",
        disclaimer="This is a proforma invoice and not a tax invoice. Prices are valid for the period stated above.",
        date_fmt="dd/mm/yyyy",
        pct_err=("Invalid rate", "Enter a rate between 0 and 100 (e.g. 20)."),
        help_sheet="How to Use",
        help=[
            "Proforma invoice Excel template — how to use",
            "1. Fill in the green cells; grey cells contain formulas and calculate automatically.",
            "2. In the seller and buyer boxes, press Alt+Enter (Mac: Option+Enter) for a new line.",
            "3. For each line enter quantity, unit price, discount % (optional) and VAT %. Amount = Qty × Unit price × (1 − Discount % ÷ 100).",
            "4. A discount % in the Discount cell is deducted from the subtotal; VAT is calculated on the discounted amount.",
            "5. Choose the currency from the list (TRY, USD, EUR). For exports VAT is usually 0%.",
            "6. To add a logo: Insert › Picture. The sheet is set to print on one A4 page.",
            "The sheet is protected without a password so formulas are not deleted by mistake: Review › Unprotect Sheet.",
            "A proforma invoice is not a tax invoice; the final commercial invoice is issued after the sale.",
            "Fill it in online and download a PDF: https://www.bidix.app/proforma-fatura-ornegi",
        ],
        word_cols_w=[1.0, 6.0, 1.6, 1.5, 2.3, 1.4, 1.5, 2.7],
    ),
}

# Fiyat teklifi şablonları: aynı düzen ve formüller, farklı başlık ve metinler
T["teklif_tr"] = {
    **T["tr"],
    "file": "fiyat-teklifi-ornegi",
    "sheet": "Fiyat Teklifi",
    "title": "FİYAT TEKLİFİ",
    "number": "Teklif No",
    "validity": "Geçerlilik Tarihi",
    "seller": "TEKLİFİ VEREN",
    "buyer": "MÜŞTERİ",
    "terms": ["İş / Teslim Süresi", "Ödeme Koşulları", "Garanti", "Banka Bilgileri (IBAN)", "Not"],
    "disclaimer": "Bu belge bir fiyat teklifidir, fatura yerine geçmez. Teklif, belirtilen geçerlilik tarihine kadar geçerlidir.",
    "help": [
        "Fiyat teklifi Excel şablonu — nasıl kullanılır?",
        *T["tr"]["help"][1:7],
        "Formül hücreleri yanlışlıkla silinmesin diye sayfa şifresiz korunur: Gözden Geçir › Sayfa Korumasını Kaldır ile kapatabilirsin.",
        "Teklifi fatura yerine kullanma; iş kabul edilip tamamlanınca e-Fatura / e-Arşiv fatura düzenlenir.",
        "Online doldurup PDF indirmek için: https://www.bidix.app/fiyat-teklifi-ornegi",
    ],
}
T["teklif_en"] = {
    **T["en"],
    "file": "price-quotation-template",
    "sheet": "Quotation",
    "title": "PRICE QUOTATION",
    "number": "Quotation No",
    "validity": "Valid Until",
    "seller": "FROM",
    "buyer": "TO",
    "terms": ["Lead Time", "Payment Terms", "Warranty", "Bank Details (IBAN / SWIFT)", "Notes"],
    "disclaimer": "This is a price quotation, not an invoice. The quotation is valid until the date stated above.",
    "help": [
        "Price quotation Excel template — how to use",
        *T["en"]["help"][1:7],
        "The sheet is protected without a password so formulas are not deleted by mistake: Review › Unprotect Sheet.",
        "A quotation is not an invoice; the invoice is issued once the job is accepted and delivered.",
        "Fill it in online and download a PDF: https://www.bidix.app/fiyat-teklifi-ornegi",
    ],
}

# Bidix teklif tasarımlarının renkleriyle formüllü Excel şablonları (yalnızca .xlsx)
DESIGNS = {
    "form": ("Teklif Formu", "1F2937", "F9FAFB"),
    "modern": ("Modern", "047857", "F0FDF4"),
    "classic": ("Klasik", "292524", "FAFAF9"),
    "minimal": ("Minimal", "4B5563", "F9FAFB"),
    "corporate": ("Kurumsal", "1E3A5F", "EFF6FF"),
    "elegant": ("Zarif", "92400E", "FFFBEB"),
    "bold": ("Cesur", "C2410C", "FFF7ED"),
}
for _k, (_name, _color, _light) in DESIGNS.items():
    T[f"tasarim_{_k}"] = {
        **T["teklif_tr"],
        "file": f"fiyat-teklifi-sablonu-{_k}",
        "color": _color,
        "light": _light,
        "xlsx_only": True,
    }

GREEN = "047857"
thin = Side(style="thin", color="D1D5DB")
BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
INPUT_FILL = PatternFill("solid", fgColor="F0FDF4")
CALC_FILL = PatternFill("solid", fgColor="F3F4F6")
HEAD_FILL = PatternFill("solid", fgColor=GREEN)
FONT = "Arial"


def f(size=10, bold=False, color="111827", italic=False):
    return Font(name=FONT, size=size, bold=bold, color=color, italic=italic)


def set_theme(t):
    """Tasarım renklerini uygular; renk verilmeyen şablonlar yeşil kalır."""
    global GREEN, INPUT_FILL, HEAD_FILL
    GREEN = t.get("color", "047857")
    INPUT_FILL = PatternFill("solid", fgColor=t.get("light", "F0FDF4"))
    HEAD_FILL = PatternFill("solid", fgColor=GREEN)


def build_xlsx(lang: str, out: Path):
    t = T[lang]
    set_theme(t)
    wb = Workbook()
    ws = wb.active
    ws.title = t["sheet"]
    ws.sheet_view.showGridLines = False
    for col, w in zip("ABCDEFGH", [5, 36, 9, 8, 13, 8, 8, 15]):
        ws.column_dimensions[col].width = w
    for r in range(1, 46):
        for c in "ABCDEFGH":
            ws[f"{c}{r}"].font = f()

    def inp(ref, fmt=None, align="left", wrap=False):
        cell = ws[ref]
        cell.fill = INPUT_FILL
        cell.border = BOX
        cell.protection = Protection(locked=False)
        cell.alignment = Alignment(horizontal=align, vertical="top" if wrap else "center", wrap_text=wrap)
        if fmt:
            cell.number_format = fmt
        return cell

    def calc(ref, formula, fmt="#,##0.00", bold=False, size=10):
        cell = ws[ref]
        cell.value = formula
        cell.fill = CALC_FILL
        cell.border = BOX
        cell.number_format = fmt
        cell.font = f(size, bold)
        cell.alignment = Alignment(horizontal="right", vertical="center")
        return cell

    def merge_box(rng, fill=None):
        ws.merge_cells(rng)
        first, last = rng.split(":")
        from openpyxl.utils.cell import range_boundaries
        c1, r1, c2, r2 = range_boundaries(rng)
        for r in range(r1, r2 + 1):
            for c in range(c1, c2 + 1):
                cell = ws.cell(row=r, column=c)
                cell.border = BOX
                if fill:
                    cell.fill = fill

    # Başlık ve logo alanı
    merge_box("A1:B5")
    ws["A1"].value = t["logo"]
    ws["A1"].font = f(9, color="9CA3AF", italic=True)
    ws["A1"].alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws["A1"].protection = Protection(locked=False)
    ws.merge_cells("D1:H1")
    ws["D1"].value = t["title"]
    ws["D1"].font = f(18, True, GREEN)
    ws["D1"].alignment = Alignment(horizontal="right", vertical="center")
    ws.row_dimensions[1].height = 30
    for i, (key, fmt) in enumerate([("number", None), ("date", t["date_fmt"]), ("validity", None), ("currency", None)]):
        r = 2 + i
        ws.merge_cells(f"E{r}:G{r}")
        ws[f"E{r}"].value = t[key]
        ws[f"E{r}"].font = f(10, color="6B7280")
        ws[f"E{r}"].alignment = Alignment(horizontal="right", vertical="center")
        inp(f"H{r}", fmt, "right").font = f(10, True)
    ws["H5"].value = t["currencies"].split(",")[0]
    dv = DataValidation(type="list", formula1=f'"{t["currencies"]}"', allow_blank=False)
    ws.add_data_validation(dv)
    dv.add("H5")

    # Satıcı / alıcı kutuları
    for col1, col2, key in [("A", "D", "seller"), ("E", "H", "buyer")]:
        ws.merge_cells(f"{col1}7:{col2}7")
        ws[f"{col1}7"].value = t[key]
        ws[f"{col1}7"].font = f(9, True, GREEN)
        merge_box(f"{col1}8:{col2}11", INPUT_FILL)
        c = ws[f"{col1}8"]
        c.protection = Protection(locked=False)
        c.alignment = Alignment(vertical="top", wrap_text=True)
    ws.merge_cells("A12:H12")
    ws["A12"].value = t["party_hint"]
    ws["A12"].font = f(8, color="9CA3AF", italic=True)
    for r in range(8, 12):
        ws.row_dimensions[r].height = 16

    # Kalem tablosu
    hr = ITEM_FIRST - 1
    for c, label in zip("ABCDEFGH", t["cols"]):
        cell = ws[f"{c}{hr}"]
        cell.value = label
        cell.fill = HEAD_FILL
        cell.font = f(9, True, "FFFFFF")
        cell.border = BOX
        cell.alignment = Alignment(horizontal="left" if c in "BD" else "center" if c == "A" else "right", vertical="center", wrap_text=True, indent=1 if c == "D" else 0)
    ws.row_dimensions[hr].height = 22
    pct = DataValidation(type="decimal", operator="between", formula1="0", formula2="100", allow_blank=True)
    pct.errorTitle, pct.error = t["pct_err"]
    pct.showErrorMessage = True
    ws.add_data_validation(pct)
    for r in range(ITEM_FIRST, ITEM_LAST + 1):
        a = ws[f"A{r}"]
        a.value = r - ITEM_FIRST + 1
        a.font = f(9, color="6B7280")
        a.alignment = Alignment(horizontal="center", vertical="center")
        a.border = BOX
        inp(f"B{r}")
        inp(f"C{r}", "#,##0.###", "right")
        inp(f"D{r}").alignment = Alignment(vertical="center", indent=1)
        inp(f"E{r}", "#,##0.00", "right")
        inp(f"F{r}", "General", "right")
        inp(f"G{r}", "General", "right")
        pct.add(f"F{r}")
        pct.add(f"G{r}")
        calc(f"H{r}", f'=IF(N(C{r})*N(E{r})=0,"",N(C{r})*N(E{r})*(1-N(F{r})/100))')
        ws.row_dimensions[r].height = 18

    rng = lambda c: f"{c}{ITEM_FIRST}:{c}{ITEM_LAST}"
    # Toplamlar (sağ) ve koşullar (sol)
    tr0 = ITEM_LAST + 2  # 30
    rows = [
        (t["gross"], f"=SUMPRODUCT({rng('C')},{rng('E')})"),
        (t["line_disc"], f"=H{tr0}-H{tr0 + 2}"),
        (t["subtotal"], f"=SUM({rng('H')})"),
        (t["global_disc"], f"=H{tr0 + 2}*N(G{tr0 + 3})/100"),
        (t["base"], f"=H{tr0 + 2}-H{tr0 + 3}"),
        (t["vat"], f"=SUMPRODUCT({rng('H')},{rng('G')})/100*(1-N(G{tr0 + 3})/100)"),
    ]
    for i, (label, formula) in enumerate(rows):
        r = tr0 + i
        if i == 3:
            ws.merge_cells(f"E{r}:F{r}")
            inp(f"G{r}", "General", "right")
            pct.add(f"G{r}")
        else:
            ws.merge_cells(f"E{r}:G{r}")
        ws[f"E{r}"].value = label
        ws[f"E{r}"].font = f(10, color="4B5563")
        ws[f"E{r}"].alignment = Alignment(horizontal="right", vertical="center")
        calc(f"H{r}", formula)
    gr = tr0 + len(rows)
    ws.merge_cells(f"E{gr}:G{gr}")
    ws[f"E{gr}"].value = f'="{t["grand"]} ("&$H$5&")"'
    ws[f"E{gr}"].font = f(11, True, GREEN)
    ws[f"E{gr}"].alignment = Alignment(horizontal="right", vertical="center")
    calc(f"H{gr}", f"=H{tr0 + 4}+H{tr0 + 5}", bold=True, size=11)
    ws[f"H{gr}"].border = Border(left=thin, right=thin, top=Side(style="medium", color=GREEN), bottom=Side(style="medium", color=GREEN))
    ws.row_dimensions[gr].height = 22

    r = tr0
    for label in t["terms"]:
        ws.merge_cells(f"A{r}:D{r}")
        ws[f"A{r}"].value = label
        ws[f"A{r}"].font = f(8, True, "6B7280")
        ws.row_dimensions[r].height = 13
        merge_box(f"A{r + 1}:D{r + 1}", INPUT_FILL)
        ws[f"A{r + 1}"].protection = Protection(locked=False)
        ws[f"A{r + 1}"].alignment = Alignment(vertical="top", wrap_text=True)
        ws.row_dimensions[r + 1].height = 18
        r += 2
    sr = r + 1
    ws.merge_cells(f"F{sr}:H{sr}")
    ws[f"F{sr}"].value = t["sign"]
    ws[f"F{sr}"].font = f(9, color="6B7280")
    ws[f"F{sr}"].alignment = Alignment(horizontal="center")
    for c in "FGH":
        ws[f"{c}{sr}"].border = Border(top=Side(style="thin", color="9CA3AF"))
    ws.row_dimensions[sr - 1].height = 40
    dr = sr + 2
    ws.merge_cells(f"A{dr}:H{dr}")
    ws[f"A{dr}"].value = t["disclaimer"]
    ws[f"A{dr}"].font = f(8, color="4B5563", italic=True)
    ws[f"A{dr}"].alignment = Alignment(wrap_text=True, vertical="center")
    ws.row_dimensions[dr].height = 24

    # Yazdırma: A4 dikey, tek sayfa
    ws.print_area = f"A1:H{dr}"
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.orientation = "portrait"
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 1
    ws.print_options.horizontalCentered = True
    ws.page_margins.left = ws.page_margins.right = 0.4
    ws.page_margins.top = ws.page_margins.bottom = 0.5
    ws.page_margins.header = ws.page_margins.footer = 0.2

    # Formüller yanlışlıkla silinmesin: şifresiz koruma, biçim ve resim eklemeye izin verilir
    p = ws.protection
    p.sheet = True
    p.formatCells = p.formatColumns = p.formatRows = False
    p.objects = False
    p.selectLockedCells = False
    p.selectUnlockedCells = False

    hs = wb.create_sheet(t["help_sheet"])
    hs.sheet_view.showGridLines = False
    hs.column_dimensions["A"].width = 120
    for i, line in enumerate(t["help"], 1):
        c = hs.cell(row=i * 2 - 1, column=1, value=line)
        c.font = f(13 if i == 1 else 10, i == 1, GREEN if i == 1 else "111827")
        c.alignment = Alignment(wrap_text=True, vertical="top")

    wb.calculation = CalcProperties(fullCalcOnLoad=True)
    wb.properties.title = t["title"].title()
    wb.properties.creator = "Bidix"
    wb.save(out / f"{t['file']}.xlsx")


def shade(cell, hex_color):
    tc = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tc.append(shd)


def para(cell, text, size=9, bold=False, color=None, align=None, italic=False):
    p = cell.paragraphs[0] if cell.paragraphs and not cell.paragraphs[0].text else cell.add_paragraph()
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    if color:
        run.font.color.rgb = RGBColor.from_string(color)
    if align:
        p.alignment = align
    p.paragraph_format.space_after = Pt(0)
    return p


def build_docx(lang: str, out: Path):
    t = T[lang]
    set_theme(t)
    d = Document()
    sec = d.sections[0]
    sec.page_width, sec.page_height = Cm(21), Cm(29.7)
    sec.left_margin = sec.right_margin = Cm(1.5)
    sec.top_margin = sec.bottom_margin = Cm(1.4)
    st = d.styles["Normal"]
    st.font.name = FONT
    st.font.size = Pt(9.5)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    d.core_properties.title = t["title"].title()
    d.core_properties.author = "Bidix"

    head = d.add_table(rows=1, cols=2)
    head.alignment = WD_TABLE_ALIGNMENT.CENTER
    logo, right = head.rows[0].cells
    logo.width, right.width = Cm(7), Cm(11)
    para(logo, t["logo"].replace("\n", " "), 8, color="9CA3AF", italic=True)
    para(right, t["title"], 18, True, GREEN, WD_ALIGN_PARAGRAPH.RIGHT)
    for key in ["number", "date", "validity", "currency"]:
        para(right, f"{t[key]}: ..............................", 9.5, align=WD_ALIGN_PARAGRAPH.RIGHT)
    d.add_paragraph()

    parties = d.add_table(rows=2, cols=2)
    parties.style = "Table Grid"
    for i, key in enumerate(["seller", "buyer"]):
        para(parties.rows[0].cells[i], t[key], 8.5, True, GREEN)
        shade(parties.rows[0].cells[i], "ECFDF5")
        cell = parties.rows[1].cells[i]
        for line in t["party_hint"].split(" · "):
            para(cell, f"{line}: ", 9, color="6B7280").paragraph_format.space_after = Pt(5)
    d.add_paragraph()

    items = d.add_table(rows=1 + 12, cols=8)
    items.style = "Table Grid"
    for i, (label, w) in enumerate(zip(t["cols"], t["word_cols_w"])):
        c = items.rows[0].cells[i]
        para(c, label, 8.5, True, "FFFFFF", WD_ALIGN_PARAGRAPH.LEFT if i in (1, 3) else WD_ALIGN_PARAGRAPH.RIGHT)
        shade(c, GREEN)
    items.autofit = False
    for i, w in enumerate(t["word_cols_w"]):
        items.columns[i].width = Cm(w)
    for r, row in enumerate(items.rows):
        row.height = Cm(0.7)
        for i, w in enumerate(t["word_cols_w"]):
            row.cells[i].width = Cm(w)
        if r:
            para(row.cells[0], str(r), 8.5, color="6B7280", align=WD_ALIGN_PARAGRAPH.CENTER)
    d.add_paragraph()

    bottom = d.add_table(rows=1, cols=2)
    terms, tot = bottom.rows[0].cells
    terms.width, tot.width = Cm(10.5), Cm(7.5)
    for label in t["terms"]:
        para(terms, f"{label}: ", 8.5, True, "6B7280")
        para(terms, "........................................................................", 9, color="D1D5DB")
    tt = tot.add_table(rows=7, cols=2)
    tt.style = "Table Grid"
    for i, label in enumerate([t["gross"], t["line_disc"], t["subtotal"], t["global_disc"].replace(" %", ""), t["base"], t["vat"], t["grand"]]):
        para(tt.rows[i].cells[0], label, 9, i == 6, GREEN if i == 6 else "4B5563")
        tt.rows[i].cells[1].width = Cm(3)
        if i == 6:
            shade(tt.rows[i].cells[0], "ECFDF5")
            shade(tt.rows[i].cells[1], "ECFDF5")
    d.add_paragraph()
    d.add_paragraph()
    sign = d.add_paragraph()
    sign.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r = sign.add_run("______________________________\n" + t["sign"])
    r.font.size = Pt(9)
    r.font.color.rgb = RGBColor.from_string("6B7280")
    note = d.add_paragraph()
    nr = note.add_run(t["disclaimer"])
    nr.italic = True
    nr.font.size = Pt(8)
    nr.font.color.rgb = RGBColor.from_string("4B5563")
    d.save(out / f"{t['file']}.docx")


if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "public/sablonlar")
    out.mkdir(parents=True, exist_ok=True)
    for key in (sys.argv[2:] or T.keys()):
        build_xlsx(key, out)
        if not T[key].get("xlsx_only"):
            build_docx(key, out)
    print("ok", sorted(p.name for p in out.iterdir()))
