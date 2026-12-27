"""Generate formal corporate Indonesian warranty policy PDFs for RAG-Claim.

Outputs (saved in backend/data/pdfs/):
  1. ketentuan_garansi.pdf  (DOC-KG-2026-01, 16 KG-* clauses)
  2. faq_garansi.pdf        (DOC-FAQ-2026-01, 10 FAQ-* clauses)
  3. prosedur_pengajuan.pdf (DOC-PP-2026-01, 7 PP-* clauses)
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Literal

from fpdf import FPDF
from fpdf.enums import XPos, YPos

Category = Literal["matic", "bebek", "sport", "semua"]

COMPANY_NAME = "PT NUSANTARA MOTOR UTAMA TBK"
DIVISION_NAME = "DIVISI LAYANAN PURNA JUAL & JAMINAN MUTU"
EFFECTIVE_DATE = "1 Januari 2026"
REVISION = "Rev. 03"
CLASSIFICATION = "Dokumen Resmi Bengkel (Internal & Pelanggan)"

NAVY = (17, 17, 17)
STEEL_NAVY = (42, 42, 42)
BORDER = (196, 196, 196)
RULE_LIGHT = (226, 226, 226)
TEXT_DARK = (26, 26, 26)
TEXT_MUTED = (96, 96, 96)
WHITE = (255, 255, 255)


@dataclass(frozen=True)
class ClauseSpec:
    code: str
    title: str
    category: Category
    body: str


@dataclass(frozen=True)
class SectionSpec:
    heading: str
    clauses: tuple[ClauseSpec, ...]


@dataclass(frozen=True)
class SummaryTable:
    title: str
    headers: tuple[str, ...]
    col_widths: tuple[float, ...]
    rows: tuple[tuple[str, ...], ...]


@dataclass(frozen=True)
class DocumentSpec:
    filename: str
    doc_number: str
    short_title: str
    full_title: str
    subtitle: str
    intro: str
    summary_table: SummaryTable
    sections: tuple[SectionSpec, ...]
    approval_role: str


class CorporatePolicyPDF(FPDF):
    """Formal corporate A4 policy PDF renderer with RAG-safe clause headers."""

    def __init__(self, spec: DocumentSpec) -> None:
        super().__init__(orientation="P", unit="mm", format="A4")
        self.spec = spec
        self.alias_nb_pages()
        self.set_margins(left=18, top=20, right=18)
        self.set_auto_page_break(auto=True, margin=20)
        self.set_title(spec.full_title)
        self.set_author(COMPANY_NAME)
        self.set_subject(spec.subtitle)

    def header(self) -> None:
        if self.page_no() == 1:
            return
        self.set_y(9)
        self.set_font("Helvetica", "B", 7.5)
        self.set_text_color(*STEEL_NAVY)
        self.cell(
            0,
            5,
            f"{COMPANY_NAME} | {self.spec.doc_number} | {self.spec.short_title}",
            align="L",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        self.set_draw_color(*BORDER)
        self.set_line_width(0.3)
        self.line(18, 15.2, 192, 15.2)
        self.set_y(19)

    def footer(self) -> None:
        self.set_y(-14)
        self.set_draw_color(*BORDER)
        self.set_line_width(0.3)
        self.line(18, self.get_y(), 192, self.get_y())
        self.ln(1.5)
        self.set_font("Helvetica", "", 7.5)
        self.set_text_color(*TEXT_MUTED)
        self.cell(
            132,
            4.5,
            f"Dokumen Resmi Bengkel - {COMPANY_NAME} ({self.spec.doc_number})",
            align="L",
        )
        self.cell(
            42,
            4.5,
            f"Halaman {self.page_no()} dari {{nb}}",
            align="R",
        )

    def draw_cover_header(self) -> None:
        # Clean slim 2mm corporate ink edge bar at very top of page (white editorial letterhead)
        self.set_fill_color(*NAVY)
        self.rect(0, 0, 210, 2.2, style="F")

        # Left: compact solid navy emblem + company identity on crisp white paper
        self.set_fill_color(*NAVY)
        self.rect(18, 11, 9.5, 9.5, style="F")
        self.set_xy(18, 12.6)
        self.set_font("Helvetica", "B", 9.5)
        self.set_text_color(*WHITE)
        self.cell(9.5, 6.2, "NM", align="C")

        self.set_xy(30.5, 11.2)
        self.set_font("Helvetica", "B", 9.8)
        self.set_text_color(*NAVY)
        self.cell(100, 4.8, COMPANY_NAME)

        self.set_xy(30.5, 16.0)
        self.set_font("Helvetica", "", 7.2)
        self.set_text_color(*TEXT_MUTED)
        self.cell(100, 4.0, DIVISION_NAME)

        # Right: aligned document ID & effective date block
        self.set_xy(136, 11.2)
        self.set_font("Helvetica", "B", 8.5)
        self.set_text_color(*NAVY)
        self.cell(56, 4.8, self.spec.doc_number, align="R")

        self.set_xy(136, 16.0)
        self.set_font("Helvetica", "", 7.5)
        self.set_text_color(*TEXT_MUTED)
        self.cell(56, 4.0, f"{REVISION}  |  {EFFECTIVE_DATE}", align="R")

        # Single crisp letterhead separator rule
        self.set_draw_color(*NAVY)
        self.set_line_width(0.45)
        self.line(18, 24.5, 192, 24.5)

        # Editorial document title directly on clean white paper
        self.set_xy(18, 29.5)
        self.set_font("Helvetica", "B", 14.5)
        self.set_text_color(*NAVY)
        self.cell(0, 6.8, self.spec.full_title, new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        self.set_x(18)
        self.set_font("Helvetica", "", 8.8)
        self.set_text_color(*TEXT_MUTED)
        self.cell(0, 5.0, self.spec.subtitle, new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        # Document Control Metadata Grid (clean formal booktabs, zero alternating fills)
        self.ln(3.5)
        total_clauses = sum(len(sec.clauses) for sec in self.spec.sections)
        meta_rows = [
            ("Nomor Dokumen", self.spec.doc_number, "Tanggal Efektif", EFFECTIVE_DATE),
            ("Revisi", REVISION, "Bahasa Sumber", "Bahasa Indonesia (Resmi)"),
            ("Klasifikasi", CLASSIFICATION, "Jumlah Pasal", f"{total_clauses} Pasal Berkode"),
        ]
        self.set_draw_color(*BORDER)
        self.set_line_width(0.35)
        self.line(18, self.get_y(), 192, self.get_y())
        self.ln(0.5)

        for idx, (label_l, val_l, label_r, val_r) in enumerate(meta_rows):
            y_row = self.get_y()
            self.set_font("Helvetica", "B", 7.8)
            self.set_text_color(*STEEL_NAVY)
            self.cell(29, 5.6, f"{label_l}", border=0)
            self.set_font("Helvetica", "", 7.8)
            self.set_text_color(*TEXT_DARK)
            self.cell(62, 5.6, f": {val_l}", border=0)
            self.set_font("Helvetica", "B", 7.8)
            self.set_text_color(*STEEL_NAVY)
            self.cell(29, 5.6, f"{label_r}", border=0)
            self.set_font("Helvetica", "", 7.8)
            self.set_text_color(*TEXT_DARK)
            self.cell(
                54,
                5.6,
                f": {val_r}",
                border=0,
                new_x=XPos.LMARGIN,
                new_y=YPos.NEXT,
            )
            if idx < len(meta_rows) - 1:
                self.set_draw_color(*RULE_LIGHT)
                self.set_line_width(0.2)
                self.line(18, y_row + 5.6, 192, y_row + 5.6)

        self.set_draw_color(*BORDER)
        self.set_line_width(0.35)
        self.line(18, self.get_y(), 192, self.get_y())

        self.ln(4.5)
        self.set_font("Helvetica", "", 9)
        self.set_text_color(*TEXT_DARK)
        self.multi_cell(0, 4.8, self.spec.intro)
        self.ln(3.5)

    def draw_summary_table(self, table: SummaryTable) -> None:
        self.set_font("Helvetica", "B", 9.5)
        self.set_text_color(*NAVY)
        self.cell(0, 6, table.title, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.ln(1)

        # Formal booktabs table: crisp navy top rule, clean white header, no zebra striping
        y_top = self.get_y()
        self.set_draw_color(*NAVY)
        self.set_line_width(0.55)
        self.line(18, y_top, 192, y_top)
        self.set_y(y_top + 0.6)

        self.set_text_color(*NAVY)
        self.set_font("Helvetica", "B", 8)
        for width, header in zip(table.col_widths, table.headers):
            self.cell(width, 6.4, f" {header}", border=0)
        self.ln()

        y_hdr_bot = self.get_y()
        self.set_draw_color(*NAVY)
        self.set_line_width(0.35)
        self.line(18, y_hdr_bot, 192, y_hdr_bot)
        self.set_y(y_hdr_bot + 0.4)

        # Clean pure-white rows separated only by thin horizontal hairlines
        self.set_text_color(*TEXT_DARK)
        self.set_font("Helvetica", "", 8)
        for idx, row in enumerate(table.rows):
            line_counts = [
                len(self.multi_cell(w - 2.4, 4.4, cell_text, dry_run=True, output="LINES"))
                for w, cell_text in zip(table.col_widths, row)
            ]
            row_h = max(6.0, max(line_counts) * 4.4 + 2.0)
            if self.get_y() + row_h > self.page_break_trigger:
                self.add_page()

            x_start = self.get_x()
            y_start = self.get_y()
            x_cur = x_start
            for col_i, (w, cell_text) in enumerate(zip(table.col_widths, row)):
                self.set_xy(x_cur + 1.2, y_start + 1.0)
                if col_i == 0:
                    self.set_font("Helvetica", "B", 8)
                    self.set_text_color(*NAVY)
                else:
                    self.set_font("Helvetica", "", 8)
                    self.set_text_color(*TEXT_DARK)
                self.multi_cell(w - 2.4, 4.4, cell_text, border=0, align="L")
                x_cur += w

            y_next = y_start + row_h
            if idx < len(table.rows) - 1:
                self.set_draw_color(*RULE_LIGHT)
                self.set_line_width(0.2)
                self.line(18, y_next, 192, y_next)
            self.set_xy(x_start, y_next)

        self.set_draw_color(*NAVY)
        self.set_line_width(0.5)
        self.line(18, self.get_y(), 192, self.get_y())
        self.ln(5.5)

    def draw_section_heading(self, heading: str) -> None:
        if self.get_y() + 28 > self.page_break_trigger:
            self.add_page()
        self.set_font("Helvetica", "B", 10)
        self.set_text_color(*NAVY)
        self.cell(0, 6.2, heading, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_draw_color(*NAVY)
        self.set_line_width(0.45)
        self.line(18, self.get_y(), 192, self.get_y())
        self.ln(3.5)

    def draw_clause(self, clause: ClauseSpec, is_first_in_section: bool = False) -> None:
        header_line = f"[{clause.code}] {clause.title} | Kategori: {clause.category}"

        # Estimate block height to prevent orphan headings
        self.set_font("Helvetica", "B", 9)
        header_lines = self.multi_cell(
            174, 4.8, header_line, dry_run=True, output="LINES"
        )
        header_h = len(header_lines) * 4.8

        self.set_font("Helvetica", "", 8.8)
        body_lines = self.multi_cell(
            174, 4.75, clause.body, dry_run=True, output="LINES"
        )
        min_needed = header_h + min(len(body_lines), 4) * 4.75 + 7
        if self.get_y() + min_needed > self.page_break_trigger:
            self.add_page()
            is_first_in_section = True

        # Clean editorial horizontal hairline divider between clauses (no callout box, no left bar)
        if not is_first_in_section:
            self.set_draw_color(*RULE_LIGHT)
            self.set_line_width(0.2)
            self.line(18, self.get_y(), 192, self.get_y())
            self.ln(2.8)

        self.set_x(18)
        self.set_font("Helvetica", "B", 9)
        self.set_text_color(*NAVY)
        self.multi_cell(174, 4.8, header_line, border=0, align="L")
        self.ln(1.0)

        self.set_x(18)
        self.set_font("Helvetica", "", 8.8)
        self.set_text_color(*TEXT_DARK)
        self.multi_cell(174, 4.75, clause.body, border=0, align="L")
        self.ln(3.2)

    def draw_approval_block(self) -> None:
        if self.get_y() + 36 > self.page_break_trigger:
            self.add_page()
        self.ln(5)
        y_top = self.get_y()
        # Clean single thin divider rule (no dated double-line)
        self.set_draw_color(*BORDER)
        self.set_line_width(0.35)
        self.line(18, y_top, 192, y_top)

        # Left column: attestation notice
        self.set_xy(18, y_top + 4.0)
        self.set_font("Helvetica", "B", 8.2)
        self.set_text_color(*NAVY)
        self.cell(110, 4.5, "LEMBAR PENGESAHAN DOKUMEN")

        self.set_xy(18, y_top + 9.2)
        self.set_font("Helvetica", "", 7.8)
        self.set_text_color(*TEXT_MUTED)
        self.multi_cell(
            110,
            4.2,
            (
                f"Dokumen ini merupakan sumber acuan resmi berbahasa Indonesia untuk jaringan bengkel resmi "
                f"{COMPANY_NAME}. Perkiraan awal berdasarkan dokumen ini tidak menggantikan pemeriksaan fisik "
                f"dan penetapan akhir oleh teknisi bersertifikat."
            ),
        )

        # Right column: clean formal corporate sign-off block
        self.set_xy(136, y_top + 4.0)
        self.set_font("Helvetica", "", 7.8)
        self.set_text_color(*TEXT_MUTED)
        self.cell(56, 4.5, f"Jakarta, {EFFECTIVE_DATE}", align="L")

        self.set_draw_color(*NAVY)
        self.set_line_width(0.3)
        self.line(136, y_top + 18.0, 192, y_top + 18.0)

        self.set_xy(136, y_top + 19.2)
        self.set_font("Helvetica", "B", 7.8)
        self.set_text_color(*NAVY)
        self.cell(56, 4.0, "Kepala Divisi Layanan Purna Jual", align="L")

        self.set_xy(136, y_top + 23.0)
        self.set_font("Helvetica", "", 7.4)
        self.set_text_color(*TEXT_MUTED)
        self.cell(56, 3.8, "PT Nusantara Motor Utama Tbk", align="L")


KETENTUAN_GARANSI = DocumentSpec(
    filename="ketentuan_garansi.pdf",
    doc_number="DOC-KG-2026-01",
    short_title="KETENTUAN GARANSI RESMI",
    full_title="KETENTUAN GARANSI RESMI SEPEDA MOTOR",
    subtitle="Kebijakan Masa Berlaku, Cakupan Komponen, Kewajiban Servis Berkala, dan Pengecualian",
    intro=(
        "Dokumen ini menetapkan aturan baku garansi produk sepeda motor PT Nusantara Motor Utama Tbk "
        "bagi seluruh staf bengkel resmi dan pemilik kendaraan. Setiap rujukan pasal dalam dokumen ini "
        "menjadi dasar perkiraan awal kelayakan klaim garansi, sedangkan keputusan akhir tetap ditetapkan "
        "setelah pemeriksaan fisik oleh teknisi bersertifikat."
    ),
    summary_table=SummaryTable(
        title="Ringkasan Masa Berlaku Garansi & Servis Wajib",
        headers=("Komponen / Aturan", "Batas Umur", "Batas Kilometer", "Keterangan Utama"),
        col_widths=(42, 26, 30, 76),
        rows=(
            ("Mesin (engine)", "36 bulan", "36.000 km", "Mana tercapai lebih dulu; gugur jika servis berkala terlewat."),
            ("Kelistrikan (electrical)", "24 bulan", "24.000 km", "Mana tercapai lebih dulu; tidak gugur karena servis terlewat."),
            ("Rangka (frame)", "12 bulan", "12.000 km", "Mana tercapai lebih dulu; khusus cacat las/struktur pabrik."),
            ("Baterai / Aki (battery)", "6 bulan", "6.000 km", "Mana tercapai lebih dulu; khusus cacat sel internal."),
            ("Servis Berkala Wajib", "Tiap 4 bulan", "Tiap 4.000 km", "Dihitung dari servis terakhir atau tanggal beli; hanya memengaruhi mesin."),
        ),
    ),
    sections=(
        SectionSpec(
            heading="BAGIAN I - MASA BERLAKU DAN RUANG LINGKUP GARANSI",
            clauses=(
                ClauseSpec(
                    code="KG-1.1",
                    title="Masa Berlaku Garansi Komponen",
                    category="semua",
                    body=(
                        "Garansi resmi sepeda motor berlaku sejak tanggal pembelian kendaraan hingga batas umur "
                        "atau batas jarak tempuh odometer tercapai lebih dulu, sesuai klasifikasi komponen berikut: "
                        "(1) Komponen Mesin (engine) berlaku selama 36 bulan atau 36.000 km; "
                        "(2) Komponen Kelistrikan (electrical) berlaku selama 24 bulan atau 24.000 km; "
                        "(3) Komponen Rangka (frame) berlaku selama 12 bulan atau 12.000 km; dan "
                        "(4) Komponen Baterai atau Aki (battery) berlaku selama 6 bulan atau 6.000 km. "
                        "Klaim yang diperiksa tepat pada tanggal berakhirnya masa garansi atau tepat pada batas "
                        "kilometer maksimum tetap dinyatakan masih dalam masa berlaku garansi. Penambahan bulan "
                        "yang melewati akhir bulan kalender dibulatkan ke hari terakhir bulan tujuan tersebut."
                    ),
                ),
                ClauseSpec(
                    code="KG-1.2",
                    title="Cakupan Garansi Komponen Mesin",
                    category="semua",
                    body=(
                        "Garansi komponen mesin mencakup kerusakan akibat cacat material atau kesalahan perakitan "
                        "pabrik pada blok silinder, kepala silinder, piston, ring piston, katup (klep), poros engkol, "
                        "noken as, pompa oli, rumah kopling utama, serta mekanisme transmisi internal. Keluhan seperti "
                        "suara mesin kasar tidak wajar, kebocoran oli dari paking atau silinder bawaan pabrik, atau "
                        "penurunan kompresi akibat cacat produksi berpeluang masuk cakupan garansi selama masa garansi "
                        "mesin aktif (maksimal 36 bulan atau 36.000 km) dan kewajiban servis berkala terpenuhi."
                    ),
                ),
                ClauseSpec(
                    code="KG-1.3",
                    title="Cakupan Garansi Sistem Kelistrikan",
                    category="semua",
                    body=(
                        "Garansi sistem kelistrikan mencakup cacat produksi pada unit kontrol elektronik (ECU/ECM), "
                        "koil pengapian, kiprok (regulator rectifier), spul/stator, motor starter elektrik, sakelar "
                        "utama, panel instrumen/speedometer bawaan, sensor injeksi (EFI), dan rangkaian kabel bodi "
                        "standar pabrik dalam batas 24 bulan atau 24.000 km. Cakupan berlaku selama tidak terdapat "
                        "penyambungan kabel eksternal, korsleting akibat terendam air banjir, atau kerusakan fisik "
                        "dari benturan."
                    ),
                ),
                ClauseSpec(
                    code="KG-1.4",
                    title="Cakupan Garansi Rangka dan Struktur Utama",
                    category="semua",
                    body=(
                        "Garansi rangka mencakup keretakan sambungan las pabrik, cacat struktural material baja, "
                        "atau deformasi sasis utama yang terbukti berasal dari proses manufaktur dalam batas "
                        "12 bulan atau 12.000 km. Kerusakan rangka akibat kecelakaan, benturan lubang keras, "
                        "beban muatan melebihi kapasitas pabrikan, atau korosi akibat lingkungan kimia ekstrem "
                        "tidak termasuk dalam cakupan garansi rangka."
                    ),
                ),
                ClauseSpec(
                    code="KG-1.5",
                    title="Cakupan Garansi Baterai (Aki)",
                    category="semua",
                    body=(
                        "Garansi baterai atau aki mencakup kegagalan sel internal pabrikan yang menyebabkan tegangan "
                        "atau kapasitas daya turun di bawah standar spesifikasi dalam batas 6 bulan atau 6.000 km "
                        "setelah dibuktikan melalui uji beban baterai di bengkel resmi. Pengosongan daya akibat "
                        "kunci kontak lupa dimatikan, kendaraan tidak digunakan dalam waktu lama tanpa perawatan aki, "
                        "atau pemasangan beban aksesori listrik tambahan di luar standar tidak ditanggung garansi."
                    ),
                ),
            ),
        ),
        SectionSpec(
            heading="BAGIAN II - KEWAJIBAN SERVIS BERKALA DAN KETENTUAN MODIFIKASI",
            clauses=(
                ClauseSpec(
                    code="KG-2.1",
                    title="Kewajiban Servis Berkala dan Dampak Keterlambatan",
                    category="semua",
                    body=(
                        "Pemilik kendaraan wajib melaksanakan servis berkala minimal setiap 4 bulan atau setiap "
                        "4.000 km, mana yang tercapai lebih dulu. Jeda servis dihitung dari tanggal dan kilometer "
                        "servis terakhir, atau dihitung sejak tanggal pembelian (dan 0 km) apabila kendaraan belum "
                        "pernah diservis. Apabila salah satu batas (lebih dari 4 bulan atau lebih dari 4.000 km) "
                        "terlampaui, status servis dinyatakan terlewat (overdue). Keterlambatan servis berkala "
                        "hanya menggugurkan garansi komponen mesin (engine) dan tidak menggugurkan garansi aktif "
                        "untuk komponen kelistrikan, rangka, maupun baterai."
                    ),
                ),
                ClauseSpec(
                    code="KG-3.1",
                    title="Ketentuan Modifikasi dan Penggunaan Suku Cadang Non-Standar",
                    category="semua",
                    body=(
                        "Setiap perubahan spesifikasi teknis dari standar pabrik, termasuk bore-up mesin, remap ECU, "
                        "penggantian knalpot aftermarket, pemasangan lampu tambahan, alarm non-resmi, charger USB, "
                        "atau penggunaan suku cadang non-orisinil, mengharuskan kendaraan menjalani pemeriksaan "
                        "langsung oleh teknisi sebelum kelayakan klaim dapat ditentukan. Selama terdapat modifikasi "
                        "yang dicatat, perkiraan awal tidak dapat langsung dinyatakan ditanggung dan berstatus "
                        "perlu dicek teknisi untuk menilai hubungan sebab-akibat terhadap keluhan."
                    ),
                ),
            ),
        ),
        SectionSpec(
            heading="BAGIAN III - PENGECUALIAN STANDAR GARANSI",
            clauses=(
                ClauseSpec(
                    code="KG-4.1",
                    title="Pengecualian Komponen Habis Pakai (Wear and Tear)",
                    category="semua",
                    body=(
                        "Garansi tidak menanggung komponen habis pakai yang aus akibat pemakaian normal "
                        "(wear and tear), antara lain kampas rem cakram dan tromol, ban luar dan dalam, busi, "
                        "oli mesin, oli gardan, filter udara, filter oli, bola lampu biasa, sekring, kabel kopling "
                        "atau gas yang aus wajar, kampas kopling gesek, V-belt, roller CVT, serta rantai dan gir "
                        "penggerak roda. Pengecualian ini hanya dapat ditinjau ulang apabila teknisi membuktikan "
                        "keausan dini disebabkan langsung oleh cacat produksi komponen utama yang masih bergaransi."
                    ),
                ),
                ClauseSpec(
                    code="KG-4.2",
                    title="Pengecualian Akibat Kecelakaan, Benturan, dan Bencana Alam",
                    category="semua",
                    body=(
                        "Garansi tidak berlaku untuk segala kerusakan yang disebabkan oleh kecelakaan lalu lintas, "
                        "jatuh, benturan benda keras, terendam air atau banjir (flood damage / water hammer), "
                        "kebakaran dari sumber eksternal, bencana alam, penggunaan untuk balap atau kompetisi, "
                        "maupun penyalahgunaan operasional di luar spesifikasi pabrikan."
                    ),
                ),
                ClauseSpec(
                    code="KG-4.3",
                    title="Pengecualian Perawatan Tidak Sesuai dan Bahan Bakar Tidak Standar",
                    category="semua",
                    body=(
                        "Kerusakan akibat penggunaan pelumas dengan spesifikasi tidak sesuai anjuran pabrikan, "
                        "bahan bakar tercemar air atau kotoran, keterlambatan penggantian oli hingga pelumas habis, "
                        "kesalahan pembongkaran atau perakitan di bengkel tidak resmi, serta pengabaian indikator "
                        "peringatan suhu atau oli di panel instrumen tidak termasuk dalam cakupan garansi."
                    ),
                ),
            ),
        ),
        SectionSpec(
            heading="BAGIAN IV - KETENTUAN KHUSUS KATEGORI KENDARAAN",
            clauses=(
                ClauseSpec(
                    code="KG-5.1",
                    title="Ketentuan Khusus Sepeda Motor Matic (Transmisi CVT)",
                    category="matic",
                    body=(
                        "Pada sepeda motor kategori matic, garansi mesin mencakup cacat pabrik pada rumah CVT, "
                        "poros puli primer dan sekunder, bearing transmisi reduksi, serta kebocoran sil oli CVT "
                        "bawaan pabrik selama masa garansi mesin aktif dan servis berkala terpenuhi. Komponen aus "
                        "CVT seperti V-belt, roller pemberat, slide piece, dan kampas kopling sentrifugal (kampas "
                        "ganda) termasuk komponen habis pakai yang pemakaiannya bergantung pada kondisi berkendara."
                    ),
                ),
                ClauseSpec(
                    code="KG-5.2",
                    title="Ketentuan Khusus Sistem Kelistrikan dan Injeksi Matic",
                    category="matic",
                    body=(
                        "Sistem kelistrikan khusus model matic meliputi generator starter terpadu (ACG starter), "
                        "modul idling stop, sensor standar samping (side stand switch), dan sensor bukaan gas (TPS) "
                        "termasuk dalam garansi kelistrikan 24 bulan atau 24.000 km. Cakupan mensyaratkan segel "
                        "soket tahan air masih utuh serta tidak ada pemotongan atau penyadapan kabel bodi."
                    ),
                ),
                ClauseSpec(
                    code="KG-6.1",
                    title="Ketentuan Khusus Sepeda Motor Bebek (Transmisi Semi-Otomatis)",
                    category="bebek",
                    body=(
                        "Pada sepeda motor kategori bebek, garansi mesin mencakup cacat manufaktur pada mekanisme "
                        "transmisi rotari semi-otomatis, shift drum, garpu pemindah gigi, serta rumah kopling "
                        "sentrifugal. Keausan kampas kopling akibat penggunaan angkutan beban berat berlebih atau "
                        "penyetelan bebas tuas yang tidak sesuai prosedur perawatan tidak termasuk cakupan garansi."
                    ),
                ),
                ClauseSpec(
                    code="KG-6.2",
                    title="Ketentuan Khusus Rangka Underbone dan Dudukan Bebek",
                    category="bebek",
                    body=(
                        "Garansi rangka pada motor bebek mencakup struktur pipa utama underbone dan titik las "
                        "dudukan mesin maupun dudukan suspensi standar pabrik dalam batas 12 bulan atau 12.000 km. "
                        "Pembengkokan sub-frame atau braket belakang akibat pemasangan boks barang atau keranjang "
                        "dengan muatan melebihi batas buku panduan dikecualikan dari garansi."
                    ),
                ),
                ClauseSpec(
                    code="KG-7.1",
                    title="Ketentuan Khusus Sepeda Motor Sport (Mesin Performa & Pendingin Cairan)",
                    category="sport",
                    body=(
                        "Pada sepeda motor kategori sport, garansi mesin 36 bulan atau 36.000 km mencakup cacat "
                        "pabrik pada transmisi manual multi-percepatan, mekanisme DOHC/SOHC, radiator, thermostat, "
                        "dan pompa air pendingin (water pump). Kerusakan akibat penggunaan di sirkuit balap, "
                        "penggantian cairan radiator dengan air biasa, atau pengubahan batas putaran mesin "
                        "(rev-limiter) tidak ditanggung garansi."
                    ),
                ),
                ClauseSpec(
                    code="KG-7.2",
                    title="Ketentuan Khusus Rangka Trellis/Diamond dan Kelistrikan Sport",
                    category="sport",
                    body=(
                        "Rangka tipe diamond atau trellis pada motor sport masuk cakupan garansi rangka 12 bulan "
                        "atau 12.000 km khusus untuk cacat las pabrik pada pemakaian jalan raya normal. Sistem "
                        "kelistrikan sport termasuk panel digital multifungsi, sensor kecepatan roda, dan modul "
                        "ABS/EFI masuk garansi kelistrikan 24 bulan atau 24.000 km selama bebas dari kecelakaan "
                        "dan modifikasi kelistrikan non-standar."
                    ),
                ),
            ),
        ),
    ),
    approval_role="Kepala Divisi Layanan Purna Jual & Jaminan Mutu, PT Nusantara Motor Utama Tbk",
)


FAQ_GARANSI = DocumentSpec(
    filename="faq_garansi.pdf",
    doc_number="DOC-FAQ-2026-01",
    short_title="FAQ GARANSI BENGKEL",
    full_title="TANYA JAWAB RESMI GARANSI BENGKEL (FAQ)",
    subtitle="Panduan Praktis Kasus Harian Bengkel: Aftermarket, CVT, Rantai, Data Kosong, dan Darurat",
    intro=(
        "Dokumen Tanya Jawab (FAQ) ini disusun untuk membantu staf bengkel menjawab pertanyaan umum "
        "pelanggan secara seragam berdasarkan Ketentuan Garansi Resmi (DOC-KG-2026-01). Semua jawaban "
        "menjadi acuan perkiraan awal dan tetap memerlukan pemeriksaan fisik teknisi untuk keputusan akhir."
    ),
    summary_table=SummaryTable(
        title="Indeks Topik FAQ Garansi Bengkel",
        headers=("Kode", "Topik Utama", "Kategori", "Ringkasan Arah Penanganan"),
        col_widths=(18, 56, 22, 78),
        rows=(
            ("FAQ-01", "Suku cadang aftermarket & aksesori", "semua", "Perlu cek teknisi untuk memastikan kaitan penyebab."),
            ("FAQ-02", "CVT bergetar / V-belt pada matic", "matic", "Bedakan aus wajar V-belt/roller vs cacat rumah/puli CVT."),
            ("FAQ-03", "Rantai & gir pada bebek", "bebek", "Komponen habis pakai; dikecualikan kecuali cacat poros."),
            ("FAQ-04", "Rantai, gir & kopling pada sport", "sport", "Aus pemakaian dikecualikan; cacat girboks dievaluasi."),
            ("FAQ-05", "Tanggal pembelian tidak diketahui", "semua", "Cek batas km; bila belum lewat, status perlu dicek/VIN."),
            ("FAQ-06", "Kabel terbakar / bau hangus", "semua", "Prioritas keselamatan ELECTRICAL_BURN sebelum klaim."),
            ("FAQ-07", "Kebocoran bensin / bau bahan bakar", "semua", "Prioritas keselamatan FUEL_LEAK; jauhkan sumber api."),
            ("FAQ-08", "Rem blong / gangguan pengereman", "semua", "Prioritas keselamatan BRAKE; larang motor dikendarai."),
            ("FAQ-09", "Servis telat vs komponen non-mesin", "semua", "Servis telat hanya menggugurkan mesin, bukan komponen lain."),
            ("FAQ-10", "Batas perkiraan awal vs keputusan akhir", "semua", "Staf tidak menjanjikan penggantian, biaya, atau durasi."),
        ),
    ),
    sections=(
        SectionSpec(
            heading="BAGIAN I - PERTANYAAN UMUM SUKU CADANG & KATEGORI MOTOR",
            clauses=(
                ClauseSpec(
                    code="FAQ-01",
                    title="Pengaruh Suku Cadang Aftermarket dan Aksesori Tambahan",
                    category="semua",
                    body=(
                        "Pertanyaan: Apakah pemasangan knalpot aftermarket, lampu tambahan LED, alarm, atau "
                        "suku cadang non-orisinil langsung menggugurkan semua garansi motor? "
                        "Jawaban Resmi: Tidak secara otomatis untuk seluruh motor, namun setiap kendaraan yang "
                        "memiliki modifikasi atau aksesori non-standar wajib berstatus perlu dicek teknisi. "
                        "Teknisi harus memeriksa apakah komponen aftermarket tersebut terhubung langsung atau "
                        "memicu kerusakan yang Anda keluhkan (misalnya penyadapan kabel lampu tambahan yang "
                        "memicu korsleting kelistrikan atau knalpot racing yang mengubah setelan mesin)."
                    ),
                ),
                ClauseSpec(
                    code="FAQ-02",
                    title="Keluhan CVT Bergetar, Bunyi, atau V-Belt Putus pada Motor Matic",
                    category="matic",
                    body=(
                        "Pertanyaan: Motor matic mengalami gredeg atau bergetar di area CVT, bunyi decit, atau "
                        "V-belt putus. Apakah termasuk garansi? "
                        "Jawaban Resmi: V-belt, roller, dan kampas ganda adalah komponen habis pakai yang "
                        "mengalami keausan sesuai jarak tempuh dan gaya berkendara sehingga umumnya tidak "
                        "ditanggung garansi (lihat KG-4.1 dan KG-5.1). Namun apabila pemeriksaan teknisi menemukan "
                        "cacat produksi pada rumah CVT, puli, atau bearing transmisi primer di dalam masa garansi "
                        "mesin aktif dan servis berkala terpenuhi, keluhan tersebut dapat masuk evaluasi garansi."
                    ),
                ),
                ClauseSpec(
                    code="FAQ-03",
                    title="Rantai dan Gir (Chain & Sprocket) Aus atau Berisik pada Motor Bebek",
                    category="bebek",
                    body=(
                        "Pertanyaan: Rantai roda motor bebek cepat kendor, berisik, atau gigi gir sudah runcing. "
                        "Apakah bisa diklaim garansi? "
                        "Jawaban Resmi: Rantai penggerak dan gir depan-belakang (chain and sprocket) merupakan "
                        "komponen habis pakai yang dipengaruhi pelumasan rutin, penyetelan kekencangan, serta "
                        "beban kendaraan sehingga tidak termasuk cakupan garansi normal. Pemeriksaan teknisi "
                        "tetap dapat dilakukan bila dicurigai adanya ketidaklurusan poros output transmisi dari pabrik."
                    ),
                ),
                ClauseSpec(
                    code="FAQ-04",
                    title="Rantai, Gir, dan Kampas Kopling pada Motor Sport",
                    category="sport",
                    body=(
                        "Pertanyaan: Rantai dan gir motor sport berbunyi kasar atau kopling manual terasa selip. "
                        "Apakah masuk garansi? "
                        "Jawaban Resmi: Rantai roda, gir, serta pelat kampas kopling gesek termasuk komponen habis "
                        "pakai yang tidak ditanggung garansi bila aus akibat pemakaian normal atau penyetelan "
                        "kopling yang kurang tepat. Sebaliknya, kerusakan cacat pabrik pada rumah kopling, per "
                        "kopling patah prematur, atau gigi transmisi internal tetap dapat diajukan evaluasi garansi "
                        "mesin selama masa garansi aktif, servis rutin tepat waktu, dan tidak dipakai balap."
                    ),
                ),
            ),
        ),
        SectionSpec(
            heading="BAGIAN II - DATA TIDAK LENGKAP, DARURAT KESELAMATAN, DAN ATURAN SERVIS",
            clauses=(
                ClauseSpec(
                    code="FAQ-05",
                    title="Penanganan Jika Tanggal Pembelian Tidak Diketahui",
                    category="semua",
                    body=(
                        "Pertanyaan: Bagaimana jika pemilik motor lupa membawa buku servis atau tanggal pembelian "
                        "kendaraan belum diketahui saat pemeriksaan awal? "
                        "Jawaban Resmi: Apabila angka odometer sudah melampaui batas kilometer komponen terkait "
                        "(misalnya di atas 36.000 km untuk mesin atau di atas 6.000 km untuk aki), garansi komponen "
                        "tersebut sudah berakhir meski tanggal beli kosong. Jika tanggal beli dan riwayat servis "
                        "keduanya kosong sementara odometer sudah melewati 4.000 km, status servis dianggap terlewat. "
                        "Jika odometer belum melewati batas tersebut, status tidak dapat dipastikan dan berstatus "
                        "perlu dicek agar staf memverifikasi tanggal penyerahan unit melalui nomor rangka (VIN)."
                    ),
                ),
                ClauseSpec(
                    code="FAQ-06",
                    title="Penanganan Darurat Indikasi Kabel Terbakar atau Korsleting",
                    category="semua",
                    body=(
                        "Pertanyaan: Apa yang harus dilakukan jika terdapat bau hangus, asap dari area kabel, "
                        "atau indikasi kabel terbakar (electrical burn)? "
                        "Jawaban Resmi: Keselamatan menjadi prioritas utama. Segera matikan kunci kontak, "
                        "jangan menyalakan mesin kembali, dan lepaskan sambungan terminal aki bila kondisi aman. "
                        "Setelah kendaraan aman, teknisi memeriksa apakah korsleting berasal dari cacat rangkaian "
                        "kabel standar pabrik (masuk evaluasi garansi kelistrikan 24 bulan / 24.000 km) atau dipicu "
                        "sambungan aksesori non-standar maupun kemasukan air."
                    ),
                ),
                ClauseSpec(
                    code="FAQ-07",
                    title="Penanganan Darurat Indikasi Kebocoran Bahan Bakar",
                    category="semua",
                    body=(
                        "Pertanyaan: Bagaimana prosedur jika tercium bau bensin menyengat atau terlihat tetesan "
                        "bahan bakar (fuel leak) dari tangki atau selang injektor? "
                        "Jawaban Resmi: Hentikan mesin segera, jauhkan motor dari sumber panas, rokok, atau "
                        "percikan api, dan larang kendaraan dikendarai hingga diperiksa teknisi. Teknisi akan "
                        "menelusuri sumber kebocoran pada selang bahan bakar, sambungan pompa bahan bakar, sil "
                        "injektor, atau las tangki untuk menentukan apakah merupakan cacat pabrik atau akibat benturan."
                    ),
                ),
                ClauseSpec(
                    code="FAQ-08",
                    title="Penanganan Darurat Gangguan Sistem Rem",
                    category="semua",
                    body=(
                        "Pertanyaan: Bagaimana penanganan keluhan rem blong, tuas rem ngempos, atau rem tidak pakem? "
                        "Jawaban Resmi: Kendaraan dilarang keras dikendarai sebelum teknisi memeriksa sistem "
                        "pengereman secara menyeluruh. Dari sisi garansi, kampas rem merupakan komponen habis pakai "
                        "yang tidak ditanggung, sedangkan cacat produksi pada master silinder, kaliper rem, atau "
                        "komponen hidrolik bawaan pabrik dapat dievaluasi oleh teknisi sesuai ketentuan berlaku."
                    ),
                ),
                ClauseSpec(
                    code="FAQ-09",
                    title="Keterlambatan Servis Berkala terhadap Garansi Komponen Non-Mesin",
                    category="semua",
                    body=(
                        "Pertanyaan: Jika pemilik motor telat servis berkala lebih dari 4 bulan atau 4.000 km, "
                        "apakah garansi kelistrikan, rangka, dan baterai (aki) ikut gugur? "
                        "Jawaban Resmi: Tidak. Sesuai pasal KG-2.1, keterlambatan servis berkala hanya menggugurkan "
                        "garansi komponen mesin (engine). Keluhan pada kelistrikan, rangka, atau baterai tetap "
                        "dapat diperiksa kelayakannya selama batas umur dan kilometer komponen terkait masih aktif."
                    ),
                ),
                ClauseSpec(
                    code="FAQ-10",
                    title="Arti Perkiraan Awal dan Batasan Informasi Staf",
                    category="semua",
                    body=(
                        "Pertanyaan: Apakah status Kemungkinan Ditanggung pada pemeriksaan awal berarti komponen "
                        "pasti diganti tanpa biaya? "
                        "Jawaban Resmi: Tidak. Hasil pemeriksaan awal semata-mata merupakan perkiraan berdasarkan "
                        "data administratif dan deskripsi keluhan. Staf bengkel tidak boleh menjanjikan penggantian "
                        "komponen, pembebasan biaya, ataupun estimasi lama pengerjaan sebelum teknisi menyelesaikan "
                        "pemeriksaan fisik langsung pada kendaraan."
                    ),
                ),
            ),
        ),
    ),
    approval_role="Kepala Divisi Layanan Purna Jual & Jaminan Mutu, PT Nusantara Motor Utama Tbk",
)


PROSEDUR_PENGAJUAN = DocumentSpec(
    filename="prosedur_pengajuan.pdf",
    doc_number="DOC-PP-2026-01",
    short_title="PROSEDUR PEMERIKSAAN KLAIM",
    full_title="PROSEDUR PEMERIKSAAN DAN PENGAJUAN KLAIM GARANSI",
    subtitle="Standar Operasional Alur Inspeksi Bengkel, Komunikasi Staf, dan Penetapan Akhir Teknisi",
    intro=(
        "Standar Operasional Prosedur (SOP) ini mengatur tahapan kerja staf penerimaan bengkel (Service Advisor) "
        "dan teknisi bersertifikat dalam menangani pemeriksaan keluhan garansi secara konsisten, aman, dan "
        "transparan bagi pemilik kendaraan."
    ),
    summary_table=SummaryTable(
        title="Matriks Alur Kerja Pemeriksaan Klaim Bengkel",
        headers=("Tahap", "Penanggung Jawab", "Aktivitas Utama", "Keluaran"),
        col_widths=(20, 34, 72, 48),
        rows=(
            ("Tahap 1", "Staf Penerimaan", "Catat kategori, tanggal beli, odometer, servis terakhir, modifikasi, dan keluhan.", "Data pra-inspeksi lengkap."),
            ("Tahap 2", "Staf / Sistem", "Skrining bahaya keselamatan (rem, bensin, kabel), hitung batas, ambil pasal.", "Perkiraan awal & rujukan pasal."),
            ("Tahap 3", "Teknisi Resmi", "Verifikasi nomor rangka/mesin, uji diagnostik fisik, dokumentasi foto komponen.", "Temuan teknis penyebab gejala."),
            ("Tahap 4", "Teknisi & Staf", "Tetapkan hasil akhir sesuai pasal KG/FAQ/PP dan jelaskan langkah lanjutan.", "Berita acara hasil pemeriksaan."),
        ),
    ),
    sections=(
        SectionSpec(
            heading="BAGIAN I - ALUR INSPEKSI DAN STANDAR KOMUNIKASI BENGKEL",
            clauses=(
                ClauseSpec(
                    code="PP-01",
                    title="Alur Penerimaan dan Pencatatan Data Awal",
                    category="semua",
                    body=(
                        "Saat kendaraan tiba di bengkel, staf penerimaan wajib mencatat data kendaraan secara akurat "
                        "meliputi kategori sepeda motor (matic, bebek, atau sport), angka odometer aktual pada panel "
                        "instrumen, tanggal pembelian sesuai buku garansi, riwayat tanggal serta kilometer servis "
                        "terakhir, ada tidaknya modifikasi atau aksesori non-standar, serta uraian keluhan secara "
                        "jelas sesuai gejala yang disampaikan pemilik kendaraan."
                    ),
                ),
                ClauseSpec(
                    code="PP-02",
                    title="Standar Pemeriksaan Fisik dan Diagnostik Teknisi",
                    category="semua",
                    body=(
                        "Setelah pencatatan awal selesai, teknisi bersertifikat wajib melakukan pemeriksaan fisik "
                        "langsung yang mencakup: (1) pencocokan nomor rangka (VIN) dan nomor mesin dengan dokumen "
                        "kendaraan; (2) verifikasi cap buku servis berkala; (3) pengukuran mekanis, tegangan baterai, "
                        "atau pemindaian diagnostik injeksi sesuai keluhan; dan (4) pengambilan foto bukti kondisi "
                        "komponen untuk memastikan ada tidaknya tanda benturan, kemasukan air, atau modifikasi."
                    ),
                ),
                ClauseSpec(
                    code="PP-03",
                    title="Panduan Komunikasi Staf kepada Pelanggan",
                    category="semua",
                    body=(
                        "Dalam menyampaikan hasil pemeriksaan awal, staf bengkel wajib memakai sapaan formal dan "
                        "konsisten ('Anda'), menjelaskan bahwa hasil tersebut adalah perkiraan awal dan bukan "
                        "keputusan klaim final, serta menyebutkan nomor pasal aturan yang menjadi dasar penjelasan "
                        "secara transparan. Staf dilarang menjanjikan penggantian suku cadang, menyatakan perbaikan "
                        "tanpa biaya, atau menjanjikan waktu penyelesaian sebelum pemeriksaan fisik teknisi selesai."
                    ),
                ),
                ClauseSpec(
                    code="PP-04",
                    title="Alasan Keputusan Akhir Wajib Melalui Pemeriksaan Teknisi",
                    category="semua",
                    body=(
                        "Data administratif seperti umur kendaraan, kilometer, dan deskripsi keluhan hanya dapat "
                        "menilai kelayakan batas waktu serta aturan umum. Data tersebut tidak dapat membedakan "
                        "cacat produksi pabrik dari keausan normal, kesalahan pelumasan, kemasukan air banjir, "
                        "bekas jatuh, atau pengaruh pemasangan komponen non-standar. Oleh karena itu, keputusan "
                        "akhir diterima atau ditolaknya klaim garansi hanya sah setelah pemeriksaan fisik langsung "
                        "oleh teknisi bersertifikat di bengkel resmi."
                    ),
                ),
            ),
        ),
        SectionSpec(
            heading="BAGIAN II - ESKALASI KESELAMATAN, DATA KURANG, DAN DOKUMENTASI",
            clauses=(
                ClauseSpec(
                    code="PP-05",
                    title="Eskalasi Prioritas Keluhan Berisiko Keselamatan",
                    category="semua",
                    body=(
                        "Apabila keluhan mengandung indikasi bahaya keselamatan berupa gangguan rem (rem blong atau "
                        "tidak pakem), kebocoran bahan bakar (bensin bocor atau bau menyengat), atau indikasi kabel "
                        "terbakar dan korsleting (bau hangus atau asap), staf wajib segera menempatkan kendaraan di "
                        "area aman, memastikan kendaraan tidak dikendarai, dan memanggil kepala teknisi untuk "
                        "penanganan darurat terlebih dahulu sebelum melanjutkan proses administrasi klaim garansi."
                    ),
                ),
                ClauseSpec(
                    code="PP-06",
                    title="Prosedur Verifikasi Kasus Data Tidak Lengkap atau Modifikasi",
                    category="semua",
                    body=(
                        "Untuk perkiraan awal berstatus perlu dicek akibat tanggal pembelian kosong atau riwayat "
                        "servis belum lengkap, staf penerimaan melakukan pengecekan catatan penjualan pabrikan "
                        "menggunakan nomor rangka (VIN) serta meminta pemilik menunjukkan bukti nota servis bila ada. "
                        "Untuk kendaraan yang memiliki modifikasi, teknisi wajib menjalankan uji isolasi akar "
                        "masalah guna memastikan apakah keluhan berdiri sendiri atau dipicu oleh modifikasi tersebut."
                    ),
                ),
                ClauseSpec(
                    code="PP-07",
                    title="Dokumentasi Hasil dan Penyampaian Langkah Selanjutnya",
                    category="semua",
                    body=(
                        "Setiap hasil pemeriksaan teknisi wajib dicatat dalam lembar kerja bengkel beserta kode "
                        "pasal rujukan (KG, FAQ, atau PP) yang mendasari penilaian. Staf kemudian menyampaikan "
                        "penjelasan teknis secara objektif kepada Anda mengenai temuan pemeriksaan dan langkah "
                        "tindak lanjut yang tersedia sesuai standar operasional bengkel resmi."
                    ),
                ),
            ),
        ),
    ),
    approval_role="Kepala Divisi Layanan Purna Jual & Jaminan Mutu, PT Nusantara Motor Utama Tbk",
)


ALL_DOCUMENTS: tuple[DocumentSpec, ...] = (
    KETENTUAN_GARANSI,
    FAQ_GARANSI,
    PROSEDUR_PENGAJUAN,
)


def build_pdf(spec: DocumentSpec, output_dir: Path) -> Path:
    pdf = CorporatePolicyPDF(spec)
    pdf.add_page()
    pdf.draw_cover_header()
    pdf.draw_summary_table(spec.summary_table)

    for section in spec.sections:
        pdf.draw_section_heading(section.heading)
        for idx, clause in enumerate(section.clauses):
            pdf.draw_clause(clause, is_first_in_section=(idx == 0))

    pdf.draw_approval_block()

    output_dir.mkdir(parents=True, exist_ok=True)
    out_path = output_dir / spec.filename
    pdf.output(str(out_path))
    return out_path


def main() -> None:
    repo_root = Path(__file__).resolve().parents[2]
    output_dir = repo_root / "backend" / "data" / "pdfs"

    for spec in ALL_DOCUMENTS:
        out_path = build_pdf(spec, output_dir)
        clause_count = sum(len(s.clauses) for s in spec.sections)
        print(f"Generated {out_path.name} ({clause_count} clauses, {out_path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
