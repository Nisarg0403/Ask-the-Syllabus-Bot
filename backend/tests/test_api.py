import os
import sys
import unittest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app

class TestFastAPIEndpoints(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)

    def test_root_endpoint(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json().get("status"), "online")

    def test_models_endpoint(self):
        response = self.client.get("/api/models")
        self.assertEqual(response.status_code, 200)
        self.assertIn("online", response.json())
        self.assertIn("models", response.json())

    def test_documents_endpoint(self):
        response = self.client.get("/api/documents")
        self.assertEqual(response.status_code, 200)
        self.assertIn("documents", response.json())

    def test_status_endpoint(self):
        response = self.client.get("/api/status")
        self.assertEqual(response.status_code, 200)
        self.assertIn("active", response.json())
        self.assertIn("size", response.json())

    def test_multiformat_parsers(self):
        import io
        import docx
        import openpyxl
        from pptx import Presentation
        from app.rag.ingestion import extract_documents_from_bytes

        # TXT & MD
        docs_txt, _ = extract_documents_from_bytes(b"Hello Syllabus TXT", "notes.txt", "chk1")
        self.assertEqual(len(docs_txt), 1)
        self.assertIn("Hello Syllabus TXT", docs_txt[0].page_content)

        docs_md, _ = extract_documents_from_bytes(b"# Title\nMarkdown content", "guide.md", "chk2")
        self.assertEqual(len(docs_md), 1)
        self.assertIn("Markdown content", docs_md[0].page_content)

        # DOCX
        d = docx.Document()
        d.add_paragraph("DOCX Syllabus Overview")
        buf_docx = io.BytesIO()
        d.save(buf_docx)
        docs_docx, _ = extract_documents_from_bytes(buf_docx.getvalue(), "syllabus.docx", "chk3")
        self.assertEqual(len(docs_docx), 1)
        self.assertIn("DOCX Syllabus Overview", docs_docx[0].page_content)

        # XLSX
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Grading"
        ws.append(["Component", "Weight"])
        ws.append(["Final Exam", "50%"])
        buf_xlsx = io.BytesIO()
        wb.save(buf_xlsx)
        docs_xlsx, _ = extract_documents_from_bytes(buf_xlsx.getvalue(), "marks.xlsx", "chk4")
        self.assertEqual(len(docs_xlsx), 1)
        self.assertIn("Final Exam | 50%", docs_xlsx[0].page_content)

        # PPTX
        prs = Presentation()
        slide = prs.slides.add_slide(prs.slide_layouts[1])
        slide.shapes.title.text = "Lecture 1 Intro"
        buf_pptx = io.BytesIO()
        prs.save(buf_pptx)
        docs_pptx, _ = extract_documents_from_bytes(buf_pptx.getvalue(), "slides.pptx", "chk5")
        self.assertEqual(len(docs_pptx), 1)
        self.assertIn("Lecture 1 Intro", docs_pptx[0].page_content)

    def test_chat_and_feedback_endpoints(self):
        sid = "test_session_123"
        save_resp = self.client.post("/api/chats", json={
            "session_id": sid,
            "title": "Test Chat",
            "messages": [{"sender": "user", "text": "Hello?"}]
        })
        self.assertEqual(save_resp.status_code, 200)

        get_resp = self.client.get(f"/api/chats/{sid}")
        self.assertEqual(get_resp.status_code, 200)
        self.assertEqual(len(get_resp.json()["messages"]), 1)

        fb_resp = self.client.post("/api/feedback", json={
            "rating": "up",
            "session_id": sid,
            "message_index": 1,
            "query": "Hello?",
            "model": "qwen3:8b"
        })
        self.assertEqual(fb_resp.status_code, 200)

        del_resp = self.client.delete(f"/api/chats/{sid}")
        self.assertEqual(del_resp.status_code, 200)

    def test_upload_unsupported_extension_rejected(self):
        resp = self.client.post(
            "/api/upload",
            files={"file": ("malware.exe", b"MZ...", "application/octet-stream")}
        )
        self.assertEqual(resp.status_code, 400)

if __name__ == "__main__":
    unittest.main()
