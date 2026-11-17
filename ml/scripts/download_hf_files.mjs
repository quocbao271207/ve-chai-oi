// Tải mọi file trong một dataset Hugging Face (lọc theo regex) vào thư mục đích, song song, resume được.
//   node ml/scripts/download_hf_files.mjs GIZ/e-waste-dataset-yolo-labels ml/datasets/raw/giz_ewaste "YOLO with Pictures/"
import fs from "node:fs";
import path from "node:path";
const [repo, out, filter = ""] = process.argv.slice(2);
const j = await (await fetch(`https://huggingface.co/api/datasets/${repo}`)).json();
const files = j.siblings.map((s) => s.rfilename).filter((f) => f.includes(filter));
let done = 0, fail = 0;
const queue = [...files];
async function worker() {
  for (let f; (f = queue.shift()); ) {
    const dst = path.join(out, f);
    if (fs.existsSync(dst)) { done++; continue; }
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    for (let a = 0; a < 3; a++) {
      try {
        const r = await fetch(`https://huggingface.co/datasets/${repo}/resolve/main/${f.split("/").map(encodeURIComponent).join("/")}`);
        if (!r.ok) throw new Error(r.status);
        fs.writeFileSync(dst + ".part", Buffer.from(await r.arrayBuffer()));
        fs.renameSync(dst + ".part", dst);
        done++;
        break;
      } catch (e) { if (a === 2) { fail++; console.error("fail", f, e.message); } }
    }
    if (done % 50 === 0) console.log(`${done}/${files.length}`);
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
console.log(`done ${done}/${files.length}, fail ${fail}`);
