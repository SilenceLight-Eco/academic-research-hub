"""Local academic assistant. Run with python local_scholar.py."""
import json, os, sys, threading
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path(os.environ.get("LINGOMATE_HOME", Path(__file__).resolve().parent.parent / "LingoMate"))
sys.path.insert(0, str(ROOT / "desktop"))
from local_ai import LocalAI, chat_prompt
import pymupdf

ai = LocalAI()
ai.skip_worker.update(["4b", "8b"])
lock = threading.Lock()
origin = "https://silencelight-eco.github.io"
port = 48729

def extract(pdf):
    with pymupdf.open(stream=pdf, filetype="pdf") as doc:
        if doc.needs_pass or len(doc) > 250:
            raise ValueError("请使用未加密、250 页以内的 PDF")
        pages, missing, size = [], [], 0
        for i, page in enumerate(doc, 1):
            text = page.get_text(sort=True).strip()
            size += len(text)
            if size > 600000:
                raise ValueError("正文过长，请分卷处理")
            if not text:
                missing.append(i)
            for j in range(0, len(text), 3200):
                pages.append(f"[PDF 第{i}页]\n" + text[j:j+3200])
        if not pages:
            raise ValueError("未提取到文字，请先对扫描件进行 OCR")
        return dict(pages=pages, missing=missing)

def generate(body, translate=False):
    key = body.get("model")
    if key not in ("4b","8b"):
        raise ValueError("请选择 4B 或 8B")
    text = body["text"]
    system = ("将这篇英文学术论文标题译为简体中文，只输出中文译名，不要解释。" if translate else body["prompt"])
    if len(text) > (1200 if translate else 14000) or len(system)>4000:
        raise ValueError("输入过长")
    with lock:
        ai.load(key)
        llm = ai.model
        tokens = llm.tokenize(chat_prompt(key,system,text).encode(), special=True)
        limit = 160 if translate else 2400
        if len(tokens)+limit >= llm.n_ctx():
            return dict(split=True)
        result = llm.create_completion(prompt=tokens,max_tokens=limit,temperature=0.1,
            stop=["<|im_end|>", "<|endoftext|>"])["choices"][0]
        if result["finish_reason"] == "length":
            return dict(split=True)
        answer = result["text"].strip()
        if not answer:
            raise ValueError("模型未返回内容")
        return dict(text=answer)

class Handler(BaseHTTPRequestHandler):
    def allowed(self):
        return self.headers.get("Host")==f"127.0.0.1:{port}" and self.headers.get("Origin")==origin

    def reply(self, obj, status=200):
        data=json.dumps(obj,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Access-Control-Allow-Origin",origin)
        self.send_header("Access-Control-Allow-Methods","POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers","content-type,x-scholar")
        self.send_header("Access-Control-Allow-Private-Network","true")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Content-Length",str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        if not self.allowed(): return self.send_error(403)
        self.reply({})

    def do_POST(self):
        if not self.allowed() or self.headers.get("X-Scholar")!="1":
            return self.send_error(403)
        try:
            n=int(self.headers.get("Content-Length","0"))
            if n<1 or n>(14*1024*1024 if self.path=="/pdf" else 80000):
                return self.send_error(413)
            data=self.rfile.read(n)
            if self.path=="/pdf":
                result=extract(data)
            elif self.path in ("/title","/lecture"):
                result=generate(json.loads(data),self.path=="/title")
            elif self.path=="/status":
                result={"ready":True}
            else:
                return self.send_error(404)
        except MemoryError:
            return self.reply({"error":"内存不足，请关闭其他模型或改用 4B"},503)
        except Exception as exc:
            return self.reply({"error":str(exc) if type(exc)==ValueError else "无法读取 PDF 或加载模型，请检查本机服务"},400)
        self.reply(result)

if __name__=="__main__":
    server=ThreadingHTTPServer(("127.0.0.1",port),Handler)
    print("学术工作台本地 AI 已启动，关闭此窗口即可停止。",flush=True)
    server.serve_forever()

