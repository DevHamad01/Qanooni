from __future__ import annotations

import io

import pytest

from app.core.errors import ValidationError
from app.documents.extract import extract_text


async def test_txt_and_csv():
    assert (await extract_text("a.txt", "Salam duniya".encode())).text == "Salam duniya"
    csv = await extract_text("a.csv", b"name,amount\nAli,500\n")
    assert "Ali | 500" in csv.text


async def test_docx():
    import docx

    d = docx.Document()
    d.add_paragraph("Agreement between A and B")
    buf = io.BytesIO()
    d.save(buf)
    out = await extract_text("contract.docx", buf.getvalue())
    assert "Agreement between A and B" in out.text


async def test_scanned_pdf_gives_helpful_error():
    from pypdf import PdfWriter

    w = PdfWriter()
    w.add_blank_page(width=200, height=200)
    buf = io.BytesIO()
    w.write(buf)
    with pytest.raises(ValidationError, match="scanned"):
        await extract_text("scan.pdf", buf.getvalue())


async def test_unsupported_extension():
    with pytest.raises(ValidationError, match="Unsupported"):
        await extract_text("a.exe", b"data")
