"""Тестийн файлуудыг дахин үүсгэнэ. Бүх өгөгдөл зохиомол. pip install openpyxl python-docx reportlab pillow"""
from pathlib import Path
import openpyxl, docx
from PIL import Image
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader

out = Path(__file__).parent / "fixtures"
rows = [("Борлуулалтын орлого", 48000000), ("Нийт зардал", 41000000), ("Цалингийн зардал", 12000000),
        ("Түрээсийн зардал", 6000000), ("Бараа материалын зардал", 15000000), ("Маркетингийн зардал", 2000000),
        ("Бусад зардал", 3000000), ("Нийт хөрөнгө", 250000000), ("Нийт өр төлбөр", 90000000), ("Цэвэр ашиг", 7000000)]

wb = openpyxl.Workbook(); ws = wb.active; ws.title = "Орлого"
ws.append(["Жишээ Тест ХХК"]); ws.append(["Тайлант үе: 2026.01.01 - 2026.03.31"]); ws.append(["Үзүүлэлт", "Дүн"])
for r in rows: ws.append(list(r))
wb.save(out / "report.xlsx")

(out / "report.csv").write_text("Үзүүлэлт,Дүн\n" + "".join(f'{k},"{v:,}"\n' for k, v in rows), encoding="utf-8-sig")
(out / "duplicates.csv").write_text("Огноо;Ангилал;Дүн\n2026-01-05;Түрээс;2000000\n2026-01-05;Түрээс;2000000\n2026-02-05;Түрээс;2500000\n", encoding="utf-8")
(out / "bad-values.csv").write_text("Үзүүлэлт,Дүн\nОрлого,тодорхойгүй\nЦалин,1.250\nТүрээс,(500000)\nМаркетинг,$300\nНийт зардал,1000\nБусад зардал,9000\nУтас,99112233\n", encoding="utf-8")

d = docx.Document(); d.add_paragraph("Компанийн нэр: Жишээ Тест ХХК"); d.add_paragraph("(мянган төгрөгөөр)")
t = d.add_table(rows=1, cols=2); t.rows[0].cells[0].text = "Үзүүлэлт"; t.rows[0].cells[1].text = "Дүн"
for k, v in rows:
    c = t.add_row().cells; c[0].text = k; c[1].text = f"{v // 1000:,}"
d.save(out / "report.docx")
docx.Document().save(out / "empty.docx")

pdfmetrics.registerFont(TTFont("DejaVu", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
def pdf(name, **kw):
    return canvas.Canvas(str(out / name), **kw)
def text_page(c):
    c.setFont("DejaVu", 11); c.drawString(50, 800, "Жишээ Тест ХХК"); c.drawString(50, 780, "Тайлант үе: 2026 оны 1-р улирал")
    y = 750
    for k, v in rows:
        c.drawString(50, y, k); c.drawRightString(500, y, f"{v:,}"); y -= 20
    c.drawString(50, y, "Loans: 35,000,000 MNT"); c.showPage()
c = pdf("report.pdf"); text_page(c); c.save()
c = pdf("protected.pdf", encrypt="secret"); text_page(c); c.save()
img = ImageReader(Image.new("RGB", (400, 500), (220, 220, 220)))
c = pdf("scanned.pdf"); c.drawImage(img, 50, 200, 400, 500); c.showPage(); c.save()
c = pdf("mixed.pdf"); text_page(c); c.drawImage(img, 50, 200, 400, 500); c.showPage(); c.save()
